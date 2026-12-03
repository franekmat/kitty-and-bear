import type {
  AppData,
  DateIdeaItem,
  HomeItem,
  RestaurantItem,
  SectionKey,
  TravelTier,
  WinterItem,
} from '../types';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface ResolvedCoord extends LatLng {
  precision: 'exact' | 'geocoded' | 'area' | 'home';
  /** True if item is outside Greater London (e.g., Bath, Cambridge) */
  isDayTrip?: boolean;
}

export interface MapPlace {
  id: string;
  section: SectionKey;
  title: string;
  subtitle: string;
  area: string;
  travel: string;
  travelMins: number;
  travelTier: TravelTier;
  romance: number;
  budget: number | null;
  rating: number | null;
  status: string;
  highlight: string; // mustTry / bestMoment / requirements / details
  extraTag: string; // booking / setting / priority
  linkLabel: string;
  linkUrl: string;
  notes: string;
  coord: ResolvedCoord;
  /** Offset-adjusted display coordinate so co-located pins never stack invisibly */
  displayLat: number;
  displayLng: number;
  distanceKm: number;
  /** Original item object so Edit / Status update work straight from the map */
  rawItem: RestaurantItem | DateIdeaItem | WinterItem | HomeItem;
}

export const HOME_STRATFORD: LatLng = { lat: 51.5435, lng: -0.0068 };

const GEOCACHE_KEY = 'kitty_bear_geocache_v1';

