import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  Plus,
  Shuffle,
  Sparkles,
  Train,
  Utensils,
  X,
} from 'lucide-react';
import type { RestaurantItem, SyncConfig } from '../types';
import { getCuisineMeta } from '../utils/cuisineMeta';
import {
  haversineKm,
  loadGeoCache,
  resolveItemCoord,
  type LatLng,
} from '../utils/londonGeo';
import {
  loadAiKey,
  loadOpenAiModel,
  scoutNewRestaurants,
  type ScoutedRestaurant,
} from '../utils/aiFill';

type BudgetTier = 'any' | 'cheap' | 'mid' | 'special';
type DistanceTier = 'any' | 'near_home' | 'quick' | 'central' | 'gps';
type CravingGroup = 'any' | 'se_asian' | 'chinese' | 'seafood' | 'euro' | 'jp_kr';

interface Props {
  restaurants: RestaurantItem[];
  syncCfg: SyncConfig;
  onSaveScouted: (payload: Record<string, unknown>) => Promise<void>;
  onClose: () => void;
}

const CRAVING_GROUPS: Array<{ id: CravingGroup; label: string; match: (c: string) => boolean }> = [
  { id: 'any', label: '🎲 Anything', match: () => true },
  {
    id: 'se_asian',
    label: '🇲🇾 Malaysian / Thai',
    match: (c) => /malay|thai|singapor|vietnam|indones|asian/.test(c),
  },
  {
    id: 'chinese',
    label: '🇭🇰🥟 Dim Sum / Chinese',
    match: (c) => /chinese|dim\s?sum|canton|sichuan|hotpot|roast|noodle/.test(c),
  },
  {
    id: 'seafood',
    label: '🦪 Seafood / Oysters',
    match: (c) => /oyster|seafood|fish/.test(c),
  },
  {
    id: 'euro',
    label: '🇮🇹🇫🇷 Euro / Pasta',
    match: (c) => /italian|french|british|greek|spanish|pasta|pizza/.test(c),
  },
  {
    id: 'jp_kr',
    label: '🇰🇷🇯🇵 Korean / JP',
    match: (c) => /korean|japan|nikkei|sushi|ramen/.test(c),
  },
];

function matchesBudget(budget: number | null, tier: BudgetTier): boolean {
  if (tier === 'any') return true;
  if (budget === null) return false;
  if (tier === 'cheap') return budget <= 45;
  if (tier === 'mid') return budget > 45 && budget <= 85;
  return budget > 85;
}

function buildMapsUrl(name: string, area: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${name} ${area} London`
  )}`;
}

