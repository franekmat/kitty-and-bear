import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Flag,
  Footprints,
  LocateFixed,
  MapPin,
  Navigation,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SkipForward,
  Sparkles,
  Star,
  Train,
  X,
} from 'lucide-react';
import { DAY_QUESTS, type DayQuest, type QuestStop, type SideQuest } from '../data/quests';
import type { AppData } from '../types';
import {
  buildMapPlaces,
  geocodeLondonPlace,
  haversineKm,
  loadGeoCache,
  type LatLng,
  type MapPlace,
} from '../utils/londonGeo';

const STORAGE_KEY = 'kitty_bear_live_quest_v1';
const CUSTOM_STOPS_KEY = 'kitty_bear_quest_stops_v1';

type CustomStopsMap = Partial<Record<DayQuest['id'], QuestStop[]>>;

function loadCustomStops(): CustomStopsMap {
  try {
    const raw = localStorage.getItem(CUSTOM_STOPS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as CustomStopsMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

interface SavedQuestProgress {
  questId: DayQuest['id'];
  stepIdx: number;
  doneIds: string[];
  skippedIds: string[];
  activeSideQuestId: string | null;
}

const DEFAULT_PROGRESS: SavedQuestProgress = {
  questId: 'saturday',
  stepIdx: 0,
  doneIds: [],
  skippedIds: [],
  activeSideQuestId: null,
};

function loadProgress(): SavedQuestProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedQuestProgress>;
    const validQuest = DAY_QUESTS.some((q) => q.id === parsed.questId)
      ? (parsed.questId as DayQuest['id'])
      : 'saturday';
    return {
      questId: validQuest,
      stepIdx: typeof parsed.stepIdx === 'number' && parsed.stepIdx >= 0 ? parsed.stepIdx : 0,
      doneIds: Array.isArray(parsed.doneIds) ? parsed.doneIds : [],
      skippedIds: Array.isArray(parsed.skippedIds) ? parsed.skippedIds : [],
      activeSideQuestId: typeof parsed.activeSideQuestId === 'string' ? parsed.activeSideQuestId : null,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function buildGoogleMapsDirUrl(
  destinationQuery: string,
  lat: number,
  lng: number,
  mode: 'walking' | 'transit'
): string {
  const dest = destinationQuery.trim() || `${lat},${lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    dest
  )}&travelmode=${mode}`;
}

function formatDist(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  return `${km.toFixed(1)} km away`;
}

function makeNumberedIcon(
  label: string,
  bg: string,
  isActive: boolean,
  isDone: boolean,
  isSideQuest = false
): L.DivIcon {
  const size = isActive ? 34 : isSideQuest ? 26 : 28;
  const html = `
    <div style="
      width:${size}px;height:${size}px;border-radius:999px;
      background:${bg};color:#fff;
      border:${isActive ? '3px' : '2px'} solid #ffffff;
      box-shadow:0 4px 10px rgba(58,24,42,0.34);
      display:flex;align-items:center;justify-content:center;
      font-weight:800;font-size:${isActive ? '13px' : '11px'};
      opacity:${isDone && !isActive ? '0.78' : '1'};
      transform:${isActive ? 'scale(1.08)' : 'scale(1)'};
    ">${label}</div>
  `;
  return L.divIcon({
    html,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

interface Props {
  data: AppData;
}

export const QuestNavigator: React.FC<Props> = ({ data }) => {
  const [progress, setProgress] = useState<SavedQuestProgress>(() => loadProgress());
  const [customStopsMap, setCustomStopsMap] = useState<CustomStopsMap>(() => loadCustomStops());
  const [editMode, setEditMode] = useState(false);
  const [showAddStop, setShowAddStop] = useState(false);
  const [addTab, setAddTab] = useState<'saved' | 'custom'>('saved');
  const [insertPos, setInsertPos] = useState<'next' | 'end'>('next');
  const [savedQuery, setSavedQuery] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customArea, setCustomArea] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [customMode, setCustomMode] = useState<'walking' | 'transit'>('walking');
  const [addingCustom, setAddingCustom] = useState(false);

  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [userPos, setUserPos] = useState<LatLng | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    localStorage.setItem(CUSTOM_STOPS_KEY, JSON.stringify(customStopsMap));
  }, [customStopsMap]);

  const quest = useMemo(
    () => DAY_QUESTS.find((q) => q.id === progress.questId) || DAY_QUESTS[0],
    [progress.questId]
  );

  const stops: QuestStop[] = useMemo(() => {
    const custom = customStopsMap[quest.id];
    return custom && custom.length > 0 ? custom : quest.stops;
  }, [customStopsMap, quest]);

  const isCustomized = Boolean(customStopsMap[quest.id]);

  // All saved mappable places from Restaurants / Dates / Winter / Home for 1-tap "Add from Our Lists"
  const savedPlaces = useMemo(() => {
    const built = buildMapPlaces(data, loadGeoCache()).places;
    const q = savedQuery.trim().toLowerCase();
    if (!q) return built.slice(0, 18);
    return built
      .filter((p) => `${p.title} ${p.subtitle} ${p.area} ${p.notes}`.toLowerCase().includes(q))
      .slice(0, 18);
  }, [data, savedQuery]);

  const clampedIdx = Math.min(progress.stepIdx, stops.length - 1);
  const currentStop: QuestStop = stops[clampedIdx];
  const nextStop: QuestStop | null = stops[clampedIdx + 1] || null;

  const activeSideQuest: SideQuest | null = useMemo(() => {
    if (!progress.activeSideQuestId) return null;
    for (const s of stops) {
      const found = s.sideQuests?.find((sq) => sq.id === progress.activeSideQuestId);
      if (found) return found;
    }
    return null;
  }, [stops, progress.activeSideQuestId]);

  const completedInQuest = stops.filter((s) => progress.doneIds.includes(s.id)).length;
  const questComplete = completedInQuest === stops.length;

  // Live GPS watcher (optional 1-tap toggle)
  useEffect(() => {
    if (!gpsEnabled) {
      setUserPos(null);
      setGpsError(null);
      return;
    }
    if (!navigator.geolocation) {
      setGpsError('GPS not supported in this browser.');
      setGpsEnabled(false);
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsError(null);
      },
      (err) => {
        setGpsError(err.message || 'Location permission declined');
        setGpsEnabled(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [gpsEnabled]);

  // Initialize Leaflet mini route map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [currentStop.lat, currentStop.lng],
      zoom: 13,
      zoomControl: true,
    });
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 19,
      }
    ).addTo(map);
    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      userMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Redraw pins & route line when quest/step/side-quest changes
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;
    group.clearLayers();

    // Dashed route line connecting main stops
    const latlngs: [number, number][] = stops.map((s) => [s.lat, s.lng]);
    L.polyline(latlngs, {
      color: quest.accent,
      weight: 3.5,
      opacity: 0.65,
      dashArray: '7 7',
    }).addTo(group);

    // Main stop markers
    stops.forEach((s, idx) => {
      const isDone = progress.doneIds.includes(s.id);
      const isActive = !activeSideQuest && idx === clampedIdx;
      const bg = isActive ? '#C95D7E' : isDone ? '#2F855A' : quest.accent;
      const label = isDone && !isActive ? '✓' : String(idx + 1);
      const marker = L.marker([s.lat, s.lng], {
        icon: makeNumberedIcon(label, bg, isActive, isDone),
        zIndexOffset: isActive ? 900 : 200,
      })
        .bindTooltip(`<strong>${idx + 1}. ${s.title}</strong>`, { direction: 'top', offset: [0, -14] })
        .on('click', () => {
          setProgress((prev) => ({ ...prev, stepIdx: idx, activeSideQuestId: null }));
        });
      marker.addTo(group);
    });

    // Side quests for the active stop (gold star markers!)
    const visibleSideQuests = currentStop.sideQuests || [];
    visibleSideQuests.forEach((sq) => {
      const isActiveSq = activeSideQuest?.id === sq.id;
      const marker = L.marker([sq.lat, sq.lng], {
        icon: makeNumberedIcon('★', isActiveSq ? '#D97706' : '#E59A38', isActiveSq, false, true),
        zIndexOffset: isActiveSq ? 1000 : 400,
      })
        .bindTooltip(`<strong>★ Side Quest: ${sq.name}</strong>`, { direction: 'top', offset: [0, -12] })
        .on('click', () => {
          setProgress((prev) => ({ ...prev, activeSideQuestId: sq.id }));
        });
      marker.addTo(group);
    });

    // Focus map on active destination (or side quest)
    const targetLat = activeSideQuest ? activeSideQuest.lat : currentStop.lat;
    const targetLng = activeSideQuest ? activeSideQuest.lng : currentStop.lng;
    map.flyTo([targetLat, targetLng], activeSideQuest ? 15 : 14, { duration: 0.6 });
  }, [quest, stops, clampedIdx, progress.doneIds, currentStop, activeSideQuest]);

  // Update live GPS blue dot
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
    if (userPos) {
      userMarkerRef.current = L.circleMarker([userPos.lat, userPos.lng], {
        radius: 8,
        color: '#FFFFFF',
        weight: 3,
        fillColor: '#2563EB',
        fillOpacity: 1,
      })
        .bindTooltip('You are here', { direction: 'top' })
        .addTo(map);
    }
  }, [userPos]);

  const switchQuest = (questId: DayQuest['id']) => {
    setProgress((prev) => ({
      ...prev,
      questId,
      stepIdx: 0,
      activeSideQuestId: null,
    }));
  };

  const handleCompleteCurrent = () => {
    const nextIdx = Math.min(clampedIdx + 1, stops.length - 1);
    setProgress((prev) => ({
      ...prev,
      doneIds: prev.doneIds.includes(currentStop.id)
        ? prev.doneIds
        : [...prev.doneIds, currentStop.id],
      skippedIds: prev.skippedIds.filter((x) => x !== currentStop.id),
      stepIdx: nextIdx,
      activeSideQuestId: null,
    }));
  };

  const handleSkipCurrent = () => {
    const nextIdx = Math.min(clampedIdx + 1, stops.length - 1);
    setProgress((prev) => ({
      ...prev,
      skippedIds: prev.skippedIds.includes(currentStop.id)
        ? prev.skippedIds
        : [...prev.skippedIds, currentStop.id],
      stepIdx: nextIdx,
      activeSideQuestId: null,
    }));
  };

  const handleResetQuest = () => {
    const stopIds = new Set(stops.map((s) => s.id));
    setProgress((prev) => ({
      ...prev,
      stepIdx: 0,
      doneIds: prev.doneIds.filter((id) => !stopIds.has(id)),
      skippedIds: prev.skippedIds.filter((id) => !stopIds.has(id)),
      activeSideQuestId: null,
    }));
  };

  const updateQuestStops = (nextStops: QuestStop[]) => {
    setCustomStopsMap((prev) => ({ ...prev, [quest.id]: nextStops }));
  };

  const handleMoveStop = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= stops.length) return;
    const next = [...stops];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    updateQuestStops(next);
    // Keep spotlight glued to the stop the user was viewing
    if (clampedIdx === idx) {
      setProgress((prev) => ({ ...prev, stepIdx: target }));
    } else if (clampedIdx === target) {
      setProgress((prev) => ({ ...prev, stepIdx: idx }));
    }
  };

  const handleRemoveStop = (idx: number) => {
    if (stops.length <= 1) return;
    const next = stops.filter((_, i) => i !== idx);
    updateQuestStops(next);
    if (clampedIdx >= next.length) {
      setProgress((prev) => ({ ...prev, stepIdx: Math.max(0, next.length - 1) }));
    }
  };

  const handleRestoreDefaults = () => {
    setCustomStopsMap((prev) => {
      const copy = { ...prev };
      delete copy[quest.id];
      return copy;
    });
    setProgress((prev) => ({ ...prev, stepIdx: 0, activeSideQuestId: null }));
    setEditMode(false);
  };

  const insertNewStop = (newStop: QuestStop) => {
    const next = [...stops];
    const targetIdx = insertPos === 'next' ? Math.min(clampedIdx + 1, next.length) : next.length;
    next.splice(targetIdx, 0, newStop);
    updateQuestStops(next);
    setShowAddStop(false);
    setSavedQuery('');
    setCustomTitle('');
    setCustomArea('');
    setCustomNote('');
  };

  const handleAddFromSaved = (place: MapPlace) => {
    const distFromCurrent = haversineKm(
      { lat: currentStop.lat, lng: currentStop.lng },
      { lat: place.coord.lat, lng: place.coord.lng }
    );
    const mode: 'walking' | 'transit' = distFromCurrent > 1.6 ? 'transit' : 'walking';
    const newStop: QuestStop = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: place.title,
      subtitle: `${place.subtitle} · ${place.area}`,
      area: place.area,
      mode,
      transitBadge:
        mode === 'transit'
          ? `🚆 Transit (~${Math.max(10, Math.round(distFromCurrent * 4))}m)`
          : `🚶 Walk (~${Math.max(2, Math.round(distFromCurrent * 13))}m)`,
      navInstruction: `Tap Open Directions below for live ${
        mode === 'transit' ? 'Tube/Bus' : 'walking'
      } route to ${place.title} (${place.area}).`,
      missionTip:
        [place.highlight, place.notes].filter(Boolean).join(' · ') ||
        `Added from your ${place.section} list!`,
      estTime: '~30–45 mins',
      lat: place.coord.lat,
      lng: place.coord.lng,
      mapsQuery: `${place.title} ${place.area} London`,
    };
    insertNewStop(newStop);
  };

  const handleAddCustomStop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    setAddingCustom(true);
    try {
      const geocoded = await geocodeLondonPlace(customTitle.trim(), customArea.trim() || currentStop.area);
      const lat = geocoded?.lat ?? currentStop.lat + 0.0012;
      const lng = geocoded?.lng ?? currentStop.lng + 0.0012;
      const areaLabel = customArea.trim() || currentStop.area || 'London';
      const newStop: QuestStop = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: customTitle.trim(),
        subtitle: areaLabel,
        area: areaLabel,
        mode: customMode,
        transitBadge: customMode === 'transit' ? '🚆 Tube / Bus · Custom stop' : '🚶 Walk · Custom stop',
        navInstruction: `Tap Open Directions below for live ${
          customMode === 'transit' ? 'Tube/Bus' : 'walking'
        } directions to ${customTitle.trim()}${customArea.trim() ? ` (${customArea.trim()})` : ''}.`,
        missionTip: customNote.trim() || 'Added dynamically to today’s quest!',
        estTime: '~20–30 mins',
        lat,
        lng,
        mapsQuery: `${customTitle.trim()} ${areaLabel} London`,
      };
      insertNewStop(newStop);
    } finally {
      setAddingCustom(false);
    }
  };

  const fitWholeQuestOnMap = () => {
    const map = mapRef.current;
    if (!map) return;
    const bounds = L.latLngBounds(stops.map((s) => [s.lat, s.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [36, 36] });
  };

  const liveDistance = useMemo(() => {
    if (!userPos) return null;
    const dest = activeSideQuest
      ? { lat: activeSideQuest.lat, lng: activeSideQuest.lng }
      : { lat: currentStop.lat, lng: currentStop.lng };
    return haversineKm(userPos, dest);
  }, [userPos, activeSideQuest, currentStop]);

  return (
    <div className="space-y-3">
      {/* Compact Single-Strip Quest Selector & Progress Bar */}
      <div
        className="rounded-2xl border px-3.5 py-2.5 shadow-2xs space-y-2"
        style={{ backgroundColor: quest.softBg, borderColor: quest.border }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {DAY_QUESTS.map((q) => {
              const active = q.id === quest.id;
              return (
                <button
                  key={q.id}
                  onClick={() => switchQuest(q.id)}
                  className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-extrabold border transition cursor-pointer ${
                    active
                      ? 'text-white border-transparent shadow-2xs'
                      : 'bg-white text-[#5C3A47] border-[#E4CAD4] hover:bg-[#FFF9FB]'
                  }`}
                  style={active ? { backgroundColor: q.accent } : undefined}
                >
                  <span>{q.emoji}</span>
                  <span>{q.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setGpsEnabled((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-bold border transition cursor-pointer ${
                gpsEnabled
                  ? 'bg-[#2563EB] text-white border-transparent shadow-xs'
                  : 'bg-white text-[#5C3A47] border-[#E2C6D2] hover:bg-[#FFF8FA]'
              }`}
              title="Show your live GPS dot & distance to the next stop"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{gpsEnabled ? 'GPS On' : 'GPS'}</span>
            </button>
            <button
              onClick={handleResetQuest}
              className="inline-flex items-center gap-1 rounded-full bg-white/90 hover:bg-white border border-[#E2C6D2] p-1.5 sm:px-2.5 text-[11px] font-bold text-[#7C4B5E] transition cursor-pointer"
              title="Restart this day's quest from Stop 1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-1.5 rounded-full bg-white/80 overflow-hidden border border-black/5">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${(completedInQuest / Math.max(1, stops.length)) * 100}%`,
                backgroundColor: quest.accent,
              }}
            />
          </div>
          <span className="text-[11px] font-extrabold text-[#6E445A] whitespace-nowrap">
            {completedInQuest}/{stops.length} done
          </span>
        </div>
        {gpsError && <p className="text-[11px] font-bold text-[#A6344E]">GPS: {gpsError}</p>}
      </div>

      {/* Main Split: Active Mission Card + Mini Interactive Route Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT (7 cols): NOW GOING TO Spotlight + Side Quests */}
        <div className="lg:col-span-7 space-y-4">
          {activeSideQuest ? (
            /* ACTIVE SIDE QUEST DETOUR CARD */
            <div className="rounded-3xl bg-gradient-to-br from-[#FFF9EC] to-[#FFFDF8] border-2 border-[#E9BA6A] p-5 sm:p-6 shadow-md space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D97706] text-white px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
                  <Star className="w-3.5 h-3.5 fill-current" /> Active Side Quest Detour
                </span>
                <div className="flex items-center gap-2 text-xs font-bold text-[#965B12]">
                  {liveDistance !== null && (
                    <span className="rounded-full bg-[#E6F0FF] text-[#1D4ED8] px-2.5 py-0.5">
                      📍 {formatDist(liveDistance)}
                    </span>
                  )}
                  {activeSideQuest.priceHint && (
                    <span className="rounded-full bg-white border border-[#F0D5A3] px-2.5 py-0.5">
                      {activeSideQuest.priceHint}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs font-extrabold text-[#A86214]">{activeSideQuest.badge}</p>
                <h3 className="font-display text-2xl font-bold text-[#5C3309] mt-0.5">
                  {activeSideQuest.name}
                </h3>
                <p className="text-xs font-semibold text-[#8A5A22] mt-1">
                  🚶 {activeSideQuest.walkNote}
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-[#F0DCBA] p-3.5 text-sm text-[#573A18] leading-relaxed">
                <strong>Why stop here:</strong> {activeSideQuest.tip}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href={buildGoogleMapsDirUrl(
                    activeSideQuest.mapsQuery,
                    activeSideQuest.lat,
                    activeSideQuest.lng,
                    'walking'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D97706] hover:bg-[#B45309] text-white px-5 py-3 text-sm font-extrabold shadow-sm transition"
                >
                  <Navigation className="w-4 h-4" />
                  Walk Here in Google Maps
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={() => setProgress((prev) => ({ ...prev, activeSideQuestId: null }))}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#2F855A] hover:bg-[#256C48] text-white px-4 py-3 text-sm font-bold shadow-xs transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Done — Resume Main Quest
                </button>
              </div>
            </div>
          ) : (
            /* ACTIVE MAIN QUEST STOP CARD */
            <div className="rounded-3xl bg-white border-2 border-[#DFAAC0] p-4 sm:p-5 shadow-md space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white"
                    style={{ backgroundColor: quest.accent }}
                  >
                    <Flag className="w-3 h-3" />
                    {questComplete
                      ? 'Quest Complete ♡'
                      : `Stop ${clampedIdx + 1} of ${stops.length}`}
                  </span>
                  {currentStop.optional && (
                    <span className="rounded-full bg-[#FFF4E5] text-[#9A5B14] border border-[#F2D5A7] px-2 py-0.5 text-[10px] font-bold">
                      Optional
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                  {liveDistance !== null && (
                    <span className="rounded-full bg-[#E6F0FF] text-[#1D4ED8] px-2.5 py-0.5">
                      📍 {formatDist(liveDistance)}
                    </span>
                  )}
                  <span className="rounded-full bg-[#FAF2F6] text-[#7D4B5E] px-2.5 py-0.5">
                    ⏱ {currentStop.estTime}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#5A2135] leading-tight">
                  {currentStop.title}
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-[#8A5468] mt-0.5">{currentStop.subtitle}</p>
              </div>

              {/* Exact Transit / Exit / Floor Navigation Box */}
              <div className="rounded-2xl bg-[#FDF4F8] border border-[#F0CEDC] p-3 sm:p-3.5 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#9E3355]">
                  {currentStop.mode === 'transit' ? (
                    <Train className="w-3.5 h-3.5" />
                  ) : (
                    <Footprints className="w-3.5 h-3.5" />
                  )}
                  <span>{currentStop.transitBadge}</span>
                </div>
                <p className="text-xs sm:text-sm text-[#4A2535] leading-relaxed font-medium">
                  {currentStop.navInstruction}
                </p>
              </div>

              {/* 1-Tap Navigation + Progress Controls (PROMOTED ABOVE TIP SO ALWAYS ABOVE MOBILE FOLD!) */}
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={buildGoogleMapsDirUrl(
                    currentStop.mapsQuery,
                    currentStop.lat,
                    currentStop.lng,
                    currentStop.mode
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#C95D7E] hover:bg-[#B14A6A] text-white px-4 py-3 text-xs sm:text-sm font-extrabold shadow-sm transition"
                >
                  <Navigation className="w-4 h-4 shrink-0" />
                  Open {currentStop.mode === 'transit' ? 'Tube / Bus' : 'Walking'} Maps
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>

                <button
                  onClick={handleCompleteCurrent}
                  className="inline-flex items-center justify-center gap-1 rounded-2xl bg-[#2F855A] hover:bg-[#256D49] text-white px-4 py-3 text-xs sm:text-sm font-extrabold shadow-sm transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {nextStop ? 'Done · Next' : 'Finish!'}
                  {nextStop && <ChevronRight className="w-4 h-4 shrink-0" />}
                </button>
              </div>

              {/* Mission Tip */}
              <div className="rounded-2xl bg-[#FAF8FC] border border-[#E8DDF0] p-3 text-xs text-[#583C66] leading-relaxed">
                <strong className="text-[#7A4D91]">✨ Mission Tip: </strong>
                {currentStop.missionTip}
              </div>

              {/* Secondary Step Controls + Up Next Preview */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F4E1E9] text-xs">
                <div className="flex items-center gap-2">
                  <button
                    disabled={clampedIdx === 0}
                    onClick={() =>
                      setProgress((prev) => ({
                        ...prev,
                        stepIdx: Math.max(0, clampedIdx - 1),
                        activeSideQuestId: null,
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-[#FAF2F6] hover:bg-[#F3E2EA] px-3 py-1.5 font-bold text-[#7D4B5E] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                  </button>
                  {nextStop && (
                    <button
                      onClick={handleSkipCurrent}
                      className="inline-flex items-center gap-1 rounded-full bg-[#FAF2F6] hover:bg-[#F3E2EA] px-3 py-1.5 font-bold text-[#7D4B5E] cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5" /> Skip stop
                    </button>
                  )}
                </div>

                {nextStop && (
                  <span className="text-[#8A5D6E] truncate max-w-[280px]">
                    <strong>Up next:</strong> {nextStop.title}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* SIDE QUESTS ATTACHED TO CURRENT STOP */}
          {currentStop.sideQuests && currentStop.sideQuests.length > 0 && (
            <div className="rounded-3xl bg-[#FFFDF7] border border-[#F0D9AE] p-4 sm:p-5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-base sm:text-lg font-bold text-[#7D490E] inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#D97706]" />
                  Optional Side Quests Right Along Here ({currentStop.sideQuests.length})
                </h4>
                <span className="text-[11px] font-bold text-[#9A6422]">Tap to detour &amp; auto-resume!</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentStop.sideQuests.map((sq) => {
                  const isActiveSq = activeSideQuest?.id === sq.id;
                  return (
                    <div
                      key={sq.id}
                      className={`rounded-2xl border p-3.5 flex flex-col justify-between space-y-2.5 transition ${
                        isActiveSq
                          ? 'bg-[#FFF5DF] border-[#D97706] shadow-xs'
                          : 'bg-white border-[#EFE0C4] hover:border-[#DFB87A]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="rounded-full bg-[#FFF3DB] text-[#9A5810] px-2 py-0.5 text-[10px] font-extrabold">
                            {sq.badge}
                          </span>
                          {sq.priceHint && (
                            <span className="text-[11px] font-extrabold text-[#7D4D1A]">
                              {sq.priceHint}
                            </span>
                          )}
                        </div>
                        <p className="font-bold text-sm text-[#4F2F0A] leading-snug">{sq.name}</p>
                        <p className="text-[11px] text-[#7A5934] leading-relaxed">{sq.tip}</p>
                      </div>

                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          onClick={() =>
                            setProgress((prev) => ({
                              ...prev,
                              activeSideQuestId: isActiveSq ? null : sq.id,
                            }))
                          }
                          className={`flex-1 inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                            isActiveSq
                              ? 'bg-[#2F855A] text-white'
                              : 'bg-[#FEF0D2] hover:bg-[#FBE2B0] text-[#854D0E]'
                          }`}
                        >
                          <Star className="w-3 h-3" />
                          {isActiveSq ? 'Resume Main' : 'Detour Here'}
                        </button>
                        <a
                          href={buildGoogleMapsDirUrl(sq.mapsQuery, sq.lat, sq.lng, 'walking')}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl bg-[#FAF4EB] hover:bg-[#F3E5D1] text-[#6E4417] px-2.5 py-1.5 text-xs font-bold transition"
                          title="Open Google Maps walking directions"
                        >
                          <Navigation className="w-3 h-3" /> Maps
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT (5 cols): Live Route Map + Clickable Full Stop List */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-white border border-[#E8CED9] overflow-hidden shadow-xs">
            <div className="flex items-center justify-between px-4 py-2.5 bg-[#FDF5F8] border-b border-[#F0DCE4]">
              <span className="text-xs font-extrabold text-[#7D3A54] inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#C95D7E]" />
                Live Route Map (★ = Side Quests)
              </span>
              <button
                onClick={fitWholeQuestOnMap}
                className="text-[11px] font-bold text-[#9E3355] hover:underline cursor-pointer"
              >
                Fit full route
              </button>
            </div>
            <div ref={mapContainerRef} className="w-full h-[270px] sm:h-[300px] z-0" />
          </div>

          {/* Clickable & Editable Full Quest Timeline */}
          <div className="rounded-3xl bg-white border border-[#E8CED9] p-4 space-y-2.5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#8C5366]">
                All {stops.length} Stops {editMode ? '· Reorder' : '· Tap to Jump'}
              </h4>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowAddStop((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold border transition cursor-pointer ${
                    showAddStop
                      ? 'bg-[#C95D7E] text-white border-transparent'
                      : 'bg-[#FDF0F4] text-[#9E3355] border-[#EBC5D3] hover:bg-[#FCE3EC]'
                  }`}
                >
                  <Plus className="w-3 h-3" /> Add stop
                </button>
                <button
                  onClick={() => setEditMode((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold border transition cursor-pointer ${
                    editMode
                      ? 'bg-[#6B3E80] text-white border-transparent'
                      : 'bg-white text-[#7D4B5E] border-[#E4C9D4] hover:bg-[#FFF7FA]'
                  }`}
                >
                  <Pencil className="w-3 h-3" /> {editMode ? 'Done' : 'Edit'}
                </button>
              </div>
            </div>

            {/* Dynamic Add Stop Drawer (From Our Lists OR Custom Place) */}
            {showAddStop && (
              <div className="rounded-2xl bg-[#FFF8FB] border border-[#EBC6D4] p-3 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-full bg-white border border-[#E7C6D2] p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setAddTab('saved')}
                      className={`rounded-full px-2.5 py-0.5 transition cursor-pointer ${
                        addTab === 'saved' ? 'bg-[#C95D7E] text-white' : 'text-[#7D4B5E]'
                      }`}
                    >
                      From Our Lists
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddTab('custom')}
                      className={`rounded-full px-2.5 py-0.5 transition cursor-pointer ${
                        addTab === 'custom' ? 'bg-[#C95D7E] text-white' : 'text-[#7D4B5E]'
                      }`}
                    >
                      Custom Place
                    </button>
                  </div>

                  <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8C5366]">
                    <span>Insert:</span>
                    <button
                      type="button"
                      onClick={() => setInsertPos('next')}
                      className={`rounded-full px-2 py-0.5 border cursor-pointer ${
                        insertPos === 'next'
                          ? 'bg-[#FDF0F4] border-[#D98AA4] text-[#9E3355]'
                          : 'bg-white border-[#E6CFD8] text-[#8A6171]'
                      }`}
                    >
                      Next
                    </button>
                    <button
                      type="button"
                      onClick={() => setInsertPos('end')}
                      className={`rounded-full px-2 py-0.5 border cursor-pointer ${
                        insertPos === 'end'
                          ? 'bg-[#FDF0F4] border-[#D98AA4] text-[#9E3355]'
                          : 'bg-white border-[#E6CFD8] text-[#8A6171]'
                      }`}
                    >
                      At end
                    </button>
                  </div>
                </div>

                {addTab === 'saved' ? (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#AE768A] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        value={savedQuery}
                        onChange={(e) => setSavedQuery(e.target.value)}
                        placeholder="Search any saved restaurant, date or store…"
                        className="w-full rounded-xl border border-[#E6C3D0] bg-white pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#D87B97]"
                      />
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1 pr-0.5">
                      {savedPlaces.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleAddFromSaved(p)}
                          className="w-full text-left rounded-xl bg-white hover:bg-[#FDF0F4] border border-[#F1DCE4] px-2.5 py-1.5 flex items-center justify-between gap-2 transition cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-xs text-[#5A2135] truncate">{p.title}</p>
                            <p className="text-[10px] text-[#8C5B6C] truncate">
                              {p.subtitle} · {p.area}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#FDF0F4] text-[#9E3355] px-2 py-0.5 text-[10px] font-extrabold">
                            + Add
                          </span>
                        </button>
                      ))}
                      {savedPlaces.length === 0 && (
                        <p className="text-[11px] text-[#8C5B6C] text-center py-2">
                          No match — switch to “Custom Place” to add anywhere in London!
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleAddCustomStop} className="space-y-2">
                    <input
                      required
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder="Place name, e.g. Monmouth Coffee or Zara"
                      className="w-full rounded-xl border border-[#E6C3D0] bg-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#D87B97]"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        value={customArea}
                        onChange={(e) => setCustomArea(e.target.value)}
                        placeholder="Area (e.g. Soho, Stratford)"
                        className="rounded-xl border border-[#E6C3D0] bg-white px-2.5 py-1.5 text-xs focus:outline-none"
                      />
                      <div className="inline-flex rounded-xl bg-white border border-[#E6C3D0] p-0.5 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setCustomMode('walking')}
                          className={`flex-1 rounded-lg py-1 cursor-pointer ${
                            customMode === 'walking' ? 'bg-[#FDF0F4] text-[#9E3355]' : 'text-[#8C5B6C]'
                          }`}
                        >
                          🚶 Walk
                        </button>
                        <button
                          type="button"
                          onClick={() => setCustomMode('transit')}
                          className={`flex-1 rounded-lg py-1 cursor-pointer ${
                            customMode === 'transit' ? 'bg-[#FDF0F4] text-[#9E3355]' : 'text-[#8C5B6C]'
                          }`}
                        >
                          🚆 Tube
                        </button>
                      </div>
                    </div>
                    <input
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                      placeholder="Quick note (optional, e.g. grab flat white)"
                      className="w-full rounded-xl border border-[#E6C3D0] bg-white px-3 py-1.5 text-xs focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={addingCustom || !customTitle.trim()}
                      className="w-full rounded-xl bg-[#C95D7E] hover:bg-[#B24B6B] text-white py-2 text-xs font-extrabold transition disabled:opacity-50 cursor-pointer"
                    >
                      {addingCustom ? 'Pinning on map…' : `+ Add to ${quest.shortLabel}`}
                    </button>
                  </form>
                )}
              </div>
            )}

            {editMode && isCustomized && (
              <div className="flex items-center justify-between rounded-xl bg-[#FAF4FC] border border-[#E5D3EE] px-3 py-1.5 text-[11px]">
                <span className="font-semibold text-[#6B3E80]">Custom order saved on this device</span>
                <button
                  onClick={handleRestoreDefaults}
                  className="font-extrabold text-[#9E3355] hover:underline cursor-pointer"
                >
                  ↺ Restore default route
                </button>
              </div>
            )}

            <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
              {stops.map((s, idx) => {
                const isDone = progress.doneIds.includes(s.id);
                const isSkipped = progress.skippedIds.includes(s.id);
                const isCurrent = !activeSideQuest && idx === clampedIdx;
                return (
                  <div
                    key={s.id}
                    className={`w-full rounded-2xl border p-2.5 flex items-start gap-2.5 transition ${
                      isCurrent
                        ? 'bg-[#FDF0F4] border-[#D98AA4] shadow-2xs'
                        : isDone
                          ? 'bg-[#F3FAF6] border-[#CCE6D6] opacity-80'
                          : 'bg-white border-transparent hover:bg-[#FFF8FA] hover:border-[#F0DAE3]'
                    }`}
                  >
                    <button
                      onClick={() =>
                        setProgress((prev) => ({
                          ...prev,
                          stepIdx: idx,
                          activeSideQuestId: null,
                        }))
                      }
                      className="flex-1 min-w-0 flex items-start gap-2.5 text-left cursor-pointer"
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 mt-0.5 text-white ${
                          isCurrent ? 'bg-[#C95D7E]' : isDone ? 'bg-[#2F855A]' : 'bg-[#B08A9B]'
                        }`}
                      >
                        {isDone ? '✓' : idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className={`text-xs font-bold truncate ${
                              isDone
                                ? 'line-through text-[#3E6E52]'
                                : isSkipped
                                  ? 'line-through text-[#A38A94]'
                                  : 'text-[#5A2135]'
                            }`}
                          >
                            {s.title}
                          </span>
                          {!editMode && s.sideQuests && s.sideQuests.length > 0 && (
                            <span className="shrink-0 rounded-full bg-[#FFF3DB] text-[#9A5810] px-1.5 py-0.5 text-[10px] font-extrabold">
                              ★ {s.sideQuests.length}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#8A5D6E] truncate flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" /> {s.transitBadge}
                        </p>
                      </div>
                    </button>

                    {editMode && (
                      <div className="flex items-center gap-1 shrink-0 pt-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveStop(idx, -1)}
                          title="Move up"
                          className="rounded-lg bg-[#FAF2F6] hover:bg-[#F3DFEA] p-1 text-[#7D4B5E] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === stops.length - 1}
                          onClick={() => handleMoveStop(idx, 1)}
                          title="Move down"
                          className="rounded-lg bg-[#FAF2F6] hover:bg-[#F3DFEA] p-1 text-[#7D4B5E] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={stops.length <= 1}
                          onClick={() => handleRemoveStop(idx)}
                          title="Remove stop"
                          className="rounded-lg bg-[#FDECEF] hover:bg-[#FAD6DE] p-1 text-[#B03452] disabled:opacity-30 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