// Exact curated coordinates for Kitty & Bear's London restaurants, dates & stores
const EXACT_VENUES: Record<string, LatLng & { isDayTrip?: boolean }> = {
  // Restaurants
  'bamboo-mat': { lat: 51.5476, lng: -0.0109 }, // East Village, Stratford (Victory Parade)
  'busaba': { lat: 51.5433, lng: -0.0076 }, // Westfield Stratford City
  'dimsum & noodles by apus': { lat: 51.5681, lng: 0.0085 }, // Leytonstone High Rd
  'panda cafe': { lat: 51.5698, lng: 0.0094 }, // Leytonstone
  'munch by modos': { lat: 51.5236, lng: -0.2597 }, // North Acton
  'singapulah': { lat: 51.5122, lng: -0.1319 }, // 53 Shaftesbury Ave, Soho
  'arang': { lat: 51.5117, lng: -0.1373 }, // 9 Golden Square, Soho
  'icco pizza': { lat: 51.5137, lng: -0.1312 }, // Goodge St / Soho
  'kaosarn': { lat: 51.4628, lng: -0.1684 }, // St John's Hill / Clapham Junction
  'mambow': { lat: 51.5554, lng: -0.0558 }, // 78 Lower Clapton Rd
  'c&r cafe restaurant': { lat: 51.5119, lng: -0.1322 }, // 4-5 Rupert Court, Chinatown
  'roti king': { lat: 51.5038, lng: -0.1129 }, // 97 Lower Marsh, Waterloo
  "normah's": { lat: 51.5126, lng: -0.1874 }, // Queensway Market, Bayswater
  'yauatcha soho': { lat: 51.5136, lng: -0.1355 }, // 15-17 Broadwick St, Soho
  'bistro freddie': { lat: 51.5256, lng: -0.0772 }, // 74 Luke St, Shoreditch
  'galvin la chapelle': { lat: 51.5194, lng: -0.0749 }, // 35 Spital Sq, Spitalfields
  'padella shoreditch': { lat: 51.5249, lng: -0.0785 }, // 1 Phipp St, Shoreditch
  'mei mei': { lat: 51.5055, lng: -0.0910 }, // Borough Market
  'the oystermen': { lat: 51.5118, lng: -0.1235 }, // 32 Henrietta St, Covent Garden
  'wright brothers (battersea)': { lat: 51.4822, lng: -0.1445 }, // Battersea Power Station
  "bentley's oyster bar & grill": { lat: 51.5096, lng: -0.1375 }, // 11-15 Swallow St, Piccadilly
  'seabird': { lat: 51.5067, lng: -0.1047 }, // The Hoxton Southwark, 40 Blackfriars Rd
  'three uncles': { lat: 51.5177, lng: -0.0802 }, // 12 Devonshire Row, Liverpool St
  'joy king lau': { lat: 51.5114, lng: -0.1304 }, // 3 Leicester St, Chinatown
  'royal china (baker st)': { lat: 51.5186, lng: -0.1563 }, // 24-26 Baker St
  'gold mine': { lat: 51.5129, lng: -0.1879 }, // 102 Queensway, Bayswater
  'canteen food hall (design district)': { lat: 51.5002, lng: 0.0068 }, // Soames Walk, Design District, North Greenwich
  'sichuan restaurant greenwich': { lat: 51.4914, lng: 0.0148 }, // Millennium Leisure Park, Bugsby's Way
  'the oystercatcher': { lat: 51.4945, lng: 0.0018 }, // Greenwich Peninsula Riverside
  'haidilao hot pot (the o2)': { lat: 51.5031, lng: 0.0033 }, // Icon Outlet at The O2, Peninsula Square
  'kolamba east': { lat: 51.5223, lng: -0.0777 }, // 12 Blossom St, Spitalfields / Shoreditch
  'kinkally': { lat: 51.5186, lng: -0.1354 }, // 43 Charlotte St, Fitzrovia
  'mangal 2': { lat: 51.5476, lng: -0.0756 }, // 4 Stoke Newington Rd, Dalston
  'barrafina (borough yards / soho)': { lat: 51.5056, lng: -0.0913 }, // 2 Dirty Lane, Borough Yards (also Dean St Soho)
  'ognisko': { lat: 51.4981, lng: -0.1740 }, // 55 Exhibition Rd, South Kensington
  'dim sum duck': { lat: 51.5313, lng: -0.1157 }, // 180-186 Pentonville Rd, King's Cross
  'dim sum & duck (pentonville rd)': { lat: 51.5313, lng: -0.1157 }, // 180-186 Pentonville Rd, King's Cross
  'yi-ban': { lat: 51.5082, lng: 0.0569 }, // London Regatta Centre, 1012 Dockside Rd, Royal Albert Dock
  'pearl liang': { lat: 51.5186, lng: -0.1806 }, // 8 Sheldon Sq, Paddington
  'imperial treasure': { lat: 51.5076, lng: -0.1328 }, // 9 Waterloo Place, St James's
  'a. wong (lunch dim sum)': { lat: 51.4932, lng: -0.1394 }, // 70 Wilton Rd, Pimlico / Victoria
  'a. wong': { lat: 51.4932, lng: -0.1394 }, // 70 Wilton Rd, Pimlico / Victoria

  // Date ideas
  'winter wonderland': { lat: 51.5076, lng: -0.1636 }, // Hyde Park
  'golf': { lat: 51.5008, lng: 0.0063 }, // Greenwich Peninsula Golf Range (O2)
  'christmas at kew / glasshouses': { lat: 51.4787, lng: -0.2956 }, // Royal Botanic Gardens, Kew
  'ice skating at somerset house + mulled wine': { lat: 51.5111, lng: -0.1171 }, // Somerset House, Strand
  'sunset views at sky garden / horizon 22': { lat: 51.5113, lng: -0.0836 }, // 20 Fenchurch St
  'candlelight concert or cosy jazz night': { lat: 51.5134, lng: -0.1316 }, // Ronnie Scott's / Soho
  'evening gallery late + wine bar': { lat: 51.5076, lng: -0.0994 }, // Tate Modern, Bankside
  'columbia road flower market + canal walk': { lat: 51.5290, lng: -0.0706 }, // Columbia Rd, Bethnal Green
  'little venice to camden canal walk + cosy pub': { lat: 51.5223, lng: -0.1819 }, // Little Venice Basin
  'hampstead heath, kenwood house + crepes': { lat: 51.5646, lng: -0.1674 }, // Kenwood House / Heath
  'greenwich observatory sunset + uber boat': { lat: 51.4769, lng: -0.0005 }, // Royal Observatory Greenwich
  'pottery painting or wheel-throwing for two': { lat: 51.5318, lng: -0.0566 }, // Hackney / East London studio
  'sofa cinema night (everyman / electric)': { lat: 51.5356, lng: -0.1255 }, // Everyman on the Canal, King's Cross
  'richmond park + petersham nurseries tea': { lat: 51.4465, lng: -0.2999 }, // Petersham Nurseries / Richmond Park
  'bath & thermae bath spa rooftop pool': { lat: 51.3811, lng: -2.3590, isDayTrip: true },
  'cambridge winter walk + fitzbillies buns': { lat: 52.2025, lng: 0.1180, isDayTrip: true },

  // Winter wardrobe & stores
  'arket': { lat: 51.5137, lng: -0.1411 }, // 224 Regent St (also 27-29 Long Acre, Covent Garden)
  'cos': { lat: 51.5432, lng: -0.0056 }, // Westfield Stratford
  'uniqlo': { lat: 51.5439, lng: -0.0072 }, // Westfield Stratford
  'the north face': { lat: 51.5429, lng: -0.0066 }, // Westfield Stratford
  'long light-coloured real-down parka': { lat: 51.5126, lng: -0.1404 }, // Regent Street shopping strip
  'warm winter boots / shoes (to choose)': { lat: 51.5441, lng: -0.0062 }, // Westfield Stratford
  'tk maxx (westfield stratford)': { lat: 51.5438, lng: -0.0080 }, // Westfield Stratford City
  'tk maxx flagship (oxford st · gold label)': { lat: 51.5136, lng: -0.1569 }, // 508-520 Oxford St (Marble Arch / Bond St)
  'tk maxx (covent garden)': { lat: 51.5129, lng: -0.1257 }, // 15-17 Long Acre, Covent Garden
  'john lewis (westfield stratford & oxford st)': { lat: 51.5150, lng: -0.1453 }, // 300 Oxford St flagship (also Westfield Stratford)
  'massimo dutti': { lat: 51.5131, lng: -0.1405 }, // Regent Street flagship
  'lululemon flagship': { lat: 51.5124, lng: -0.1399 }, // 179-191 Regent St
  '& other stories': { lat: 51.5141, lng: -0.1415 }, // 256-258 Regent St
  'zara (westfield stratford & regent st)': { lat: 51.5430, lng: -0.0073 }, // Westfield Stratford (also Regent St)
  'mango (westfield stratford & oxford st)': { lat: 51.5434, lng: -0.0053 }, // Westfield Stratford (also Oxford St)
  'cotswold outdoor / snow+rock': { lat: 51.5133, lng: -0.1266 }, // 4 Mercer St, Covent Garden
  'nordic outdoor': { lat: 51.5142, lng: -0.1254 }, // 48-49 Neal St, Covent Garden
  'ellis brigham': { lat: 51.5112, lng: -0.1222 }, // 10-12 Southampton St, Covent Garden
  'selfridges (women’s outerwear 3f)': { lat: 51.5144, lng: -0.1528 }, // 400 Oxford St
  "selfridges (women's outerwear 3f)": { lat: 51.5144, lng: -0.1528 }, // 400 Oxford St
  'm&s pure merino crew neck jumper (ivory)': { lat: 51.5425, lng: -0.0082 }, // M&S Westfield Stratford (Unit D3)
  'uniqlo 100% merino crew neck cardigan': { lat: 51.5439, lng: -0.0072 }, // UNIQLO Westfield Stratford
  'uniqlo heattech cashmere blend top + leggings': { lat: 51.5440, lng: -0.0071 }, // UNIQLO Westfield Stratford
  'uniqlo 100% cashmere beanie (off white / beige)': { lat: 51.5438, lng: -0.0073 }, // UNIQLO Westfield Stratford
  'russell & bromley (regent st & covent garden)': { lat: 51.5130, lng: -0.1243 }, // 107 Long Acre, Covent Garden (also 126 Regent St)
  'kurt geiger flagship (regent st)': { lat: 51.5125, lng: -0.1401 }, // 198 Regent St
  'bobbies paris (marylebone)': { lat: 51.5204, lng: -0.1520 }, // 102 Marylebone High St

  // Common London home stores (for any home items referencing them)
  'ikea': { lat: 51.4917, lng: 0.0135 }, // IKEA Greenwich (closest to Stratford!)
  'ikea greenwich': { lat: 51.4917, lng: 0.0135 },
  'homesense greenwich': { lat: 51.4889, lng: 0.0176 }, // Greenwich Shopping Park, Bugsby's Way
  'dunelm greenwich': { lat: 51.4883, lng: 0.0191 }, // Greenwich Shopping Park, Bugsby's Way
  'b&q greenwich': { lat: 51.4898, lng: 0.0168 }, // Bugsby's Way, Greenwich
  'søstrene grene': { lat: 51.5029, lng: 0.0032 }, // Outlet Shopping at The O2
  'sostrene grene': { lat: 51.5029, lng: 0.0032 }, // Outlet Shopping at The O2
  'christmas supermarket': { lat: 51.5431, lng: -0.0074 }, // Westfield Stratford Lower Ground (The Street)
  'ikea oxford street': { lat: 51.5152, lng: -0.1419 },
  'john lewis': { lat: 51.5431, lng: -0.0085 }, // John Lewis Westfield Stratford
  'm&s': { lat: 51.5425, lng: -0.0082 }, // M&S Home Westfield Stratford
  'm&s home': { lat: 51.5425, lng: -0.0082 },
  'argos': { lat: 51.5416, lng: -0.0028 }, // Stratford Centre
  'loon fung': { lat: 51.5415, lng: -0.0018 }, // Loon Fung Stratford Shopping Centre (33-34 The Mall, E15)
  'tian tian': { lat: 51.5142, lng: 0.0094 }, // Tian Tian Market Canning Town (1 stop Jubilee)
  'tk maxx': { lat: 51.5438, lng: -0.0080 }, // TK Maxx Home Westfield Stratford
  'miniso': { lat: 51.5436, lng: -0.0066 }, // Miniso Westfield Stratford
  'muji': { lat: 51.5131, lng: -0.1359 }, // Carnaby / Soho
  'flying tiger': { lat: 51.5435, lng: -0.0064 }, // Westfield Stratford
  'zara home': { lat: 51.5117, lng: -0.1397 }, // Regent Street
  'h&m home': { lat: 51.5433, lng: -0.0069 }, // H&M Home Westfield Stratford
  'columbia road': { lat: 51.5290, lng: -0.0706 }, // Columbia Road Flower Market (Sun 8am–3pm)
  'selfridges': { lat: 51.5144, lng: -0.1528 }, // Oxford Street
  'liberty': { lat: 51.5138, lng: -0.1401 }, // Regent Street
  'harrods': { lat: 51.4994, lng: -0.1632 }, // Knightsbridge
};

