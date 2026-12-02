import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Flag,
  LocateFixed,
  MapPin,
  Navigation,
  RotateCcw,
  SkipForward,
  Sparkles,
  Star,
  Train,
  Footprints,
} from 'lucide-react';
import { DAY_QUESTS, type DayQuest, type QuestStop, type SideQuest } from '../data/quests';
import { haversineKm, type LatLng } from '../utils/londonGeo';

const STORAGE_KEY = 'kitty_bear_live_quest_v1';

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

export const QuestNavigator: React.FC = () => {
  const [progress, setProgress] = useState<SavedQuestProgress>(() => loadProgress());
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

  const quest = useMemo(
    () => DAY_QUESTS.find((q) => q.id === progress.questId) || DAY_QUESTS[0],
    [progress.questId]
  );

  const clampedIdx = Math.min(progress.stepIdx, quest.stops.length - 1);
  const currentStop: QuestStop = quest.stops[clampedIdx];
  const nextStop: QuestStop | null = quest.stops[clampedIdx + 1] || null;

  const activeSideQuest: SideQuest | null = useMemo(() => {
    if (!progress.activeSideQuestId) return null;
    for (const s of quest.stops) {
      const found = s.sideQuests?.find((sq) => sq.id === progress.activeSideQuestId);
      if (found) return found;
    }
    return null;
  }, [quest, progress.activeSideQuestId]);

  const completedInQuest = quest.stops.filter((s) => progress.doneIds.includes(s.id)).length;
  const questComplete = completedInQuest === quest.stops.length;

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
    const latlngs: [number, number][] = quest.stops.map((s) => [s.lat, s.lng]);
    L.polyline(latlngs, {
      color: quest.accent,
      weight: 3.5,
      opacity: 0.65,
      dashArray: '7 7',
    }).addTo(group);

    // Main stop markers
    quest.stops.forEach((s, idx) => {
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
  }, [quest, clampedIdx, progress.doneIds, currentStop, activeSideQuest]);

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
    const nextIdx = Math.min(clampedIdx + 1, quest.stops.length - 1);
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
    const nextIdx = Math.min(clampedIdx + 1, quest.stops.length - 1);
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
    const stopIds = new Set(quest.stops.map((s) => s.id));
    setProgress((prev) => ({
      ...prev,
      stepIdx: 0,
      doneIds: prev.doneIds.filter((id) => !stopIds.has(id)),
      skippedIds: prev.skippedIds.filter((id) => !stopIds.has(id)),
      activeSideQuestId: null,
    }));
  };

  const fitWholeQuestOnMap = () => {
    const map = mapRef.current;
    if (!map) return;
    const bounds = L.latLngBounds(quest.stops.map((s) => [s.lat, s.lng] as [number, number]));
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
    <div className="space-y-4">
      {/* Top Quest Selector & Live GPS Bar */}
      <div
        className="rounded-3xl border p-4 sm:p-5 shadow-xs space-y-3"
        style={{ backgroundColor: quest.softBg, borderColor: quest.border }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {DAY_QUESTS.map((q) => {
              const active = q.id === quest.id;
              return (
                <button
                  key={q.id}
                  onClick={() => switchQuest(q.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-extrabold border transition cursor-pointer ${
                    active
                      ? 'text-white border-transparent shadow-sm'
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

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setGpsEnabled((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition cursor-pointer ${
                gpsEnabled
                  ? 'bg-[#2563EB] text-white border-transparent shadow-xs'
                  : 'bg-white text-[#5C3A47] border-[#E2C6D2] hover:bg-[#FFF8FA]'
              }`}
              title="Show your live GPS dot & distance to the next stop"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              {gpsEnabled ? 'Live GPS On' : 'Use Live GPS'}
            </button>
            <button
              onClick={handleResetQuest}
              className="inline-flex items-center gap-1 rounded-full bg-white/85 hover:bg-white border border-[#E2C6D2] px-3 py-1.5 text-xs font-bold text-[#7C4B5E] transition cursor-pointer"
              title="Restart this day's quest from Stop 1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#4F253A]">
              {quest.emoji} {quest.title}
            </h2>
            <span className="text-xs font-extrabold text-[#6E445A]">
              {completedInQuest} / {quest.stops.length} stops done
            </span>
          </div>
          <p className="text-xs text-[#6E4D5D]">{quest.subtitle}</p>
          {/* Progress bar */}
          <div className="h-2 w-full rounded-full bg-white/80 overflow-hidden border border-black/5">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${(completedInQuest / quest.stops.length) * 100}%`,
                backgroundColor: quest.accent,
              }}
            />
          </div>
          {gpsError && (
            <p className="text-[11px] font-bold text-[#A6344E]">GPS note: {gpsError}</p>
          )}
        </div>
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
            <div className="rounded-3xl bg-white border-2 border-[#DFAAC0] p-5 sm:p-6 shadow-md space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white"
                    style={{ backgroundColor: quest.accent }}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    {questComplete
                      ? 'Quest Complete ♡'
                      : `Now Going To · Stop ${clampedIdx + 1} of ${quest.stops.length}`}
                  </span>
                  {currentStop.optional && (
                    <span className="rounded-full bg-[#FFF4E5] text-[#9A5B14] border border-[#F2D5A7] px-2.5 py-0.5 text-[11px] font-bold">
                      Optional
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                  {liveDistance !== null && (
                    <span className="rounded-full bg-[#E6F0FF] text-[#1D4ED8] px-2.5 py-1">
                      📍 {formatDist(liveDistance)}
                    </span>
                  )}
                  <span className="rounded-full bg-[#FAF2F6] text-[#7D4B5E] px-2.5 py-1">
                    ⏱ {currentStop.estTime}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#5A2135] leading-tight">
                  {currentStop.title}
                </h3>
                <p className="text-sm font-semibold text-[#8A5468] mt-1">{currentStop.subtitle}</p>
              </div>

              {/* Exact Transit / Exit / Floor Navigation Box */}
              <div className="rounded-2xl bg-[#FDF4F8] border border-[#F0CEDC] p-4 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#9E3355]">
                  {currentStop.mode === 'transit' ? (
                    <Train className="w-4 h-4" />
                  ) : (
                    <Footprints className="w-4 h-4" />
                  )}
                  <span>{currentStop.transitBadge}</span>
                </div>
                <p className="text-sm text-[#4A2535] leading-relaxed font-medium">
                  {currentStop.navInstruction}
                </p>
              </div>

              {/* Mission Tip */}
              <div className="rounded-2xl bg-[#FAF8FC] border border-[#E8DDF0] p-3.5 text-xs sm:text-sm text-[#583C66] leading-relaxed">
                <strong className="text-[#7A4D91]">✨ Mission Tip: </strong>
                {currentStop.missionTip}
              </div>

              {/* 1-Tap Navigation + Progress Controls */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href={buildGoogleMapsDirUrl(
                    currentStop.mapsQuery,
                    currentStop.lat,
                    currentStop.lng,
                    currentStop.mode
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 min-w-[210px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#C95D7E] hover:bg-[#B14A6A] text-white px-5 py-3.5 text-sm font-extrabold shadow-sm transition"
                >
                  <Navigation className="w-4 h-4" />
                  Open Live {currentStop.mode === 'transit' ? 'Tube / Bus' : 'Walking'} Directions
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  onClick={handleCompleteCurrent}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#2F855A] hover:bg-[#256D49] text-white px-5 py-3.5 text-sm font-extrabold shadow-sm transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {nextStop ? 'Done · Next Stop' : 'Finish Quest!'}
                  {nextStop && <ChevronRight className="w-4 h-4" />}
                </button>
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

          {/* Clickable Full Quest Timeline */}
          <div className="rounded-3xl bg-white border border-[#E8CED9] p-4 space-y-2 shadow-2xs">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#8C5366] px-1">
              All {quest.stops.length} Stops — Tap Any to Jump
            </h4>
            <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
              {quest.stops.map((s, idx) => {
                const isDone = progress.doneIds.includes(s.id);
                const isSkipped = progress.skippedIds.includes(s.id);
                const isCurrent = !activeSideQuest && idx === clampedIdx;
                return (
                  <button
                    key={s.id}
                    onClick={() =>
                      setProgress((prev) => ({
                        ...prev,
                        stepIdx: idx,
                        activeSideQuestId: null,
                      }))
                    }
                    className={`w-full text-left rounded-2xl border p-2.5 flex items-start gap-2.5 transition cursor-pointer ${
                      isCurrent
                        ? 'bg-[#FDF0F4] border-[#D98AA4] shadow-2xs'
                        : isDone
                          ? 'bg-[#F3FAF6] border-[#CCE6D6] opacity-80'
                          : 'bg-white border-transparent hover:bg-[#FFF8FA] hover:border-[#F0DAE3]'
                    }`}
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
                        {s.sideQuests && s.sideQuests.length > 0 && (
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
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
