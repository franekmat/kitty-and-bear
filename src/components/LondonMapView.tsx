import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Compass,
  ExternalLink,
  Home as HomeIcon,
  Layers,
  List,
  MapPin,
  Navigation,
  Pencil,
  Search,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Train,
  Utensils,
  X,
} from 'lucide-react';
import type { AppData, SectionKey, TravelTier } from '../types';
import {
  HOME_STRATFORD,
  buildMapPlaces,
  geocodeLondonPlace,
  loadGeoCache,
  saveGeoCache,
  type GeoCache,
  type MapPlace,
} from '../utils/londonGeo';
import type { EditableItem } from './AddItemModal';
import { getCuisineMeta } from '../utils/cuisineMeta';

type TileStyleKey = 'street' | 'osm' | 'ivory' | 'satellite';

const TILE_LAYERS: Record<
  TileStyleKey,
  {
    label: string;
    url: string;
    overlayUrl?: string;
    attribution: string;
    maxZoom: number;
  }
> = {
  street: {
    label: 'London Street',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap',
    maxZoom: 19,
  },
  osm: {
    label: 'Detailed Map',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  ivory: {
    label: 'Editorial Ivory',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    overlayUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap',
    maxZoom: 16,
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    overlayUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, Maxar, Earthstar Geographics',
    maxZoom: 19,
  },
};

const SECTION_STYLE: Record<
  SectionKey,
  {
    label: string;
    shortLabel: string;
    emoji: string;
    color: string;
    dark: string;
    softBg: string;
    border: string;
    icon: React.ReactNode;
  }
> = {
  restaurants: {
    label: 'Restaurants',
    shortLabel: 'Restaurants',
    emoji: '🍽️',
    color: '#C46572',
    dark: '#8F3643',
    softBg: '#FDF1EC',
    border: '#E9C4B9',
    icon: <Utensils className="w-3.5 h-3.5" />,
  },
  dates: {
    label: 'Date ideas',
    shortLabel: 'Dates',
    emoji: '✨',
    color: '#C95D7E',
    dark: '#932F50',
    softBg: '#FDF0F4',
    border: '#EAC0CE',
    icon: <Sparkles className="w-3.5 h-3.5" />,
  },
  winter: {
    label: 'Stores & Wardrobe',
    shortLabel: 'Stores',
    emoji: '🛍️',
    color: '#9669A8',
    dark: '#663D78',
    softBg: '#F6F0FA',
    border: '#D9C2E5',
    icon: <Snowflake className="w-3.5 h-3.5" />,
  },
  home: {
    label: 'Home stores',
    shortLabel: 'Home',
    emoji: '🏡',
    color: '#5E8E72',
    dark: '#38634B',
    softBg: '#EFF7F2',
    border: '#C1DEC9',
    icon: <HomeIcon className="w-3.5 h-3.5" />,
  },
};

const REGIONS: Array<{ id: string; label: string; center: [number, number]; zoom: number }> = [
  { id: 'london', label: 'All London', center: [51.516, -0.095], zoom: 12 },
  { id: 'stratford', label: 'Home · Stratford', center: [51.545, -0.006], zoom: 14 },
  { id: 'central', label: 'Soho & Central', center: [51.5125, -0.132], zoom: 14 },
  { id: 'east', label: 'Shoreditch & East', center: [51.525, -0.072], zoom: 14 },
  { id: 'south', label: 'Thames & South', center: [51.495, -0.105], zoom: 13 },
  { id: 'west', label: 'West & Parks', center: [51.505, -0.195], zoom: 13 },
  { id: 'daytrips', label: 'UK Day Trips', center: [51.72, -0.85], zoom: 8 },
];

const TIER_CHIPS: Array<{ id: TravelTier; label: string; symbol: string }> = [
  { id: 'tier1', symbol: '★', label: 'Walk / Rail' },
  { id: 'tier2', symbol: '◆', label: 'Elizabeth Line' },
  { id: 'tier3', symbol: '●', label: 'Tube / DLR' },
  { id: 'tier4', symbol: '○', label: 'Change / Trip' },
];

function createCustomPinIcon(place: MapPlace, isSelected: boolean, isHovered: boolean): L.DivIcon {
  const st = SECTION_STYLE[place.section];
  const scale = isSelected ? 1.24 : isHovered ? 1.14 : 1.0;
  const size = 34;
  const isDone = ['Tried', 'Done', 'Bought', 'Got it'].includes(place.status);
  const opacity = isDone && !isSelected ? 0.68 : 1;
  const pinEmoji =
    place.section === 'restaurants'
      ? getCuisineMeta(place.subtitle, place.title).pinIcon
      : st.emoji;

  const html = `
    <div style="position:relative;width:${size}px;height:${size + 8}px;transform:scale(${scale});transform-origin:bottom center;transition:transform 160ms ease;opacity:${opacity};">
      ${
        isSelected
          ? `<div class="kb-pin-pulse" style="position:absolute;left:2px;top:2px;width:30px;height:30px;border-radius:999px;background:${st.color};"></div>`
          : ''
      }
      <svg width="${size}" height="${size + 8}" viewBox="0 0 36 44" style="filter:drop-shadow(0 5px 8px rgba(74,30,46,0.34));overflow:visible;">
        <path d="M18 42 C18 42 33 27.5 33 16.5 C33 8.2 26.3 1.5 18 1.5 C9.7 1.5 3 8.2 3 16.5 C3 27.5 18 42 18 42 Z"
              fill="${st.color}" stroke="#FFFFFF" stroke-width="${isSelected ? '3' : '2.2'}"/>
        <circle cx="18" cy="16.5" r="10.5" fill="rgba(255,255,255,0.92)" />
        ${
          isDone
            ? `<circle cx="29" cy="6" r="5.5" fill="#2F9E66" stroke="#FFFFFF" stroke-width="1.6"/>
               <path d="M26.5 6 L28.3 7.8 L31.6 4.4" stroke="#FFFFFF" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
            : ''
        }
      </svg>
      <div style="position:absolute;top:5px;left:0;width:${size}px;text-align:center;font-size:13px;line-height:22px;pointer-events:none;">
        ${pinEmoji}
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: '',
    iconSize: [size, size + 8],
    iconAnchor: [size / 2, size + 6],
    tooltipAnchor: [0, -size - 4],
  });
}