// Comprehensive London neighbourhoods & UK day-trip fallback dictionary (100+ locations)
const LONDON_AREAS: Array<{ keys: string[]; lat: number; lng: number; isDayTrip?: boolean }> = [
  { keys: ['east village', 'victory parade'], lat: 51.5475, lng: -0.0110 },
  { keys: ['westfield stratford', 'westfield'], lat: 51.5434, lng: -0.0068 },
  { keys: ['stratford', 'e20'], lat: 51.5418, lng: -0.0033 },
  { keys: ['hackney wick'], lat: 51.5433, lng: -0.0247 },
  { keys: ['leytonstone'], lat: 51.5683, lng: 0.0083 },
  { keys: ['leyton'], lat: 51.5566, lng: -0.0054 },
  { keys: ['walthamstow'], lat: 51.5830, lng: -0.0196 },
  { keys: ['lower clapton', 'clapton'], lat: 51.5554, lng: -0.0558 },
  { keys: ['hackney', 'london fields'], lat: 51.5450, lng: -0.0553 },
  { keys: ['dalston'], lat: 51.5465, lng: -0.0755 },
  { keys: ['stoke newington'], lat: 51.5612, lng: -0.0736 },
  { keys: ['victoria park'], lat: 51.5365, lng: -0.0390 },
  { keys: ['bethnal green', 'columbia road'], lat: 51.5273, lng: -0.0555 },
  { keys: ['mile end', 'bow'], lat: 51.5252, lng: -0.0332 },
  { keys: ['shoreditch', 'old street', 'hoxton'], lat: 51.5246, lng: -0.0780 },
  { keys: ['spitalfields', 'brick lane'], lat: 51.5194, lng: -0.0750 },
  { keys: ['whitechapel', 'aldgate'], lat: 51.5155, lng: -0.0706 },
  { keys: ['liverpool street', 'liverpool st', 'bishopsgate'], lat: 51.5178, lng: -0.0823 },
  { keys: ['city of london', 'bank', 'fenchurch', 'st paul', 'moorgate'], lat: 51.5138, lng: -0.0886 },
  { keys: ['tower bridge', 'tower hill'], lat: 51.5055, lng: -0.0754 },
  { keys: ['canary wharf', 'isle of dogs'], lat: 51.5054, lng: -0.0235 },
  { keys: ['greenwich peninsula', 'o2', 'north greenwich'], lat: 51.5008, lng: 0.0032 },
  { keys: ['greenwich'], lat: 51.4826, lng: -0.0077 },
  { keys: ['borough market', 'london bridge', 'borough'], lat: 51.5055, lng: -0.0910 },
  { keys: ['bermondsey'], lat: 51.4981, lng: -0.0811 },
  { keys: ['southwark', 'bankside', 'blackfriars'], lat: 51.5060, lng: -0.1025 },
  { keys: ['waterloo', 'south bank', 'southbank'], lat: 51.5036, lng: -0.1143 },
  { keys: ['chinatown', 'leicester square'], lat: 51.5114, lng: -0.1306 },
  { keys: ['soho', 'shaftesbury', 'broadwick', 'carnaby', 'golden sq', 'greek st'], lat: 51.5136, lng: -0.1365 },
  { keys: ['covent garden', 'seven dials'], lat: 51.5117, lng: -0.1240 },
  { keys: ['strand', 'somerset house', 'aldwych'], lat: 51.5111, lng: -0.1180 },
  { keys: ['holborn', 'lincoln'], lat: 51.5174, lng: -0.1200 },
  { keys: ['farringdon', 'clerkenwell', 'smithfield'], lat: 51.5203, lng: -0.1053 },
  { keys: ['bloomsbury', 'russell square', 'tottenham court'], lat: 51.5219, lng: -0.1286 },
  { keys: ['fitzrovia', 'goodge'], lat: 51.5194, lng: -0.1380 },
  { keys: ['regent st', 'regent street', 'oxford street', 'oxford circus'], lat: 51.5138, lng: -0.1410 },
  { keys: ['mayfair', 'piccadilly', 'bond street'], lat: 51.5095, lng: -0.1450 },
  { keys: ['marylebone', 'baker st', 'baker street'], lat: 51.5200, lng: -0.1540 },
  { keys: ['westminster', 'st james', 'whitehall'], lat: 51.4995, lng: -0.1270 },
  { keys: ['victoria', 'belgravia', 'pimlico'], lat: 51.4965, lng: -0.1447 },
  { keys: ['hyde park', 'knightsbridge'], lat: 51.5045, lng: -0.1635 },
  { keys: ['south kensington', 'south ken', 'chelsea', 'sloane'], lat: 51.4941, lng: -0.1738 },
  { keys: ['kensington', 'high street kensington'], lat: 51.5009, lng: -0.1930 },
  { keys: ['notting hill', 'portobello'], lat: 51.5116, lng: -0.2054 },
  { keys: ['bayswater', 'queensway'], lat: 51.5125, lng: -0.1875 },
  { keys: ['paddington'], lat: 51.5154, lng: -0.1755 },
  { keys: ['maida vale', 'little venice'], lat: 51.5240, lng: -0.1835 },
  { keys: ['camden', 'primrose hill', 'chalk farm'], lat: 51.5390, lng: -0.1426 },
  { keys: ["king's cross", 'kings cross', 'coal drops', 'st pancras'], lat: 51.5348, lng: -0.1252 },
  { keys: ['angel', 'islington', 'upper street'], lat: 51.5362, lng: -0.1033 },
  { keys: ['hampstead', 'kenwood'], lat: 51.5565, lng: -0.1780 },
  { keys: ['highgate'], lat: 51.5715, lng: -0.1460 },
  { keys: ['battersea'], lat: 51.4816, lng: -0.1445 },
  { keys: ['clapham', 'wandsworth'], lat: 51.4630, lng: -0.1670 },
  { keys: ['brixton'], lat: 51.4613, lng: -0.1156 },
  { keys: ['peckham', 'camberwell'], lat: 51.4737, lng: -0.0695 },
  { keys: ['dulwich'], lat: 51.4457, lng: -0.0861 },
  { keys: ['vauxhall', 'nine elms'], lat: 51.4856, lng: -0.1243 },
  { keys: ['fulham', 'parsons green'], lat: 51.4749, lng: -0.2010 },
  { keys: ['hammersmith'], lat: 51.4927, lng: -0.2239 },
  { keys: ['shepherd', 'white city'], lat: 51.5059, lng: -0.2215 },
  { keys: ['north acton', 'acton'], lat: 51.5236, lng: -0.2597 },
  { keys: ['ealing'], lat: 51.5130, lng: -0.3089 },
  { keys: ['chiswick'], lat: 51.4926, lng: -0.2610 },
  { keys: ['kew', 'kew gardens'], lat: 51.4787, lng: -0.2956 },
  { keys: ['richmond'], lat: 51.4613, lng: -0.3037 },
  { keys: ['putney'], lat: 51.4616, lng: -0.2165 },
  { keys: ['wimbledon'], lat: 51.4214, lng: -0.2064 },
  { keys: ['east / central london', 'east london'], lat: 51.5280, lng: -0.0650 },
  { keys: ['central london', 'central'], lat: 51.5125, lng: -0.1300 },
  // Popular UK Day Trips
  { keys: ['bath'], lat: 51.3811, lng: -2.3590, isDayTrip: true },
  { keys: ['cambridge'], lat: 52.2053, lng: 0.1218, isDayTrip: true },
  { keys: ['oxford'], lat: 51.7520, lng: -1.2577, isDayTrip: true },
  { keys: ['brighton'], lat: 50.8225, lng: -0.1372, isDayTrip: true },
  { keys: ['windsor'], lat: 51.4839, lng: -0.6044, isDayTrip: true },
  { keys: ['cotswolds', 'bourton'], lat: 51.8330, lng: -1.8433, isDayTrip: true },
  { keys: ['canterbury'], lat: 51.2802, lng: 1.0789, isDayTrip: true },
  { keys: ['rye'], lat: 50.9502, lng: 0.7332, isDayTrip: true },
  { keys: ['york'], lat: 53.9591, lng: -1.0815, isDayTrip: true },
  { keys: ['edinburgh'], lat: 55.9533, lng: -3.1883, isDayTrip: true },
];