export const SmartPickModal: React.FC<Props> = ({
  restaurants,
  syncCfg,
  onSaveScouted,
  onClose,
}) => {
  const [mode, setMode] = useState<'match' | 'scout'>('match');

  // Matcher state
  const [budgetTier, setBudgetTier] = useState<BudgetTier>('any');
  const [distanceTier, setDistanceTier] = useState<DistanceTier>('any');
  const [craving, setCraving] = useState<CravingGroup>('any');
  const [walkInOnly, setWalkInOnly] = useState(false);
  const [untriedOnly, setUntriedOnly] = useState(true);
  const [romanticOnly, setRomanticOnly] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  // Live GPS for "Near Me Right Now"
  const [userPos, setUserPos] = useState<LatLng | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  useEffect(() => {
    if (distanceTier !== 'gps') return;
    if (userPos) return;
    if (!navigator.geolocation) {
      setGpsStatus('GPS unavailable in this browser');
      return;
    }
    setGpsStatus('Locating you…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsStatus(null);
      },
      (err) => {
        setGpsStatus(err.message || 'Location permission declined');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [distanceTier, userPos]);

  // AI Scout state
  const [scoutBudget, setScoutBudget] = useState<BudgetTier>('mid');
  const [scoutArea, setScoutArea] = useState('Easy direct link from Stratford (Elizabeth Line / Greater Anglia / Jubilee)');
  const [scoutCuisine, setScoutCuisine] = useState(
    '🌍 Surprise us! Exceptionally good NEW cuisines & hidden gems (not our usuals)'
  );
  const [scoutNote, setScoutNote] = useState('');
  const [scoutLoading, setScoutLoading] = useState(false);
  const [scoutError, setScoutError] = useState<string | null>(null);
  const [scoutProvider, setScoutProvider] = useState<string | null>(null);
  const [scoutResults, setScoutResults] = useState<ScoutedRestaurant[]>([]);
  const [savedNames, setSavedNames] = useState<string[]>([]);
  const [savingName, setSavingName] = useState<string | null>(null);

  const geoCache = useMemo(() => loadGeoCache(), []);

  // Compute smart ranked matches from existing list
  const rankedMatches = useMemo(() => {
    const cravingDef = CRAVING_GROUPS.find((g) => g.id === craving) || CRAVING_GROUPS[0];

    const scored = restaurants
      .map((r) => {
        const cLow = (r.cuisine || '').toLowerCase();
        if (!matchesBudget(r.budget, budgetTier)) return null;
        if (!cravingDef.match(cLow)) return null;
        if (walkInOnly && (r.booking || '').toLowerCase() !== 'walk-in') return null;
        if (untriedOnly && (r.status || '').toLowerCase() === 'tried') return null;
        if (romanticOnly && r.romance < 3) return null;

        let gpsKm: number | null = null;
        if (userPos) {
          const coord = resolveItemCoord(r.name, r.area, geoCache, r.lat, r.lng);
          if (coord) gpsKm = haversineKm(userPos, coord);
        }

        if (distanceTier === 'near_home' && r.travelMins > 15) return null;
        if (distanceTier === 'quick' && r.travelMins > 25) return null;
        if (distanceTier === 'central' && r.travelMins > 38) return null;
        if (distanceTier === 'gps' && gpsKm !== null && gpsKm > 4.5) return null;

        // Weighted quality + convenience score (0-100 scale)
        let score = 50;
        if (r.rating) score += (r.rating - 4.0) * 28; // 4.8★ => +22.4
        if (budgetTier === 'special') {
          score += r.romance * 5;
        } else {
          score += r.romance * 2.5;
        }
        if (distanceTier === 'gps' && gpsKm !== null) {
          score += Math.max(0, 22 - gpsKm * 5);
        } else {
          score += Math.max(0, 18 - Math.min(r.travelMins, 45) * 0.4);
        }
        if (r.status === 'Shortlist' || r.status === 'Planned') score += 6;
        if ((r.booking || '').toLowerCase() === 'walk-in') score += 3;

        // Gentle deterministic jitter when user clicks "Shuffle"
        if (shuffleSeed > 0) {
          const hash = (r.name.charCodeAt(0) * 17 + shuffleSeed * 31 + r.name.length * 13) % 19;
          score += hash - 9;
        }

        const reasons: string[] = [];
        if (r.rating && r.rating >= 4.5) reasons.push(`★ ${r.rating.toFixed(1)}`);
        if (gpsKm !== null && distanceTier === 'gps') {
          reasons.push(gpsKm < 1 ? `📍 ${Math.round(gpsKm * 1000)}m` : `📍 ${gpsKm.toFixed(1)} km`);
        } else if (r.travelMins < 999) {
          reasons.push(`🚆 ~${r.travelMins}m`);
        }
        if (r.budget !== null) reasons.push(`£${r.budget} for two`);
        if ((r.booking || '').toLowerCase() === 'walk-in') reasons.push('Walk-in');
        if (r.romance >= 4) reasons.push(`${r.romance}♡ romantic`);

        return { item: r, score, reasons, gpsKm };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.score - a.score);

    return scored;
  }, [
    restaurants,
    budgetTier,
    distanceTier,
    craving,
    walkInOnly,
    untriedOnly,
    romanticOnly,
    userPos,
    geoCache,
    shuffleSeed,
  ]);

  const top3 = rankedMatches.slice(0, 3);

  const handleRunScout = async () => {
    setScoutLoading(true);
    setScoutError(null);
    try {
      const favourites = [...restaurants]
        .sort((a, b) => (b.rating ?? 0) + b.romance * 0.2 - ((a.rating ?? 0) + a.romance * 0.2))
        .slice(0, 12)
        .map((r) => `${r.name} (${r.cuisine}, ${r.area})`);

      const { picks, provider } = await scoutNewRestaurants(
        {
          budgetTier: scoutBudget,
          cuisineVibe: scoutCuisine,
          areaVibe: scoutArea,
          extraNote: scoutNote,
          existingNames: restaurants.map((r) => r.name),
          favouriteSamples: favourites,
        },
        syncCfg,
        loadAiKey(),
        loadOpenAiModel()
      );
      setScoutResults(picks);
      setScoutProvider(provider);
      if (picks.length === 0) {
        setScoutError('No brand-new spots returned — try broadening the area or craving!');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('NO_KEY')) {
        setScoutError(
          'AI key not configured yet — open "+ Add" → "Set OpenAI / Gemini key" (or set the Cloudflare Worker secret) to enable AI Scout!'
        );
      } else {
        setScoutError(msg);
      }
    } finally {
      setScoutLoading(false);
    }
  };

  const handleSaveOne = async (pick: ScoutedRestaurant) => {
    setSavingName(pick.name);
    try {
      await onSaveScouted({
        name: pick.name,
        cuisine: pick.cuisine,
        area: pick.area,
        travel: pick.travel,
        romance: pick.romance,
        budget: pick.budget,
        occasion: pick.occasion,
        booking: pick.booking,
        mustTry: pick.mustTry,
        status: 'Shortlist',
        linkLabel: pick.linkLabel,
        linkUrl: pick.linkUrl,
        notes: [pick.notes, pick.whyMatch].filter(Boolean).join(' — '),
        rating: pick.rating,
        lat: pick.lat,
        lng: pick.lng,
      });
      setSavedNames((prev) => [...prev, pick.name]);
    } finally {
      setSavingName(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3A1E2B]/45 backdrop-blur-xs p-3 sm:p-4">
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden rounded-3xl bg-[#FFFDFD] border border-[#ECC6D3] shadow-2xl">
        {/* Header + Mode Tabs */}
        <div className="shrink-0 bg-[#FDF0F4] px-5 py-3.5 border-b border-[#ECC6D3] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#8E2B4B] inline-flex items-center gap-1.5">
              <Sparkles className="w-5 h-5 text-[#C95D7E]" />
              <span>Pick Tonight’s Spot ♡</span>
            </h2>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 text-[#8C5366] hover:bg-[#F7DCE5] transition cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 rounded-full bg-white border border-[#E4B8C8] p-0.5 text-xs font-extrabold">
            <button
              onClick={() => setMode('match')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 transition cursor-pointer ${
                mode === 'match' ? 'bg-[#C95D7E] text-white shadow-2xs' : 'text-[#8C5366]'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>Best From Our List ({restaurants.length})</span>
            </button>
            <button
              onClick={() => setMode('scout')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 transition cursor-pointer ${
                mode === 'scout' ? 'bg-[#7A4D91] text-white shadow-2xs' : 'text-[#6B3E80]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Scout New Places</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {mode === 'match' ? (
            <>
              {/* Quick 3-Tap Criteria */}
              <div className="rounded-2xl bg-[#FFF7FA] border border-[#F0D6E0] p-3.5 space-y-3 text-xs">
                {/* Budget */}
                <div className="space-y-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8C5A6C]">
                    Budget (for two)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['any', 'Any £'],
                        ['cheap', '💸 Cheap (≤£45)'],
                        ['mid', '🍽️ Mid (£45–£85)'],
                        ['special', '🥂 Special (£85+)'],
                      ] as [BudgetTier, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        onClick={() => setBudgetTier(id)}
                        className={`rounded-full px-3 py-1 font-bold border transition cursor-pointer ${
                          budgetTier === id
                            ? 'bg-[#C95D7E] text-white border-transparent shadow-2xs'
                            : 'bg-white text-[#5C3A47] border-[#E6CBD5] hover:bg-[#FFF9FB]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Distance */}
                <div className="space-y-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8C5A6C]">
                    Distance
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['any', 'Anywhere'],
                        ['near_home', '🚶 Near Stratford (≤15m)'],
                        ['quick', '🚆 Quick Direct (≤25m)'],
                        ['central', '🌆 Central (≤38m)'],
                        ['gps', '📍 Near Me Now (GPS)'],
                      ] as [DistanceTier, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        onClick={() => setDistanceTier(id)}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-bold border transition cursor-pointer ${
                          distanceTier === id
                            ? id === 'gps'
                              ? 'bg-[#2563EB] text-white border-transparent shadow-2xs'
                              : 'bg-[#C95D7E] text-white border-transparent shadow-2xs'
                            : 'bg-white text-[#5C3A47] border-[#E6CBD5] hover:bg-[#FFF9FB]'
                        }`}
                      >
                        {id === 'gps' && <LocateFixed className="w-3 h-3" />}
                        {label}
                      </button>
                    ))}
                  </div>
                  {gpsStatus && <p className="text-[11px] font-semibold text-[#1D4ED8]">{gpsStatus}</p>}
                </div>

                {/* Craving */}
                <div className="space-y-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8C5A6C]">
                    Craving
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {CRAVING_GROUPS.map((g) => (
                      <button
                        key={g.id}
                        onClick={() => setCraving(g.id)}
                        className={`rounded-full px-3 py-1 font-bold border transition cursor-pointer ${
                          craving === g.id
                            ? 'bg-[#C95D7E] text-white border-transparent shadow-2xs'
                            : 'bg-white text-[#5C3A47] border-[#E6CBD5] hover:bg-[#FFF9FB]'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Vibe Toggles */}
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#F2DCE4]">
                  <label className="inline-flex items-center gap-1.5 font-bold text-[#6E4456] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={walkInOnly}
                      onChange={(e) => setWalkInOnly(e.target.checked)}
                      className="accent-[#C95D7E] rounded cursor-pointer"
                    />
                    Walk-in only
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-bold text-[#6E4456] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={untriedOnly}
                      onChange={(e) => setUntriedOnly(e.target.checked)}
                      className="accent-[#C95D7E] rounded cursor-pointer"
                    />
                    Untried only
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-bold text-[#6E4456] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={romanticOnly}
                      onChange={(e) => setRomanticOnly(e.target.checked)}
                      className="accent-[#C95D7E] rounded cursor-pointer"
                    />
                    Romantic (3♡+)
                  </label>
                  {rankedMatches.length > 1 && (
                    <button
                      onClick={() => setShuffleSeed((s) => s + 1)}
                      className="ml-auto inline-flex items-center gap-1 rounded-full bg-white border border-[#E4B8C8] px-2.5 py-1 text-[11px] font-extrabold text-[#9E3355] hover:bg-[#FDF0F4] cursor-pointer"
                    >
                      <Shuffle className="w-3 h-3" /> Shuffle top 3
                    </button>
                  )}
                </div>
              </div>

              {/* Ranked Top 3 Results */}
              {top3.length === 0 ? (
                <div className="rounded-2xl bg-[#FFF8FA] border border-[#F0D8E2] p-6 text-center space-y-2.5">
                  <p className="font-display text-lg font-bold text-[#8E2B4B]">
                    No saved spot matches all those filters yet!
                  </p>
                  <p className="text-xs text-[#7E5465]">
                    Loosen one filter above — OR let our AI Scout discover 4 high-bar new London spots that fit!
                  </p>
                  <button
                    onClick={() => {
                      setScoutBudget(budgetTier);
                      setMode('scout');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#7A4D91] hover:bg-[#653B7A] text-white px-4 py-2 text-xs font-extrabold cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Scout New Matches with AI →
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-[#8C5366]">
                    Top {top3.length} of {rankedMatches.length} matching spots (ranked by rating, closeness &amp; vibe):
                  </p>
                  {top3.map(({ item: r, reasons }, idx) => {
                    const cm = getCuisineMeta(r.cuisine, r.name);
                    const isTop = idx === 0;
                    return (
                      <article
                        key={r.id}
                        className={`rounded-2xl border p-4 space-y-2.5 transition ${
                          isTop
                            ? 'bg-gradient-to-br from-[#FFF8FB] to-white border-2 border-[#D884A0] shadow-sm'
                            : 'bg-white border-[#EFE0E6]'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                                  isTop
                                    ? 'bg-[#C95D7E] text-white'
                                    : 'bg-[#F5E7EC] text-[#7D4B5E]'
                                }`}
                              >
                                {isTop ? '🏆 #1 Best Match' : `#${idx + 1} Runner-up`}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${cm.bg} ${cm.text} ${cm.border}`}
                              >
                                <span>{cm.icon}</span>
                                <span>{r.cuisine}</span>
                              </span>
                            </div>
                            <h3 className="font-display text-lg font-bold text-[#6E2C36] leading-snug">
                              {r.name}
                            </h3>
                            <p className="text-xs text-[#8A585C] inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {r.area}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-1 justify-end">
                            {reasons.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full bg-[#FAF2F5] border border-[#EED8E0] px-2 py-0.5 text-[11px] font-bold text-[#6E3B4E]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>

                        {r.mustTry && (
                          <p className="text-xs text-[#59353B] bg-[#FFF9FB] rounded-xl px-3 py-1.5 border border-[#F3DFE7]">
                            <strong className="text-[#9E3355]">Must-try:</strong> {r.mustTry}
                          </p>
                        )}

                        {r.travel && (
                          <p className="text-[11px] text-[#356B52] inline-flex items-center gap-1 font-semibold">
                            <Train className="w-3 h-3 shrink-0" /> {r.travel}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <a
                            href={buildMapsUrl(r.name, r.area)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#C95D7E] hover:bg-[#B24B6B] text-white px-3.5 py-1.5 text-xs font-extrabold transition"
                          >
                            <Navigation className="w-3.5 h-3.5" /> Directions
                          </a>
                          {r.linkUrl && (
                            <a
                              href={r.linkUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E4C2CE] hover:bg-[#FFF5F8] text-[#8E3554] px-3 py-1.5 text-xs font-bold transition"
                            >
                              {r.linkLabel || 'Menu'} <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            /* TAB 2: AI SCOUT — CURATED HIGH-BAR NEW LONDON SPOTS */
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#F9F3FC] border border-[#E2D0EC] p-3.5 space-y-3 text-xs">
                <p className="text-xs text-[#5D3C70] leading-relaxed">
                  Uses your existing <strong>4.5★+ taste profile</strong> (Malaysian, Dim Sum, Oysters,
                  Asian &amp; Euro gems) and <strong>automatically excludes all {restaurants.length} places</strong>{' '}
                  you already have so you only see genuinely high-bar new discoveries.
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['cheap', '💸 Cheap (≤£45)'],
                      ['mid', '🍽️ Mid (£45–£85)'],
                      ['special', '🥂 Special (£85+)'],
                      ['any', 'Any £'],
                    ] as [BudgetTier, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setScoutBudget(id)}
                      className={`rounded-full px-3 py-1 font-bold border transition cursor-pointer ${
                        scoutBudget === id
                          ? 'bg-[#7A4D91] text-white border-transparent'
                          : 'bg-white text-[#5D3C70] border-[#DFCCE8]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase text-[#7A548C] mb-1">
                      Area / Commute
                    </label>
                    <select
                      value={scoutArea}
                      onChange={(e) => setScoutArea(e.target.value)}
                      className="w-full rounded-xl bg-white border border-[#DFCCE8] px-2.5 py-1.5 text-xs font-semibold text-[#4D2F5E]"
                    >
                      <option>Easy direct link from Stratford (Elizabeth Line / Greater Anglia / Jubilee)</option>
                      <option>Near Stratford, East Village, Hackney Wick or Leytonstone</option>
                      <option>Soho, Chinatown or Covent Garden</option>
                      <option>Shoreditch, Spitalfields or Liverpool Street</option>
                      <option>Greenwich, Canary Wharf or Borough / London Bridge</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase text-[#7A548C] mb-1">
                      Cuisine Focus
                    </label>
                    <select
                      value={scoutCuisine}
                      onChange={(e) => setScoutCuisine(e.target.value)}
                      className="w-full rounded-xl bg-white border border-[#DFCCE8] px-2.5 py-1.5 text-xs font-semibold text-[#4D2F5E]"
                    >
                      <option>🌍 Surprise us! Exceptionally good NEW cuisines &amp; hidden gems (not our usuals)</option>
                      <option>Match our favourite cuisines (Malaysian, Dim Sum, Oysters, Asian, Pasta)</option>
                      <option>Authentic Malaysian, Singaporean, Thai or Vietnamese</option>
                      <option>Cantonese Dim Sum, Roast Duck, Noodles or Sichuan Hotpot</option>
                      <option>Fresh Oysters, Seafood or Japanese / Korean</option>
                      <option>Fresh Handmade Pasta, French Bistro or Cozy Wine Bar</option>
                      <option>Taiwanese, Sri Lankan, Georgian, Turkish Grill, Spanish Tapas or Mexican</option>
                    </select>
                  </div>
                </div>

                <input
                  value={scoutNote}
                  onChange={(e) => setScoutNote(e.target.value)}
                  placeholder="Optional craving, e.g. 'great ramen', 'cosy rainy-day soup', 'hidden gem brunch'…"
                  className="w-full rounded-xl bg-white border border-[#DFCCE8] px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#9669A8]"
                />

                <button
                  onClick={handleRunScout}
                  disabled={scoutLoading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#7A4D91] hover:bg-[#653B7A] text-white py-2.5 text-sm font-extrabold shadow-sm transition disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className={`w-4 h-4 ${scoutLoading ? 'animate-spin' : ''}`} />
                  {scoutLoading ? 'Scouting 4 high-bar London spots…' : 'Scout 4 New Matches Like Ours'}
                </button>
              </div>

              {scoutError && (
                <div className="rounded-2xl bg-[#FDE8EC] border border-[#F2C2CE] px-4 py-3 text-xs font-semibold text-[#A32B47]">
                  {scoutError}
                </div>
              )}

              {scoutResults.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-[#6E4D7D]">
                    Found {scoutResults.length} curated matches via {scoutProvider} — tap <strong>+ Add</strong> on any you love:
                  </p>
                  {scoutResults.map((p) => {
                    const cm = getCuisineMeta(p.cuisine, p.name);
                    const isSaved = savedNames.includes(p.name);
                    const isSaving = savingName === p.name;
                    return (
                      <article
                        key={p.name}
                        className="rounded-2xl bg-white border border-[#E5D5EE] p-4 space-y-2 shadow-2xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${cm.bg} ${cm.text} ${cm.border}`}
                              >
                                <span>{cm.icon}</span>
                                <span>{p.cuisine}</span>
                              </span>
                              {p.rating && (
                                <span className="rounded-full bg-[#FDF6DF] text-[#8A5810] px-2 py-0.5 text-[11px] font-extrabold">
                                  ★ {p.rating.toFixed(1)}
                                </span>
                              )}
                              {p.budget !== null && (
                                <span className="rounded-full bg-[#FFF4E8] text-[#9A5A22] px-2 py-0.5 text-[11px] font-extrabold">
                                  £{p.budget} for two
                                </span>
                              )}
                            </div>
                            <h4 className="font-display text-lg font-bold text-[#59326B]">{p.name}</h4>
                            <p className="text-xs text-[#7D5E8C] inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {p.area}
                              {p.booking && ` · ${p.booking}`}
                            </p>
                          </div>

                          <button
                            disabled={isSaved || isSaving}
                            onClick={() => handleSaveOne(p)}
                            className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                              isSaved
                                ? 'bg-[#E5F6EC] text-[#286B4E]'
                                : 'bg-[#C95D7E] hover:bg-[#B24B6B] text-white shadow-xs'
                            }`}
                          >
                            {isSaved ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Added ♡
                              </>
                            ) : isSaving ? (
                              'Adding…'
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" /> Add to List
                              </>
                            )}
                          </button>
                        </div>

                        {p.whyMatch && (
                          <p className="text-xs font-semibold text-[#643A78] bg-[#FAF4FC] border border-[#EBDCF3] rounded-xl px-3 py-1.5">
                            ✨ {p.whyMatch}
                          </p>
                        )}
                        {p.mustTry && (
                          <p className="text-xs text-[#59353B]">
                            <strong>Must-try:</strong> {p.mustTry}
                          </p>
                        )}
                        {p.travel && (
                          <p className="text-[11px] text-[#356B52] font-semibold">🚆 {p.travel}</p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