function createHomePinIcon(): L.DivIcon {
  const html = `
    <div style="position:relative;width:40px;height:40px;">
      <div class="kb-pin-pulse" style="position:absolute;inset:2px;border-radius:999px;background:#E59A38;"></div>
      <div style="position:relative;width:40px;height:40px;border-radius:999px;background:linear-gradient(135deg,#F7CA65,#D9852B);border:3px solid #FFFFFF;box-shadow:0 6px 16px rgba(130,68,18,0.4);display:flex;align-items:center;justify-content:center;font-size:18px;">
        🏠
      </div>
    </div>
  `;
  return L.divIcon({
    html,
    className: '',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    tooltipAnchor: [0, -22],
  });
}

interface Props {
  data: AppData;
  focusSection?: SectionKey | null;
  onEditItem: (section: SectionKey, item: EditableItem) => void;
  onCycleStatus: (section: SectionKey, id: string, currentStatus: string) => void;
  onAddNew: (section: SectionKey) => void;
}

export const LondonMapView: React.FC<Props> = ({
  data,
  focusSection,
  onEditItem,
  onCycleStatus,
  onAddNew,
}) => {
  const [geoCache, setGeoCache] = useState<GeoCache>(() => loadGeoCache());
  const [geocodingCount, setGeocodingCount] = useState(0);

  // Filters
  const [activeSections, setActiveSections] = useState<Record<SectionKey, boolean>>(() =>
    focusSection
      ? {
          restaurants: focusSection === 'restaurants',
          dates: focusSection === 'dates',
          winter: focusSection === 'winter',
          home: focusSection === 'home',
        }
      : {
          restaurants: true,
          dates: true,
          winter: true,
          home: true,
        }
  );
  const [showHomePin, setShowHomePin] = useState(true);
  const [showRadiusRings, setShowRadiusRings] = useState(false);
  const [includeDayTrips, setIncludeDayTrips] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedTiers, setSelectedTiers] = useState<TravelTier[]>([]);
  const [selectedSubCat, setSelectedSubCat] = useState<string>('All');
  const [maxBudget, setMaxBudget] = useState<number>(250);
  const [minRomance, setMinRomance] = useState<number>(0);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [sortBy, setSortBy] = useState<'distance' | 'rating' | 'budget' | 'romance'>('distance');
  const [tileStyle, setTileStyle] = useState<TileStyleKey>('street');
  const [showMobileList, setShowMobileList] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Build all mapped places
  const { places, unmappedCount, needsGeocoding } = useMemo(
    () => buildMapPlaces(data, geoCache),
    [data, geoCache]
  );

  // Background live geocoder for any newly added item not in our exact directory
  const geocodingStartedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const queue = needsGeocoding.filter((n) => !geocodingStartedRef.current.has(n.key));
    if (queue.length === 0) return;

    let cancelled = false;
    queue.forEach((n) => geocodingStartedRef.current.add(n.key));
    setGeocodingCount((c) => c + queue.length);

    (async () => {
      try {
        let updatedCache = loadGeoCache();
        for (let i = 0; i < queue.length; i++) {
          if (cancelled) break;
          const item = queue[i];
          const coords = await geocodeLondonPlace(item.title, item.area);
          if (coords) {
            updatedCache = { ...updatedCache, [item.key]: coords };
            saveGeoCache(updatedCache);
            if (!cancelled) setGeoCache({ ...updatedCache });
          }
          if (!cancelled) setGeocodingCount((c) => Math.max(0, c - 1));
          if (i < queue.length - 1) {
            await new Promise((r) => setTimeout(r, 1050));
          }
        }
      } finally {
        setGeocodingCount(0);
      }
    })();

    return () => {
      cancelled = true;
      setGeocodingCount(0);
    };
  }, [needsGeocoding]);

  // Live per-section counts (before section filter, after search)
  const sectionCounts = useMemo(() => {
    const counts: Record<SectionKey, number> = { restaurants: 0, dates: 0, winter: 0, home: 0 };
    for (const p of places) counts[p.section]++;
    return counts;
  }, [places]);

  // Dynamic sub-categories (cuisines / date kinds / store types) for active sections
  const subCategories = useMemo(() => {
    const set = new Set<string>();
    places.forEach((p) => {
      if (activeSections[p.section] && p.subtitle) {
        set.add(p.subtitle);
      }
    });
    return Array.from(set).sort();
  }, [places, activeSections]);

  // Apply all filters
  const filteredPlaces = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = places.filter((p) => {
      if (!activeSections[p.section]) return false;
      if (!includeDayTrips && p.coord.isDayTrip) return false;

      if (q) {
        const hay = `${p.title} ${p.subtitle} ${p.area} ${p.highlight} ${p.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (statusFilter === 'ToTry') {
        if (['Tried', 'Done', 'Bought', 'Got it'].includes(p.status)) return false;
      } else if (statusFilter !== 'All') {
        if (statusFilter === 'DoneAll') {
          if (!['Tried', 'Done', 'Bought', 'Got it'].includes(p.status)) return false;
        } else if (p.status !== statusFilter) {
          return false;
        }
      }

      if (selectedTiers.length > 0 && !selectedTiers.includes(p.travelTier)) return false;
      if (selectedSubCat !== 'All' && p.subtitle !== selectedSubCat) return false;
      if (maxBudget < 250 && p.budget !== null && p.budget > maxBudget) return false;
      if (minRomance > 0 && (p.section === 'restaurants' || p.section === 'dates') && p.romance < minRomance) {
        return false;
      }

      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'rating') return (b.rating ?? -1) - (a.rating ?? -1);
      if (sortBy === 'budget') return (a.budget ?? 9999) - (b.budget ?? 9999);
      if (sortBy === 'romance') return b.romance - a.romance;
      return a.distanceKm - b.distanceKm;
    });
  }, [
    places,
    activeSections,
    includeDayTrips,
    search,
    statusFilter,
    selectedTiers,
    selectedSubCat,
    maxBudget,
    minRomance,
    sortBy,
  ]);

  const selectedPlace = useMemo(
    () => filteredPlaces.find((p) => p.id === selectedId) || places.find((p) => p.id === selectedId) || null,
    [filteredPlaces, places, selectedId]
  );

  // Leaflet map instance & layer refs
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileGroupRef = useRef<L.LayerGroup | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const homeLayerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<string, L.Marker>>(new Map());

  // Initialize Leaflet map once
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [51.518, -0.092],
      zoom: 12,
      zoomControl: false,
      scrollWheelZoom: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const tileGroup = L.layerGroup().addTo(map);
    const homeLayer = L.layerGroup().addTo(map);
    const markersLayer = L.layerGroup().addTo(map);

    map.on('click', () => setSelectedId(null));

    mapRef.current = map;
    tileGroupRef.current = tileGroup;
    homeLayerRef.current = homeLayer;
    markersLayerRef.current = markersLayer;

    return () => {
      map.remove();
      mapRef.current = null;
      tileGroupRef.current = null;
      homeLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Swap tile style cleanly (with optional crisp label overlay!)
  useEffect(() => {
    const group = tileGroupRef.current;
    if (!group) return;
    group.clearLayers();
    const spec = TILE_LAYERS[tileStyle];
    L.tileLayer(spec.url, {
      attribution: spec.attribution,
      maxZoom: spec.maxZoom,
    }).addTo(group);
    if (spec.overlayUrl) {
      L.tileLayer(spec.overlayUrl, {
        maxZoom: spec.maxZoom,
        opacity: 0.92,
      }).addTo(group);
    }
  }, [tileStyle]);

  // Render Home marker & optional travel radius circles
  useEffect(() => {
    const layer = homeLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showHomePin) return;

    if (showRadiusRings) {
      L.circle([HOME_STRATFORD.lat, HOME_STRATFORD.lng], {
        radius: 2500,
        color: '#D9852B',
        weight: 1.5,
        dashArray: '5 6',
        fillColor: '#F7CA65',
        fillOpacity: 0.08,
        interactive: false,
      }).addTo(layer);

      L.circle([HOME_STRATFORD.lat, HOME_STRATFORD.lng], {
        radius: 6500,
        color: '#C95D7E',
        weight: 1.4,
        dashArray: '6 8',
        fillColor: '#F4AEC2',
        fillOpacity: 0.04,
        interactive: false,
      }).addTo(layer);
    }

    const homeMarker = L.marker([HOME_STRATFORD.lat, HOME_STRATFORD.lng], {
      icon: createHomePinIcon(),
      zIndexOffset: 900,
    });
    homeMarker.bindTooltip('🏠 Our Home · Stratford (E20) ♡', {
      direction: 'top',
      className: 'kb-pin-tooltip',
      offset: [0, -14],
    });
    homeMarker.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      mapRef.current?.flyTo([HOME_STRATFORD.lat, HOME_STRATFORD.lng], 14, { duration: 0.7 });
    });
    homeMarker.addTo(layer);
  }, [showHomePin, showRadiusRings]);

  // Render filtered place pins
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    markerMapRef.current.clear();

    filteredPlaces.forEach((p) => {
      const isSelected = p.id === selectedId;
      const isHovered = p.id === hoveredId;
      const marker = L.marker([p.displayLat, p.displayLng], {
        icon: createCustomPinIcon(p, isSelected, isHovered),
        zIndexOffset: isSelected ? 1000 : isHovered ? 700 : 100,
      });

      const metaBits = [
        p.budget !== null ? `£${p.budget}` : null,
        p.rating ? `★ ${p.rating.toFixed(1)}` : null,
      ]
        .filter(Boolean)
        .join(' · ');

      marker.bindTooltip(
        `${SECTION_STYLE[p.section].emoji} ${p.title}${metaBits ? ` (${metaBits})` : ''}`,
        {
          direction: 'top',
          className: 'kb-pin-tooltip',
          offset: [0, -6],
        }
      );

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        setSelectedId(p.id);
        mapRef.current?.flyTo([p.displayLat, p.displayLng], Math.max(mapRef.current.getZoom(), 14), {
          duration: 0.55,
        });
      });

      marker.on('mouseover', () => setHoveredId(p.id));
      marker.on('mouseout', () => setHoveredId((cur) => (cur === p.id ? null : cur)));

      marker.addTo(layer);
      markerMapRef.current.set(p.id, marker);
    });
  }, [filteredPlaces, selectedId, hoveredId]);

  const toggleSection = (key: SectionKey) => {
    setActiveSections((prev) => ({ ...prev, [key]: !prev[key] }));
    setSelectedSubCat('All');
  };

  const toggleTier = (tier: TravelTier) => {
    setSelectedTiers((prev) =>
      prev.includes(tier) ? prev.filter((t) => t !== tier) : [...prev, tier]
    );
  };

  const fitVisiblePins = () => {
    const map = mapRef.current;
    if (!map) return;
    const pts: [number, number][] = filteredPlaces
      .filter((p) => !p.coord.isDayTrip)
      .map((p) => [p.displayLat, p.displayLng]);
    if (showHomePin) pts.push([HOME_STRATFORD.lat, HOME_STRATFORD.lng]);
    if (pts.length === 0) {
      map.flyTo([51.516, -0.095], 12, { duration: 0.6 });
      return;
    }
    const bounds = L.latLngBounds(pts);
    map.fitBounds(bounds, { padding: [46, 46], maxZoom: 15 });
  };

  const flyToPlace = (p: MapPlace) => {
    setSelectedId(p.id);
    setShowMobileList(false);
    mapRef.current?.flyTo([p.displayLat, p.displayLng], p.coord.isDayTrip ? 12 : 15, {
      duration: 0.65,
    });
  };

  const clearFilters = () => {
    setActiveSections({ restaurants: true, dates: true, winter: true, home: true });
    setSearch('');
    setStatusFilter('All');
    setSelectedTiers([]);
    setSelectedSubCat('All');
    setMaxBudget(250);
    setMinRomance(0);
    setIncludeDayTrips(true);
  };

  const activeFilterCount =
    Object.values(activeSections).filter((v) => !v).length +
    (search.trim() ? 1 : 0) +
    (statusFilter !== 'All' ? 1 : 0) +
    selectedTiers.length +
    (selectedSubCat !== 'All' ? 1 : 0) +
    (maxBudget < 250 ? 1 : 0) +
    (minRomance > 0 ? 1 : 0);

  return (
    <div className="space-y-3">
      {/* Ultra-Slim Map Control Bar (keeps 70%+ of mobile & desktop screen for the map!) */}
      <div className="rounded-2xl bg-white border border-[#ECCAD6] shadow-2xs p-2.5 sm:p-3 space-y-2">
        {/* Row 1: Category toggles + Search + Filters/Layers toggle + Fit */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
            {(['restaurants', 'dates', 'winter', 'home'] as SectionKey[]).map((key) => {
              const st = SECTION_STYLE[key];
              const count = sectionCounts[key];
              if (key === 'home' && count === 0) return null;
              const on = activeSections[key];
              return (
                <button
                  key={key}
                  onClick={() => toggleSection(key)}
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-full px-2.5 sm:px-3 py-1 text-xs font-extrabold border transition cursor-pointer shadow-2xs"
                  style={
                    on
                      ? { backgroundColor: st.color, color: '#FFFFFF', borderColor: 'transparent' }
                      : { backgroundColor: '#FFF9FB', color: '#8A5D6C', borderColor: '#EAD0D9' }
                  }
                >
                  <span>{st.emoji}</span>
                  <span>{st.shortLabel}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                      on ? 'bg-white/25 text-white' : 'bg-[#F5E7EC] text-[#7D4F5E]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 flex-1 sm:flex-initial justify-end">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-[#AE768A] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pins…"
                className="w-full rounded-full border border-[#E7C6D2] bg-[#FFFBFD] pl-8 pr-7 py-1 text-xs font-semibold text-[#4A2C38] placeholder:text-[#B38E9B] focus:outline-none focus:ring-2 focus:ring-[#D87B97]"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#A77486] hover:text-[#6B253E] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              onClick={() => setShowAdvanced((v) => !v)}
              className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold border transition cursor-pointer ${
                showAdvanced || activeFilterCount > 0
                  ? 'bg-[#FDF0F4] border-[#DDA8BC] text-[#9E3355]'
                  : 'bg-white border-[#E7C6D2] text-[#7D4B5D] hover:bg-[#FFF5F8]'
              }`}
              title="Filters, map style & Stratford rings"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-[#C95D7E] text-white px-1.5 text-[10px]">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <button
              onClick={fitVisiblePins}
              className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white border border-[#E7C6D2] px-2.5 py-1 text-xs font-bold text-[#7D4B5D] hover:bg-[#FFF5F8] transition cursor-pointer"
              title="Zoom map to fit visible London pins"
            >
              <Compass className="w-3.5 h-3.5 text-[#C95D7E]" />
              <span className="hidden sm:inline">Fit</span>
            </button>
          </div>
        </div>

        {/* Row 2: Single Horizontal Region Jump Strip (zero wrapping on mobile!) */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1.5 border-t border-[#F6E4EB]">
          {REGIONS.map((reg) => (
            <button
              key={reg.id}
              onClick={() => {
                if (reg.id === 'daytrips') setIncludeDayTrips(true);
                mapRef.current?.flyTo(reg.center, reg.zoom, { duration: 0.7 });
              }}
              className="shrink-0 whitespace-nowrap rounded-full bg-[#FFF7F9] hover:bg-[#FBE6EE] border border-[#F0D6DF] px-2.5 py-0.5 text-[11px] font-bold text-[#7D475B] transition cursor-pointer"
            >
              {reg.label}
            </button>
          ))}
        </div>

        {/* Optional Expanded Filters & Map Style Panel */}
        {showAdvanced && (
          <div className="rounded-2xl bg-[#FFF9FB] border border-[#F1D8E1] p-3 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F3DCE5]">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setShowHomePin((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold border transition cursor-pointer ${
                    showHomePin
                      ? 'bg-[#FDF4E2] text-[#9A5D14] border-[#EED29F]'
                      : 'bg-white text-[#9D7A84] border-[#EAD4DC]'
                  }`}
                >
                  🏠 Stratford Home
                </button>
                <button
                  onClick={() => setShowRadiusRings((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border transition cursor-pointer ${
                    showRadiusRings
                      ? 'bg-[#FBF0E4] text-[#9A5520] border-[#ECC7A4]'
                      : 'bg-white text-[#8D6170] border-[#EAD4DC]'
                  }`}
                >
                  ◎ Distance Rings
                </button>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <Layers className="w-3.5 h-3.5 text-[#A56E82] shrink-0" />
                <div className="inline-flex rounded-full bg-[#FAF0F4] border border-[#EAD0D9] p-0.5 text-[11px] font-bold">
                  {(['street', 'osm', 'ivory', 'satellite'] as TileStyleKey[]).map((key) => (
                    <button
                      key={key}
                      onClick={() => setTileStyle(key)}
                      className={`whitespace-nowrap rounded-full px-2.5 py-0.5 transition cursor-pointer ${
                        tileStyle === key
                          ? 'bg-white text-[#8E2B4B] shadow-2xs'
                          : 'text-[#8C5F6E] hover:text-[#5E283C]'
                      }`}
                    >
                      {TILE_LAYERS[key].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Status Filter */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-extrabold text-[#8E566A] mr-1">Status:</span>
                {[
                  { id: 'All', label: 'All' },
                  { id: 'ToTry', label: 'Unvisited only' },
                  { id: 'Idea', label: 'Idea' },
                  { id: 'Shortlist', label: 'Shortlist' },
                  { id: 'Planned', label: 'Planned' },
                  { id: 'DoneAll', label: 'Tried / Done' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setStatusFilter(opt.id)}
                    className={`rounded-full px-2.5 py-1 font-bold border transition cursor-pointer ${
                      statusFilter === opt.id
                        ? 'bg-[#C95D7E] text-white border-transparent'
                        : 'bg-white text-[#7A4A5B] border-[#EAD0D9] hover:bg-[#FDF0F4]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Travel Tier Filter */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-extrabold text-[#8E566A] mr-1">Travel:</span>
                {TIER_CHIPS.map((t) => {
                  const on = selectedTiers.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      onClick={() => toggleTier(t.id)}
                      className={`rounded-full px-2.5 py-1 font-bold border transition cursor-pointer ${
                        on
                          ? 'bg-[#5F3E8E] text-white border-transparent'
                          : 'bg-white text-[#7A4A5B] border-[#EAD0D9] hover:bg-[#F5EFFA]'
                      }`}
                    >
                      {t.symbol} {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-[#F4DFEA]">
              {/* Cuisine / Sub-category */}
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-[#8E566A]">Type / Cuisine:</span>
                <select
                  value={selectedSubCat}
                  onChange={(e) => setSelectedSubCat(e.target.value)}
                  className="rounded-xl border border-[#E6C3D0] bg-white px-2.5 py-1 text-xs font-bold text-[#5E283C]"
                >
                  <option value="All">All types</option>
                  {subCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Budget slider */}
              <label className="inline-flex items-center gap-2 font-bold text-[#7A4A5B]">
                <span>Max budget:</span>
                <input
                  type="range"
                  min={20}
                  max={250}
                  step={10}
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(Number(e.target.value))}
                  className="w-24 accent-[#C95D7E] cursor-pointer"
                />
                <span className="font-extrabold text-[#9E3355] w-14">
                  {maxBudget >= 250 ? 'Any' : `≤ £${maxBudget}`}
                </span>
              </label>

              {/* Romance */}
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-[#7A4A5B]">Romance:</span>
                {[0, 3, 4, 5].map((r) => (
                  <button
                    key={r}
                    onClick={() => setMinRomance(r)}
                    className={`rounded-full px-2 py-0.5 font-bold border cursor-pointer ${
                      minRomance === r
                        ? 'bg-[#C95D7E] text-white border-transparent'
                        : 'bg-white text-[#8E5266] border-[#EAD0D9]'
                    }`}
                  >
                    {r === 0 ? 'Any' : `${r}+ ♡`}
                  </button>
                ))}
              </div>

              {/* Day trips toggle */}
              <label className="inline-flex items-center gap-1.5 font-bold text-[#7A4A5B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDayTrips}
                  onChange={(e) => setIncludeDayTrips(e.target.checked)}
                  className="accent-[#C95D7E] rounded cursor-pointer"
                />
                <span>Include UK day trips</span>
              </label>

              {activeFilterCount > 0 && (
                <button
                  onClick={clearFilters}
                  className="ml-auto text-xs font-extrabold text-[#B63D62] hover:underline cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Split: Interactive Map + Synced Places Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Map Canvas Container */}
        <div className="kb-map lg:col-span-8 relative rounded-[26px] overflow-hidden border-2 border-[#ECC6D3] shadow-md bg-[#F5EFEA] h-[62vh] min-h-[420px] max-h-[600px]">
          <div ref={mapContainerRef} className="w-full h-full z-0" />

          {/* Top-left floating counter & geocoder status */}
          <div className="absolute top-3.5 left-3.5 z-[400] flex flex-wrap items-center gap-2 pointer-events-none">
            <span className="rounded-full bg-white/94 backdrop-blur-xs border border-[#EBC6D3] px-3.5 py-1.5 text-xs font-extrabold text-[#7E2C49] shadow-sm">
              📍 Showing {filteredPlaces.length} of {places.length} places
            </span>
            {geocodingCount > 0 && (
              <span className="rounded-full bg-[#FDF0F4]/95 border border-[#E7B6C8] px-3 py-1.5 text-[11px] font-bold text-[#9E3355] shadow-sm animate-pulse">
                ✨ Pinning {geocodingCount} new spot{geocodingCount > 1 ? 's' : ''}…
              </span>
            )}
          </div>

          {/* Mobile list toggle button */}
          <button
            onClick={() => setShowMobileList((v) => !v)}
            className="lg:hidden absolute top-3.5 right-3.5 z-[400] inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-[#EBC6D3] px-3.5 py-1.5 text-xs font-extrabold text-[#8E2B4B] shadow-sm cursor-pointer"
          >
            <List className="w-3.5 h-3.5" />
            {showMobileList ? 'Hide list' : `List (${filteredPlaces.length})`}
          </button>

          {/* Floating Selected Place Storybook Card */}
          {selectedPlace && (
            <div className="absolute bottom-4 left-4 right-14 sm:right-auto sm:w-[370px] z-[450] rounded-3xl bg-[#FFFDFD]/97 backdrop-blur-sm border-2 border-[#EBC3D1] shadow-2xl p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white"
                      style={{ backgroundColor: SECTION_STYLE[selectedPlace.section].color }}
                    >
                      {SECTION_STYLE[selectedPlace.section].emoji} {SECTION_STYLE[selectedPlace.section].shortLabel}
                    </span>
                    <button
                      onClick={() =>
                        onCycleStatus(selectedPlace.section, selectedPlace.id, selectedPlace.status)
                      }
                      title="Click to cycle status"
                      className="rounded-full bg-[#FDF0F4] border border-[#EBC5D3] px-2.5 py-0.5 text-[10px] font-extrabold text-[#9E3355] hover:bg-[#FCE1EB] transition cursor-pointer"
                    >
                      {selectedPlace.status} ↻
                    </button>
                    {selectedPlace.rating && (
                      <span className="rounded-full bg-[#FDF6DF] border border-[#EFD99A] px-2 py-0.5 text-[10px] font-extrabold text-[#8C5B12]">
                        ★ {selectedPlace.rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#7A2342] leading-snug">
                    {selectedPlace.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs font-bold text-[#8E5B6D]">
                    {selectedPlace.section === 'restaurants' ? (
                      (() => {
                        const cm = getCuisineMeta(selectedPlace.subtitle, selectedPlace.title);
                        return (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${cm.bg} ${cm.text} ${cm.border}`}
                          >
                            <span className="leading-none">{cm.icon}</span>
                            <span>{selectedPlace.subtitle}</span>
                          </span>
                        );
                      })()
                    ) : (
                      <span>{selectedPlace.subtitle}</span>
                    )}
                    <span>· {selectedPlace.area}</span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedId(null)}
                  className="rounded-full p-1 text-[#9C6578] hover:bg-[#FBE7EE] transition cursor-pointer shrink-0"
                  aria-label="Close card"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Meta stats row */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {selectedPlace.budget !== null && (
                  <span className="rounded-xl bg-[#FDF4EE] border border-[#F0D6C6] px-2.5 py-1 font-extrabold text-[#8F4D34]">
                    £{selectedPlace.budget}
                  </span>
                )}
                {selectedPlace.romance > 0 && (
                  <span className="rounded-xl bg-[#FDF0F4] border border-[#F0CBD8] px-2.5 py-1 font-extrabold text-[#B0345D]">
                    {'♡'.repeat(selectedPlace.romance)}
                  </span>
                )}
                <span className="rounded-xl bg-[#F2F7F4] border border-[#CBE0D2] px-2.5 py-1 font-bold text-[#2F6A4F]">
                  {selectedPlace.distanceKm < 1
                    ? `${Math.round(selectedPlace.distanceKm * 1000)}m from home`
                    : `${selectedPlace.distanceKm.toFixed(1)} km from Stratford`}
                </span>
              </div>

              {selectedPlace.travel && (
                <p className="flex items-start gap-1.5 text-[11px] font-semibold text-[#6F4B58] bg-[#FAF4F7] rounded-xl px-2.5 py-1.5">
                  <Train className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#B45D7A]" />
                  <span>{selectedPlace.travel}</span>
                </p>
              )}

              {selectedPlace.highlight && (
                <p className="text-xs text-[#5E3947]">
                  <span className="font-extrabold text-[#9A3A5B]">
                    {selectedPlace.section === 'restaurants'
                      ? 'Must try: '
                      : selectedPlace.section === 'dates'
                        ? 'Best moment: '
                        : 'Details: '}
                  </span>
                  {selectedPlace.highlight}
                </p>
              )}

              {selectedPlace.notes && (
                <p className="font-editorial italic text-xs text-[#795361] line-clamp-2">
                  {selectedPlace.notes}
                </p>
              )}

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&origin=${HOME_STRATFORD.lat},${HOME_STRATFORD.lng}&destination=${selectedPlace.coord.lat},${selectedPlace.coord.lng}&travelmode=transit`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C95D7E] hover:bg-[#AE4867] text-white px-3.5 py-1.5 text-xs font-extrabold shadow-2xs transition"
                >
                  <Navigation className="w-3.5 h-3.5" /> Directions
                </a>

                <button
                  onClick={() => onEditItem(selectedPlace.section, selectedPlace.rawItem)}
                  className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E5B8C8] hover:bg-[#FDF0F4] text-[#8E3554] px-3 py-1.5 text-xs font-bold transition cursor-pointer"
                >
                  <Pencil className="w-3 h-3" /> Edit
                </button>

                {selectedPlace.linkUrl && (
                  <a
                    href={selectedPlace.linkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-[#FAF2F6] border border-[#EAD0DA] hover:bg-[#F5E1EA] text-[#7D3A54] px-3 py-1.5 text-xs font-bold transition"
                  >
                    {selectedPlace.linkLabel || 'Website'} <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Synced Places List Sidebar */}
        <div
          className={`${
            showMobileList ? 'flex' : 'hidden lg:flex'
          } lg:col-span-4 flex-col rounded-[30px] bg-white border border-[#ECCAD6] shadow-2xs overflow-hidden h-[520px] sm:h-[640px]`}
        >
          <div className="bg-[#FDF2F6] border-b border-[#F1D5DF] px-4 py-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#7E2B48]">
                Mapped Places ({filteredPlaces.length})
              </h3>
              {unmappedCount > 0 && (
                <p className="text-[10px] font-bold text-[#9E6A7C]">
                  +{unmappedCount} at-home / online / unlocated items in Cards View
                </p>
              )}
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-full border border-[#E6C3D0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#6E354A] cursor-pointer"
            >
              <option value="distance">Nearest home</option>
              <option value="rating">Top Google ★</option>
              <option value="romance">Most romantic</option>
              <option value="budget">Lowest budget</option>
            </select>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#F6E6EC] p-2 space-y-1">
            {filteredPlaces.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                <MapPin className="w-8 h-8 text-[#D89EB2]" />
                <p className="text-sm font-bold text-[#8E5368]">
                  No places match these map filters.
                </p>
                <button
                  onClick={clearFilters}
                  className="rounded-full bg-[#C95D7E] text-white px-4 py-1.5 text-xs font-bold cursor-pointer"
                >
                  Show all London pins
                </button>
              </div>
            ) : (
              filteredPlaces.map((p) => {
                const st = SECTION_STYLE[p.section];
                const isSelected = p.id === selectedId;
                return (
                  <button
                    key={p.id}
                    onClick={() => flyToPlace(p)}
                    onMouseEnter={() => setHoveredId(p.id)}
                    onMouseLeave={() => setHoveredId((cur) => (cur === p.id ? null : cur))}
                    className={`w-full text-left rounded-2xl p-3 transition cursor-pointer flex items-start gap-2.5 border ${
                      isSelected
                        ? 'bg-[#FDF0F4] border-[#DE9BB3] shadow-2xs'
                        : 'bg-white border-transparent hover:bg-[#FFF7FA] hover:border-[#F2DAE3]'
                    }`}
                  >
                    <span
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 shadow-2xs mt-0.5"
                      style={{ backgroundColor: st.softBg, border: `1.5px solid ${st.border}` }}
                    >
                      {p.section === 'restaurants'
                        ? getCuisineMeta(p.subtitle, p.title).pinIcon
                        : st.emoji}
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-bold text-sm text-[#5A2135] truncate">{p.title}</span>
                        {p.budget !== null && (
                          <span className="text-[11px] font-extrabold text-[#9A5138] shrink-0">
                            £{p.budget}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-semibold text-[#8E5D6F] truncate">
                        {p.section === 'restaurants'
                          ? `${getCuisineMeta(p.subtitle, p.title).icon} ${p.subtitle}`
                          : p.subtitle}{' '}
                        · {p.area}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold text-[#9C6C7D] pt-0.5">
                        <span>
                          {p.distanceKm < 1
                            ? `${Math.round(p.distanceKm * 1000)}m`
                            : `${p.distanceKm.toFixed(1)} km`}
                        </span>
                        {p.rating && <span className="text-[#9E6B14]">★ {p.rating.toFixed(1)}</span>}
                        {p.romance > 0 && <span className="text-[#C45577]">{'♡'.repeat(p.romance)}</span>}
                        <span className="ml-auto rounded-full bg-[#FAF0F4] px-2 py-0.2 text-[#8C455E]">
                          {p.status}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Quick Add footer inside sidebar */}
          <div className="border-t border-[#F3DCE4] bg-[#FFFBFD] px-3 py-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#925E70]">Add straight to map:</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => onAddNew('restaurants')}
                className="rounded-full bg-[#FDF1EC] hover:bg-[#F9E0D5] border border-[#E9C4B9] px-2.5 py-1 text-[10px] font-extrabold text-[#9A424E] cursor-pointer"
              >
                + Restaurant
              </button>
              <button
                onClick={() => onAddNew('dates')}
                className="rounded-full bg-[#FDF0F4] hover:bg-[#FADCE6] border border-[#EAC0CE] px-2.5 py-1 text-[10px] font-extrabold text-[#9E3355] cursor-pointer"
              >
                + Date
              </button>
              <button
                onClick={() => onAddNew('winter')}
                className="rounded-full bg-[#F6F0FA] hover:bg-[#EADBF3] border border-[#D9C2E5] px-2.5 py-1 text-[10px] font-extrabold text-[#6E4484] cursor-pointer"
              >
                + Store
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