export type GeoCache = Record<string, LatLng>;

export function loadGeoCache(): GeoCache {
  try {
    const raw = localStorage.getItem(GEOCACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as GeoCache;
  } catch {
    return {};
  }
}

export function saveGeoCache(cache: GeoCache) {
  try {
    localStorage.setItem(GEOCACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore storage limits
  }
}

export function cacheKeyForItem(title: string, area: string): string {
  return `${title.trim().toLowerCase()}::${area.trim().toLowerCase()}`;
}

export function isNonMappableLocation(area: string, entryType?: string, kind?: string): boolean {
  const a = area.trim().toLowerCase();
  const et = (entryType || '').trim().toLowerCase();
  const k = (kind || '').trim().toLowerCase();
  if (et.includes('online') || a === 'online') return true;
  if (k === 'at home' || a === 'home' || a === 'at home') return true;
  return false;
}

export function resolveItemCoord(
  title: string,
  area: string,
  geoCache: GeoCache,
  explicitLat?: number | null,
  explicitLng?: number | null
): ResolvedCoord | null {
  if (
    typeof explicitLat === 'number' &&
    typeof explicitLng === 'number' &&
    !Number.isNaN(explicitLat) &&
    !Number.isNaN(explicitLng)
  ) {
    const isDayTrip = Math.hypot(explicitLat - 51.51, explicitLng + 0.1) > 0.55;
    return { lat: explicitLat, lng: explicitLng, precision: 'exact', isDayTrip };
  }

  const normTitle = title.trim().toLowerCase();
  const normArea = area.trim().toLowerCase();

  // 1. Exact curated London venue match
  const exact = EXACT_VENUES[normTitle];
  if (exact) {
    return { lat: exact.lat, lng: exact.lng, precision: 'exact', isDayTrip: exact.isDayTrip };
  }

  // Partial exact venue check (e.g. "IKEA / Argos" or "John Lewis Stratford")
  for (const [venueKey, coords] of Object.entries(EXACT_VENUES)) {
    if (venueKey.length >= 4 && (normTitle === venueKey || normArea.includes(venueKey))) {
      return { lat: coords.lat, lng: coords.lng, precision: 'exact', isDayTrip: coords.isDayTrip };
    }
  }

  // 2. Cached live Nominatim geocode from previous lookup
  const ck = cacheKeyForItem(title, area);
  if (geoCache[ck]) {
    const c = geoCache[ck];
    const isDayTrip = Math.hypot(c.lat - 51.51, c.lng + 0.1) > 0.55;
    return { lat: c.lat, lng: c.lng, precision: 'geocoded', isDayTrip };
  }

  // 3. London neighbourhood / UK day trip match against area or title
  const haystack = `${normArea} ${normTitle}`;
  for (const entry of LONDON_AREAS) {
    if (entry.keys.some((k) => haystack.includes(k))) {
      return {
        lat: entry.lat,
        lng: entry.lng,
        precision: 'area',
        isDayTrip: entry.isDayTrip,
      };
    }
  }

  return null;
}

/**
 * Polite live OpenStreetMap Nominatim lookup for newly added items not in our exact directory.
 * Biased to Greater London / UK so venue names like "Dishoom" or "Flat Iron" resolve cleanly!
 */
export async function geocodeLondonPlace(title: string, area: string): Promise<LatLng | null> {
  const cleanTitle = title.replace(/\(.*?\)/g, '').trim();
  const cleanArea = area.replace(/\(.*?\)/g, '').trim();
  const queries = [
    `${cleanTitle}, ${cleanArea || 'London'}, UK`,
    cleanArea ? `${cleanArea}, London, UK` : `${cleanTitle}, London, UK`,
  ];

  for (const q of queries) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=gb&q=${encodeURIComponent(
        q
      )}`;
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
        },
      });
      if (!res.ok) continue;
      const arr = (await res.json()) as Array<{ lat?: string; lon?: string }>;
      if (arr.length > 0 && arr[0].lat && arr[0].lon) {
        const lat = parseFloat(arr[0].lat);
        const lng = parseFloat(arr[0].lon);
        if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
          return { lat, lng };
        }
      }
    } catch {
      // ignore network failure
    }
  }
  return null;
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Extracts all mappable items across Restaurants, Date ideas, Winter stores & Home stores,
 * plus counts of non-map items (at-home / online / no store yet).
 */
export function buildMapPlaces(
  data: AppData,
  geoCache: GeoCache
): {
  places: MapPlace[];
  unmappedCount: number;
  needsGeocoding: Array<{ key: string; title: string; area: string }>;
} {
  const rawPlaces: Omit<MapPlace, 'displayLat' | 'displayLng'>[] = [];
  const needsGeocoding: Array<{ key: string; title: string; area: string }> = [];
  let unmappedCount = 0;

  const maybeQueueGeocode = (title: string, area: string, coord: ResolvedCoord | null) => {
    const ck = cacheKeyForItem(title, area);
    if ((!coord || coord.precision === 'area') && !geoCache[ck] && title.trim()) {
      needsGeocoding.push({ key: ck, title, area });
    }
  };

  // 1. Restaurants
  for (const r of data.restaurants) {
    if (isNonMappableLocation(r.area)) {
      unmappedCount++;
      continue;
    }
    const coord = resolveItemCoord(r.name, r.area, geoCache, r.lat, r.lng);
    maybeQueueGeocode(r.name, r.area, coord);
    const finalCoord: ResolvedCoord = coord || { lat: 51.5135, lng: -0.128, precision: 'area' };
    rawPlaces.push({
      id: r.id,
      section: 'restaurants',
      title: r.name,
      subtitle: r.cuisine || 'Restaurant',
      area: r.area || 'London',
      travel: r.travel,
      travelMins: r.travelMins,
      travelTier: r.travelTier,
      romance: r.romance,
      budget: r.budget,
      rating: r.rating,
      status: r.status || 'Idea',
      highlight: r.mustTry,
      extraTag: r.booking || r.occasion,
      linkLabel: r.linkLabel,
      linkUrl: r.linkUrl,
      notes: r.notes,
      coord: finalCoord,
      distanceKm: haversineKm(HOME_STRATFORD, finalCoord),
      rawItem: r,
    });
  }

  // 2. Date ideas
  for (const d of data.dates) {
    if (isNonMappableLocation(d.area, undefined, d.kind)) {
      unmappedCount++;
      continue;
    }
    const coord = resolveItemCoord(d.name, d.area, geoCache, d.lat, d.lng);
    maybeQueueGeocode(d.name, d.area, coord);
    const finalCoord: ResolvedCoord = coord || { lat: 51.512, lng: -0.124, precision: 'area' };
    rawPlaces.push({
      id: d.id,
      section: 'dates',
      title: d.name,
      subtitle: d.kind || 'Date idea',
      area: d.area || 'London',
      travel: d.travel,
      travelMins: d.travelMins,
      travelTier: d.travelTier,
      romance: d.romance,
      budget: d.budget,
      rating: d.rating,
      status: d.status || 'Idea',
      highlight: d.bestMoment || d.timeNeeded,
      extraTag: d.setting,
      linkLabel: d.linkLabel,
      linkUrl: d.linkUrl,
      notes: d.notes,
      coord: finalCoord,
      distanceKm: haversineKm(HOME_STRATFORD, finalCoord),
      rawItem: d,
    });
  }

  // 3. Winter wardrobe stores & physical shopping pieces
  for (const w of data.winter) {
    if (isNonMappableLocation(w.area, w.entryType)) {
      unmappedCount++;
      continue;
    }
    const coord = resolveItemCoord(w.storeOrPiece, w.area, geoCache, w.lat, w.lng);
    maybeQueueGeocode(w.storeOrPiece, w.area, coord);
    if (!coord) {
      unmappedCount++;
      continue;
    }
    rawPlaces.push({
      id: w.id,
      section: 'winter',
      title: w.storeOrPiece,
      subtitle: `${w.entryType || 'Store'} · ${w.item}`,
      area: w.area || 'London',
      travel: w.area.toLowerCase().includes('westfield') ? '★ ~5 min walk · Westfield Stratford' : '',
      travelMins: w.area.toLowerCase().includes('westfield') ? 5 : 28,
      travelTier: w.area.toLowerCase().includes('westfield') ? 'tier1' : 'tier2',
      romance: 0,
      budget: w.price,
      rating: null,
      status: w.status || 'To browse',
      highlight: w.requirements,
      extraTag: w.priority,
      linkLabel: w.linkLabel,
      linkUrl: w.linkUrl,
      notes: w.notes,
      coord,
      distanceKm: haversineKm(HOME_STRATFORD, coord),
      rawItem: w,
    });
  }

  // 4. Home items that mention a physical London store (e.g. IKEA, John Lewis, Argos, Muji)
  for (const h of data.home) {
    const storeStr = (h.store || '').trim();
    if (!storeStr || storeStr.toLowerCase() === 'amazon' || storeStr.toLowerCase() === 'online') {
      unmappedCount++;
      continue;
    }
    const coord = resolveItemCoord(storeStr, storeStr, geoCache, h.lat, h.lng);
    if (!coord) {
      unmappedCount++;
      continue;
    }
    rawPlaces.push({
      id: h.id,
      section: 'home',
      title: `${h.item} (${storeStr})`,
      subtitle: `${h.room || 'Our home'} · ${h.when || ''}`.trim(),
      area: storeStr,
      travel: '',
      travelMins: Math.max(5, Math.round(haversineKm(HOME_STRATFORD, coord) * 4.2)),
      travelTier: haversineKm(HOME_STRATFORD, coord) < 2 ? 'tier1' : 'tier3',
      romance: 0,
      budget: h.budget,
      rating: null,
      status: h.status || 'Idea',
      highlight: h.details,
      extraTag: h.priority,
      linkLabel: h.linkLabel,
      linkUrl: h.linkUrl,
      notes: h.notes,
      coord,
      distanceKm: haversineKm(HOME_STRATFORD, coord),
      rawItem: h,
    });
  }

  // Deterministic gentle spiral separation so pins at the exact same mall/street never hide each other
  const buckets = new Map<string, number[]>();
  rawPlaces.forEach((p, idx) => {
    const key = `${p.coord.lat.toFixed(4)},${p.coord.lng.toFixed(4)}`;
    const list = buckets.get(key) || [];
    list.push(idx);
    buckets.set(key, list);
  });

  const places: MapPlace[] = rawPlaces.map((p) => ({
    ...p,
    displayLat: p.coord.lat,
    displayLng: p.coord.lng,
  }));

  buckets.forEach((indices) => {
    if (indices.length <= 1) return;
    indices.forEach((itemIdx, k) => {
      const angle = (k / indices.length) * Math.PI * 2 + 0.4;
      const radius = 0.00055 + Math.floor(k / 6) * 0.00038;
      places[itemIdx].displayLat = places[itemIdx].coord.lat + Math.sin(angle) * radius * 0.72;
      places[itemIdx].displayLng = places[itemIdx].coord.lng + Math.cos(angle) * radius * 1.15;
    });
  });

  return { places, unmappedCount, needsGeocoding };
}
