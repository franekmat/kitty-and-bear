import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Sparkles,
  Wind,
  ShieldCheck,
  AlertTriangle,
  Footprints,
  Shirt,
  Undo2,
  BookOpen,
} from 'lucide-react';

type GuideTab = 'route' | 'checklist' | 'wind' | 'coats' | 'merino' | 'returns';

const DOC_URL =
  'https://docs.google.com/document/d/1BDj_ipwpyP2fbIrj4iL_3sKDje0Bb861wWOnfW3PN4o/edit';

const ROUTE_STORAGE_KEY = 'kitty_bear_sat_route_v1';
const CHECK_STORAGE_KEY = 'kitty_bear_coat_check_v1';

interface Props {
  onOpenWinterMap: () => void;
  onSwitchToItems: () => void;
}

const ROUTE_STOPS = [
  {
    id: 'step-1',
    time: '10:00–11:15 · 3 min walk from home',
    title: 'Westfield Stratford — Floor-by-Floor Loop',
    badge: 'Start here',
    stores: [
      'GROUND FLOOR (Level 0): TK Maxx (The Street — grab & keep receipt if you spot a gem!) → The North Face (Centrale Arcade · Arctic Parka) → COS (Ground Floor) → John Lewis (Ground Floor entrance, multi-floor)',
      'ESCALATOR TO FIRST FLOOR (Level 1): UNIQLO (Seamless Down Long ~£179.90 + £24.90 Cashmere Beanie & HEATTECH) → M&S (Ivory Merino Jumper Size S C&C) → Zara → Mango',
      'BONUS LOWER GROUND (Level -1): Christmas Supermarket (The Street), Flying Tiger, MINISO & Kenji (+ H&M Home on Ground Floor)',
    ],
    tip: 'Walk Ground → First Floor in ~60 mins to calibrate Kitty’s length, ivory/cream tone & warmth. Note: ARKET is on Regent St & Covent Garden (not Westfield).',
  },
  {
    id: 'step-2',
    time: '11:20–13:15 · Elizabeth Line (14 min)',
    title: 'Stratford → Bond St (Davies St Exit) → Oxford & Regent St',
    badge: 'Zero Backtracking',
    stores: [
      'TRAIN: Walk 3 mins to Stratford Station → Elizabeth Line westbound → 5 stops (14 min) to Bond Street → take DAVIES STREET / MARYLEBONE LANE (Western) EXIT (NOT Hanover Square!)',
      'OXFORD ST (walk west → east): Optional 4m left to TK Maxx Gold Label Flagship (508 Oxford St) → Selfridges (400 Oxford St · 3F Women’s Outerwear, 2m from Davies St exit!) → 5m east to John Lewis Flagship (300 Oxford St)',
      'REGENT ST (turn right at Oxford Circus, walk south): & Other Stories (256) → ARKET (224 · Re:Down Cream!) → COS Flagship (222, next door!) → Lululemon Flagship (179–191 · Wunder Puff Bone!) → Massimo Dutti (156)',
    ],
    tip: 'LUNCH ON THE WAY TO COVENT GARDEN (zero detour from Regent St!): cut east into Soho for Arang (9 Golden Sq · 2m from Lululemon) or Yauatcha (15 Broadwick St), OR walk 5m east into Chinatown for Singapulah (53 Shaftesbury Ave), C&R Cafe (Rupert Ct) or Joy King Lau (3 Leicester St) + Myka Greek froyo!',
  },
  {
    id: 'step-3',
    time: '14:30–16:15 · 5 min walk from Soho/Chinatown',
    title: 'Covent Garden Technical & Nordic Quarter (4-Min Cluster)',
    badge: 'Max Windproof',
    stores: [
      'Nordic Outdoor (48–49 Neal St — Didriksons Neja Long style & Fjällräven in person)',
      '1 min around corner → Cotswold Outdoor / Snow+Rock (4 Mercer St — Rab Deep Cover, Patagonia Jackson Glacier, TNF Arctic + warm winter boots!)',
      '2 min south → ARKET Covent Garden (27–29 Long Acre) & TK Maxx (15–17 Long Acre, right across the street!)',
      '3 min south across Piazza → Ellis Brigham (10–12 Southampton St — Pyrenex French down, Patagonia, Rab & winter boots)',
    ],
    tip: 'All 5 stores sit within 4 minutes of each other — best place in London to compare true windproof/waterproof 700-fill down parkas.',
  },
  {
    id: 'step-4',
    time: '16:30–18:30 · Decision + Direct Tube Home',
    title: 'Coffee Compare → Buy Winner → Dinner → Elizabeth Line Home',
    badge: 'Final pick',
    stores: [
      'Sit for coffee in Covent Garden → compare your 2 photos of each contender (wearing w/ hood up + inside down-fill label) → walk 2–4 mins back to buy the winner!',
      'CELEBRATORY DINNER (3 min walk from Ellis Brigham): The Oystermen (32 Henrietta St · 🦪 — worth booking for Sat evening!)',
      'DIRECT HOME (no train changes!): Walk 7–8 mins NW up Neal St / Charing Cross Rd to Tottenham Court Road Station → Elizabeth Line eastbound (4 stops · 12 mins!) straight back to Stratford!',
    ],
    tip: 'Always do the Hug Test (wrap arms forward across chest) over a slim merino knit before paying.',
  },
];

const COAT_CHECKS = [
  {
    id: 'chk-down',
    group: 'Care Label',
    title: 'Filling = 80%–90% Duck or Goose Down (600–800 Fill Power)',
    detail:
      'Skip “100% Polyester” or “Down-alternative” filling. Nylon/polyester OUTER shell & lining is great — that’s what makes it windproof!',
  },
  {
    id: 'chk-squeeze',
    group: 'Care Label',
    title: 'Squeeze & Light-Colour Check',
    detail:
      'Pinch a baffle — it should spring back plump immediately. Under bright store lights, check ivory/cream shells so dark feathers don’t show as grey shadows.',
  },
  {
    id: 'chk-shell',
    group: 'Wind & Drizzle',
    title: 'Windproof Construction (Smooth Shell or Seamless Baffles)',
    detail:
      'Best wind protection hides down behind a smooth matte shell (DryVent/H2No/Gore-Tex/Pertex) or uses heat-bonded seamless baffles with zero needle holes.',
  },
  {
    id: 'chk-zip',
    group: 'Wind & Drizzle',
    title: 'Storm Flap over Zip + Two-Way Front Zipper',
    detail:
      'A snap placket or waterproof zip blocks gusts through zip teeth. Two-way zip is essential on a long coat for Tube stairs & sitting.',
  },
  {
    id: 'chk-cuffs',
    group: 'Wind & Drizzle',
    title: 'Hidden Ribbed / Fleece Inner Storm Cuffs',
    detail:
      'Snug inner wrist cuffs lock warm air inside sleeves so icy London wind never shoots up her arms.',
  },
  {
    id: 'chk-hood',
    group: 'Hood Shelter',
    title: 'Deep Down-Filled Hood + High Microfleece Chin Guard',
    detail:
      'Zip ALL the way up in the mirror: soft fleece should cover chin/neck (no cold metal zip), with side drawcords so the hood won’t blow off in wind.',
  },
  {
    id: 'chk-pockets',
    group: 'Everyday',
    title: 'Mid-Thigh/Below-Knee + Fleece Zipped Pockets + Wipe-Clean Matte Shell',
    detail:
      'Protects thighs from wind, keeps hands warm & phone/Oyster safe, and smooth matte nylon wipes clean much easier on cream coats than fuzzy cotton.',
  },
  {
    id: 'chk-hug',
    group: 'Fit',
    title: 'Passes the “Hug Test” Over a Slim Merino Knit',
    detail:
      'Try on over a normal slim merino/cashmere jumper (not a giant fleece). Wrap arms forward — shouldn’t pull across the shoulders or armpits.',
  },
];

const WIND_PHOTOS = [
  {
    score: '3 / 10',
    tone: 'bg-[#FEF3DF] text-[#9A5B10] border-[#F4D59A]',
    title: 'Thin Stitched-Through Narrow Baffles',
    example: 'Uniqlo Ultra Light Down',
    img: './coat-guide/lvl3_uld.jpg',
    clues:
      'Narrow horizontal stitch lines every ~6 cm (needle pinholes), exposed zip with no storm flap, open wrists. Cute as a mid-layer or calm 8°C, but breezy in Thames/Stratford gusts.',
  },
  {
    score: '6.5 / 10',
    tone: 'bg-[#E9F5F0] text-[#24664B] border-[#BBE0D1]',
    title: 'Dense Woven Matte Baffles',
    example: 'Rab Cubit Stretch Down Parka',
    img: './coat-guide/lvl65_cubit.jpg',
    clues:
      'Tighter matte Pertex® woven baffles (fewer needle holes) and a two-way zipper — solid mid-tier everyday warmth for 3–7°C, though still has an exposed zip.',
  },
  {
    score: '8 / 10',
    tone: 'bg-[#EEF1FA] text-[#364B8A] border-[#CBD6F2]',
    title: 'Heat-Bonded Seamless Baffles',
    example: 'Uniqlo Seamless Down Long Coat',
    img: './coat-guide/lvl8_seamless.jpg',
    clues:
      'Zero visible stitch lines across wide baffles so wind can’t whistle through pinholes, plus crisp matte stretch shell, deep puffy hood, and inner rib cuffs. Unbeatable value (~£179.90).',
  },
  {
    score: '8 / 10',
    tone: 'bg-[#F4EEFA] text-[#643A85] border-[#DEC8EE]',
    title: 'Pertex® Windproof Shell + Full Storm Seals',
    example: 'Rab Deep Cover Parka',
    img: './coat-guide/lvl8_deepcover.jpg',
    clues:
      'Zoom into wrists & neck: thick hidden stretch storm cuffs seal wrists, plush fleece lines the high collar, hydrophobic 700-fill down handles drizzle, and faux-fur trims the hood.',
  },
  {
    score: '9.5 / 10',
    tone: 'bg-[#FCEBF2] text-[#962650] border-[#F0C0D3]',
    title: 'Smooth Seam-Taped Waterproof/Windproof Shell',
    example: 'Rab Valiance · TNF Arctic · Patagonia Jackson Glacier',
    img: './coat-guide/lvl95_valiance.jpg',
    clues:
      'Plump quilted down lives BEHIND a 100% smooth, seam-taped waterproof/windproof outer shell with a matte waterproof zip & stiffened storm peak — feels like standing indoors in London wind.',
  },
];

const TOP_COATS = [
  {
    name: 'Uniqlo Seamless Down Long Coat',
    price: '~£179.90',
    wind: '8/10',
    specs: '90% Down / 10% Feather · Seamless bonded matte windproof shell',
    why: 'Zero stitch pinholes, high storm collar, inner rib cuffs, Natural/Off-White colour, unbeatable price.',
    stores: 'Westfield Stratford (First Floor / L1) & 170 Regent St',
    url: 'https://www.uniqlo.com/uk/en/products/E478579-000',
    tag: 'Best Value',
  },
  {
    name: 'ARKET Long / Waisted Re:Down® Coat',
    price: '£220–£260',
    wind: '7.5/10',
    specs: '100% Recycled Real Down (80/20–85/15) · Matte water-repellent shell',
    why: 'Nordic minimalist Cream / Off-White / Stone cut, two-way zip, hidden rib cuffs, FREE in-store returns.',
    stores: '224 Regent St & 27–29 Long Acre (Covent Garden) — not at Westfield',
    url: 'https://www.arket.com/en_gbp/women/jackets-coats.html',
    tag: 'Scandi Chic',
  },
  {
    name: 'COS Hooded Recycled Down Puffer',
    price: '£199–£250',
    wind: '7.5/10',
    specs: 'Recycled real down & feather · Matte water-repellent shell',
    why: 'Architectural Scandi silhouette in Ecru & Beige — Ground Floor at Westfield & right beside ARKET on Regent St.',
    stores: 'Westfield Stratford (Ground Floor / L0) & 222 Regent St',
    url: 'https://www.cos.com/en-gb/women/coats-and-jackets',
    tag: 'Minimalist',
  },
  {
    name: 'Rab Women’s Deep Cover Parka',
    price: '£260 (~£208 sale)',
    wind: '8/10',
    specs: '700-Fill Hydrophobic Recycled Down · Windproof Pertex® Quantum shell',
    why: 'Water-resistant Nikwax down stays warm in damp London drizzle; flattering tailored parka + plush collar.',
    stores: 'Cotswold Outdoor (4 Mercer St) & Ellis Brigham (10 Southampton St)',
    url: 'https://rab.equipment/uk/women-s-deep-cover-parka',
    tag: 'Best Technical Value',
  },
  {
    name: 'Lululemon Wunder Puff Long Jacket',
    price: '£348',
    wind: '8/10',
    specs: '600-Fill RDS Goose Down · Windproof SoftMatte™ shell',
    why: 'Ultra-soft Bone / Light Ivory finish; cinchable waist & hem looks amazing on petite Size S frames.',
    stores: '179–191 Regent St Flagship & Covent Garden',
    url: 'https://www.lululemon.co.uk/en-gb/p/wunder-puff-long-jacket-%2Aupdated-fit/prod11750055.html',
    tag: 'Petite Flattering',
  },
  {
    name: 'The North Face Women’s Arctic Parka',
    price: '£395 (~£296–£315 sale)',
    wind: '9.5/10',
    specs: '600-Fill Recycled Down · 100% Waterproof & Windproof DryVent™ shell',
    why: 'True London winter fortress for heavy rain + gusts; deep insulated hood; comes in Timeless Taupe.',
    stores: 'Westfield Stratford (Ground Floor · Centrale Arcade), Regent St & Cotswold Outdoor',
    url: 'https://www.thenorthface.co.uk/en-gb/p/womens-arctic-parka-NF0A84J24H0',
    tag: 'Waterproof Fortress',
  },
  {
    name: 'Patagonia Jackson Glacier Parka',
    price: '~£520',
    wind: '9.5/10',
    specs: '700-Fill Recycled Down · 100% Waterproof Seam-Taped H2No® shell',
    why: 'Clean minimalist matte look (zero sporty bulk) with total technical waterproof + windproof armour.',
    stores: 'Cotswold Outdoor & Ellis Brigham (Covent Garden)',
    url: 'https://eu.patagonia.com/gb/en/product/womens-jackson-glacier-parka/27917.html',
    tag: 'Stretch Dream',
  },
  {
    name: 'Pyrenex Women’s Long Down Parkas',
    price: '£350–£550',
    wind: '8.5/10',
    specs: '700+ Fill French Duck Down · Windproof water-repellent gabardine/taffeta',
    why: 'Heritage French down specialist known for flattering, ultra-lofty cream & champagne parkas.',
    stores: 'Ellis Brigham (10 Southampton St, Covent Garden)',
    url: 'https://pyrenex.com/en/collections/doudoune-longue-femme',
    tag: 'French Heritage',
  },
];

const RETURN_POLICIES = [
  {
    store: 'John Lewis',
    stratford: 'FREE at Westfield Stratford (3m walk!)',
    window: '30 days',
    good: true,
    note: 'Easiest zero-friction returns in London — great for try-at-home orders.',
  },
  {
    store: 'ARKET',
    stratford: 'FREE at 224 Regent St or Covent Garden (27–29 Long Acre)',
    window: '30 days',
    good: true,
    note: 'Postal return has a small fee — drop off free in-store on Regent St or Covent Garden!',
  },
  {
    store: 'M&S',
    stratford: 'FREE at Westfield Stratford (3m walk!)',
    window: '35 days',
    good: true,
    note: 'Free Click & Collect + free in-store returns on merino & home items.',
  },
  {
    store: 'Cotswold Outdoor',
    stratford: 'FREE in Covent Garden (4 Mercer St)',
    window: '30d full / 14d sale',
    good: true,
    note: 'Watch the 14-day window on discounted sale coats (like Rab Deep Cover).',
  },
  {
    store: 'Massimo Dutti',
    stratford: 'FREE on Regent St',
    window: '30 days',
    good: true,
    note: 'Always double-check inner filling tag for real down vs synthetic.',
  },
  {
    store: 'Zalando UK',
    stratford: 'Free postal drop-off',
    window: '30 days',
    good: true,
    note: 'Great for ordering 2 sizes of ARKET / TNF / Massimo Dutti / Didriksons.',
  },
  {
    store: 'UNIQLO UK',
    stratford: 'NO refunds in-store for online orders!',
    window: 'Holiday until 31 Jan',
    good: false,
    note: 'Online orders cost £2.95 postal return (exchange-only in store) — BUY IN-STORE at Westfield Stratford for free returns!',
  },
  {
    store: 'Lululemon UK',
    stratford: 'Online sale = 14d card refund; in-store sale = gift card only',
    window: '30d full / 14d sale',
    good: false,
    note: 'Ordering Black Friday markdowns ONLINE is safer than buying markdowns in-store.',
  },
  {
    store: 'COS UK',
    stratford: 'No in-store returns for online orders',
    window: '30 days',
    good: false,
    note: 'Postal return deducts ~£3 (still worthwhile if £40+ off, or just buy at Westfield).',
  },
];

export const WinterShoppingGuide: React.FC<Props> = ({ onOpenWinterMap, onSwitchToItems }) => {
  const [tab, setTab] = useState<GuideTab>('route');
  const [doneSteps, setDoneSteps] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(ROUTE_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [checkedItems, setCheckedItems] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(CHECK_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(ROUTE_STORAGE_KEY, JSON.stringify(doneSteps));
  }, [doneSteps]);

  useEffect(() => {
    localStorage.setItem(CHECK_STORAGE_KEY, JSON.stringify(checkedItems));
  }, [checkedItems]);

  const toggleRouteStep = (id: string) => {
    setDoneSteps((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleCheckItem = (id: string) => {
    setCheckedItems((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const tabs: Array<{ id: GuideTab; label: string; icon: React.ReactNode }> = [
    { id: 'route', label: 'Sat Route', icon: <Footprints className="w-3.5 h-3.5" /> },
    { id: 'checklist', label: '30s Coat Check', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'wind', label: 'Wind Photos (1–10)', icon: <Wind className="w-3.5 h-3.5" /> },
    { id: 'coats', label: 'Top 8 Coats', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'merino', label: 'Merino & Layers', icon: <Shirt className="w-3.5 h-3.5" /> },
    { id: 'returns', label: 'Returns', icon: <Undo2 className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-4">
      {/* Compact Hero Profile Strip */}
      <div className="rounded-3xl bg-gradient-to-br from-[#F9F3FC] via-[#FFF9FC] to-[#F3EAF9] border border-[#E0CCE9] p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#7A4D91]">
              <BookOpen className="w-3.5 h-3.5" /> Kitty’s Interactive Coat &amp; Layering Playbook
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#59326B]">
              London Winter Shopping Plan ♡
            </h2>
            <p className="text-xs sm:text-sm text-[#6C527A] max-w-2xl">
              Target: <strong>Long, light-coloured 80–90% real-down parka</strong> (windproof,
              drizzle-ready, deep cosy hood) + thin zero-bulk merino &amp; cashmere layers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onOpenWinterMap}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#9669A8] hover:bg-[#7E5290] text-white px-3.5 py-2 text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5" /> Open Stores on Map
            </button>
            <a
              href={DOC_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-white border border-[#DECBE7] px-3 py-2 text-xs font-bold text-[#6E4580] hover:bg-[#FAF5FC] transition"
            >
              Google Doc <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Kitty Quick Reference Pills */}
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span className="rounded-full bg-white border border-[#E3D1EC] text-[#5E3870] px-3 py-1">
            👗 Size: <strong>S</strong> (UK 8–10 · UK 8 slim fit)
          </span>
          <span className="rounded-full bg-white border border-[#E3D1EC] text-[#5E3870] px-3 py-1">
            👟 Shoes: <strong>6</strong> (check UK 6 vs US 6/UK 4!)
          </span>
          <span className="rounded-full bg-[#FDE8F0] border border-[#F3C8D8] text-[#9E2D56] px-3 py-1">
            ✈️ Arriving: <strong>Fri 4 Dec evening</strong> → Shopping <strong>Sat 5 Dec</strong>
          </span>
          <button
            onClick={onSwitchToItems}
            className="rounded-full bg-white/80 hover:bg-white border border-[#DECBE7] text-[#784E8C] px-3 py-1 transition cursor-pointer"
          >
            🛍️ Back to 27 Shortlist Cards →
          </button>
        </div>

        {/* Sub-tab Jump Bar */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#E8D8F0]">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition cursor-pointer ${
                  active
                    ? 'bg-[#7A4D91] text-white border-transparent shadow-xs'
                    : 'bg-white text-[#644275] border-[#DFCCE8] hover:bg-[#FAF4FC]'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: SATURDAY ROUTE */}
      {tab === 'route' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-xs font-bold text-[#6E4D7D]">
              Tap each stop as you finish it on Saturday ({doneSteps.length} / {ROUTE_STOPS.length} done)
            </p>
            {doneSteps.length > 0 && (
              <button
                onClick={() => setDoneSteps([])}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#8A5A9E] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset progress
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {ROUTE_STOPS.map((stop, idx) => {
              const done = doneSteps.includes(stop.id);
              return (
                <article
                  key={stop.id}
                  className={`rounded-3xl border p-5 transition ${
                    done
                      ? 'bg-[#F4FAF6] border-[#BFE0CB] opacity-85'
                      : 'bg-white border-[#E4D4EC] shadow-2xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[#F4ECFA] text-[#6B3E80] px-2.5 py-0.5 text-[11px] font-extrabold">
                          Stop {idx + 1} · {stop.badge}
                        </span>
                        <span className="text-[11px] font-bold text-[#8B6A99]">{stop.time}</span>
                      </div>
                      <h3
                        className={`font-display text-lg font-bold ${
                          done ? 'line-through text-[#3E6E52]' : 'text-[#59326B]'
                        }`}
                      >
                        {stop.title}
                      </h3>
                    </div>

                    <button
                      onClick={() => toggleRouteStep(stop.id)}
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                        done
                          ? 'bg-[#2F855A] text-white border-transparent'
                          : 'bg-[#FAF5FC] text-[#6B3E80] border-[#DECBE7] hover:bg-[#F2E6F8]'
                      }`}
                    >
                      {done ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Done
                        </>
                      ) : (
                        <>
                          <Circle className="w-3.5 h-3.5" /> Mark done
                        </>
                      )}
                    </button>
                  </div>

                  <ul className="mt-3 space-y-1.5 text-xs text-[#4C3659]">
                    {stop.stores.map((s) => (
                      <li key={s} className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#9669A8] shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>

                  <p className="mt-3 rounded-2xl bg-[#FAF6FC] border border-[#EBDCF3] px-3 py-2 text-xs text-[#644675]">
                    <strong>Tip:</strong> {stop.tip}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: 30-SECOND IN-STORE COAT CHECKLIST */}
      {tab === 'checklist' && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-white border border-[#E4D4EC] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#59326B]">
                  Fitting-Room 30-Second Coat Check ({checkedItems.length} / {COAT_CHECKS.length})
                </h3>
                <p className="text-xs text-[#725680]">
                  Tap each item while holding a coat in-store — hit Reset before trying the next coat!
                </p>
              </div>
              <button
                onClick={() => setCheckedItems([])}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF4FC] hover:bg-[#F1E4F7] border border-[#DFCCE8] px-3.5 py-1.5 text-xs font-bold text-[#6B3E80] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset for next coat
              </button>
            </div>

            {/* Progress bar */}
            <div className="h-2.5 w-full rounded-full bg-[#F3E9F7] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#9669A8] to-[#C95D7E] transition-all duration-300"
                style={{ width: `${(checkedItems.length / COAT_CHECKS.length) * 100}%` }}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
              {COAT_CHECKS.map((chk) => {
                const checked = checkedItems.includes(chk.id);
                return (
                  <button
                    key={chk.id}
                    type="button"
                    onClick={() => toggleCheckItem(chk.id)}
                    className={`text-left rounded-2xl border p-3.5 transition cursor-pointer flex items-start gap-3 ${
                      checked
                        ? 'bg-[#EEF8F2] border-[#B4DFC5]'
                        : 'bg-[#FFFDFE] border-[#EAE0F0] hover:border-[#CFAFD9]'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {checked ? (
                        <CheckCircle2 className="w-5 h-5 text-[#2E8555]" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#B598C4]" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[#F5EDF9] text-[#6D3F82] px-2 py-0.5 text-[10px] font-extrabold uppercase">
                          {chk.group}
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            checked ? 'text-[#255C3E] line-through' : 'text-[#4D2D5E]'
                          }`}
                        >
                          {chk.title}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-[#6C5478]">{chk.detail}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inside Care Label Decoder */}
          <div className="rounded-3xl bg-[#FFFDF8] border border-[#EFE0C2] p-4 sm:p-5 space-y-2.5">
            <h4 className="font-display text-base font-bold text-[#7D4F16]">
              Quick Care-Label Decoder (Don’t Fear Polyester Shells!)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-2xl bg-white border border-[#EFE3CB] p-3">
                <p className="font-extrabold text-[#2B6E4A] mb-1">✅ Outer Shell</p>
                <p className="text-[#5C4A33]">
                  <strong>100% Nylon (Polyamide)</strong>, <strong>Polyester</strong>, or{' '}
                  <strong>Elastomultiester matte stretch</strong> with DWR — this is what blocks wind
                  &amp; London drizzle!
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-[#EFE3CB] p-3">
                <p className="font-extrabold text-[#2B6E4A] mb-1">✅ Body Filling</p>
                <p className="text-[#5C4A33]">
                  <strong>80%–90% Duck or Goose Down</strong>, 10%–20% Feather (600–800 Fill Power).
                  Small polyester trim in hood rim/placket is totally fine!
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFF5F5] border border-[#F2CCCC] p-3">
                <p className="font-extrabold text-[#A32E45] mb-1">❌ Skip If Filling Says</p>
                <p className="text-[#6E3B46]">
                  “100% Polyester”, “Recycled Polyester”, or “Down-alternative” on the{' '}
                  <strong>Body Filling</strong> line — much heavier &amp; colder for the weight.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: VISUAL WIND PROTECTION 1-10 PHOTO GUIDE */}
      {tab === 'wind' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-[#E4D4EC] px-4 py-3 text-xs text-[#593A69] flex flex-wrap items-center gap-2">
            <span className="font-extrabold text-[#7A4D91]">5-Second Photo Clues:</span>
            <span>
              <strong>Smooth unquilted outer parka</strong> &gt;{' '}
              <strong>heat-bonded seamless baffles</strong> &gt; <strong>wide matte baffles</strong>{' '}
              &gt; thin stitched stripes. Green flags:{' '}
              <code className="bg-[#F6F0FA] px-1.5 py-0.5 rounded">Windproof</code>{' '}
              <code className="bg-[#F6F0FA] px-1.5 py-0.5 rounded">DryVent / H2No / Pertex</code>{' '}
              <code className="bg-[#F6F0FA] px-1.5 py-0.5 rounded">Seamless</code>{' '}
              <code className="bg-[#F6F0FA] px-1.5 py-0.5 rounded">90/10 Down</code>.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {WIND_PHOTOS.map((w) => (
              <article
                key={w.example}
                className="rounded-3xl bg-white border border-[#E4D4EC] overflow-hidden shadow-2xs flex flex-col"
              >
                <div className="relative bg-[#FAF7FB] h-64 flex items-center justify-center p-3 border-b border-[#EFE3F4]">
                  <img
                    src={w.img}
                    alt={`${w.example} — Wind ${w.score}`}
                    className="max-h-full max-w-full object-contain rounded-xl"
                    loading="lazy"
                  />
                  <span
                    className={`absolute top-3 left-3 rounded-full border px-3 py-1 text-xs font-extrabold shadow-xs ${w.tone}`}
                  >
                    💨 Wind {w.score}
                  </span>
                </div>
                <div className="p-4 space-y-1.5 flex-1">
                  <h3 className="font-display text-base font-bold text-[#59326B]">{w.title}</h3>
                  <p className="text-xs font-bold text-[#8E5AA6]">{w.example}</p>
                  <p className="text-xs text-[#5D4769] leading-relaxed">{w.clues}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: TOP 8 REAL-DOWN COATS */}
      {tab === 'coats' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TOP_COATS.map((c) => (
            <article
              key={c.name}
              className="rounded-3xl bg-white border border-[#E4D4EC] p-5 shadow-2xs flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#F5ECFA] text-[#6B3E80] px-2.5 py-0.5 text-[11px] font-extrabold">
                      {c.tag}
                    </span>
                    <span className="rounded-full bg-[#E8F5FA] text-[#1F617D] px-2.5 py-0.5 text-[11px] font-bold">
                      💨 Wind {c.wind}
                    </span>
                  </div>
                  <span className="rounded-full bg-[#FFF3E8] text-[#9A521E] px-2.5 py-0.5 text-xs font-extrabold">
                    {c.price}
                  </span>
                </div>

                <h3 className="font-display text-lg font-bold text-[#59326B]">{c.name}</h3>
                <p className="text-xs font-semibold text-[#4C3659] bg-[#FAF6FC] border border-[#EBDCF3] rounded-xl px-3 py-2">
                  {c.specs}
                </p>
                <p className="text-xs text-[#644B73] leading-relaxed">{c.why}</p>
              </div>

              <div className="pt-3 border-t border-[#F0E4F7] flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A5B8A]">
                  <MapPin className="w-3.5 h-3.5 shrink-0" /> {c.stores}
                </span>
                <a
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-[#F6F0FA] hover:bg-[#EADBF4] text-[#6B3E80] px-3.5 py-1.5 text-xs font-bold transition"
                >
                  View UK page <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* TAB 5: MERINO & LAYERING PLAN */}
      {tab === 'merino' && (
        <div className="space-y-4">
          {/* Two Recommended Starter Baskets */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-3xl bg-white border-2 border-[#D7BBE6] p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#7A4D91] text-white px-3 py-1 text-xs font-extrabold">
                  Option A · Merino-First (Size S / UK 8)
                </span>
                <span className="font-display text-xl font-bold text-[#59326B]">£100.77</span>
              </div>
              <ul className="space-y-2 text-xs text-[#4D3759]">
                <li>
                  •{' '}
                  <a
                    href="https://www.marksandspencer.com/pure-merino-crew-neck-jumper/p/clp61224914"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#7A3566] underline"
                  >
                    M&amp;S Pure Merino Crew Neck Jumper (Ivory, Size S)
                  </a>{' '}
                  — <strong>£28.80</strong> · Free Westfield Stratford C&amp;C + free returns
                </li>
                <li>
                  •{' '}
                  <a
                    href="https://www.mountainwarehouse.com/p/053230/mw/merino-womens-base-layer-top/black/"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#7A3566] underline"
                  >
                    MW Merino Top (Black, UK 8)
                  </a>{' '}
                  +{' '}
                  <a
                    href="https://www.mountainwarehouse.com/p/053236/mw/merino-ii-womens-base-layer-pants/black/"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#7A3566] underline"
                  >
                    Merino II Leggings (Light Grey/Khaki UK 8; or Light Blue UK 8 £4.50 less)
                  </a>{' '}
                  +{' '}
                  <a
                    href="https://www.mountainwarehouse.com/p/059352/mw/ems-explorer-womens-merino-thermal-mid-calf-socks/black/"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#7A3566] underline"
                  >
                    EMS Merino Socks
                  </a>{' '}
                  — <strong>£71.97</strong> w/ <code className="bg-[#F6F0FA] px-1 rounded">BFEXTRA10</code>{' '}
                  (70% merino / 30% poly; +£5.95 Express 2d if needed pre-arrival)
                </li>
                <li>
                  • <em>Sock size note for Shoe 6:</em> pick <strong>UK 6–9</strong> (Pale Pink/Grey)
                  if UK 6 (EU 39), or <strong>UK 3–6</strong> if US 6 (UK 4).
                </li>
              </ul>
            </div>

            <div className="rounded-3xl bg-white border border-[#E4D4EC] p-5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#E9F5F0] text-[#22664A] px-3 py-1 text-xs font-extrabold">
                  Option B · Same-Day Westfield Zero-Itch
                </span>
                <span className="font-display text-xl font-bold text-[#2B5944]">£96.50</span>
              </div>
              <ul className="space-y-2 text-xs text-[#4D3759]">
                <li>
                  •{' '}
                  <a
                    href="https://www.marksandspencer.com/pure-merino-crew-neck-jumper/p/clp61224914"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#7A3566] underline"
                  >
                    M&amp;S Pure Merino Crew Neck Jumper (Ivory, Size S)
                  </a>{' '}
                  — <strong>£28.80</strong> (100% merino everyday knit)
                </li>
                <li>
                  •{' '}
                  <a
                    href="https://www.uniqlo.com/uk/en/products/E469765-000/00"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#7A3566] underline"
                  >
                    UNIQLO HEATTECH Cashmere Blend Top (£19.90 until 6 Dec)
                  </a>{' '}
                  +{' '}
                  <a
                    href="https://www.uniqlo.com/uk/en/products/E487201-000/00"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#7A3566] underline"
                  >
                    Matching Leggings (£22.90)
                  </a>{' '}
                  — <strong>£42.80</strong> (non-merino zero-itch; Size S in stock at Westfield!)
                </li>
                <li>
                  •{' '}
                  <a
                    href="https://www.uniqlo.com/uk/en/products/E486755-000/00"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#7A3566] underline"
                  >
                    UNIQLO 100% Cashmere Beanie (Off White / Beige)
                  </a>{' '}
                  — <strong>£24.90</strong> (on sale until 6 Dec; way softer than MW men’s wool beanie!)
                </li>
              </ul>
            </div>
          </div>

          {/* 4-Layer London Warmth Formula */}
          <div className="rounded-3xl bg-white border border-[#E4D4EC] p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#59326B]">
              Smart London Layering (Warm Outdoors, Zero Overheating on 23°C Tube!)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="rounded-2xl bg-[#FAF6FC] border border-[#EBDCF3] p-3 space-y-1">
                <p className="font-extrabold text-[#6B3E80]">1. Ultra-Thin Base</p>
                <p className="text-[#5B4569]">
                  Superfine merino (17.5–18.5µ) or UNIQLO HEATTECH Cashmere Blend. Zero bulk under
                  sleeves; regulates heat on trains.
                </p>
              </div>
              <div className="rounded-2xl bg-[#FAF6FC] border border-[#EBDCF3] p-3 space-y-1">
                <p className="font-extrabold text-[#6B3E80]">2. Chic Mid-Layer</p>
                <p className="text-[#5B4569]">
                  Thin 100% merino crew (M&amp;S £28.80) or cardigan (UNIQLO £34.90) or 100% cashmere
                  crew — looks elevated at restaurants.
                </p>
              </div>
              <div className="rounded-2xl bg-[#FAF6FC] border border-[#EBDCF3] p-3 space-y-1">
                <p className="font-extrabold text-[#6B3E80]">3. Warm Legs</p>
                <p className="text-[#5B4569]">
                  <strong>Fleece-lined sheer-look tights</strong> (look sheer, secretly plush fleece!)
                  or merino/HEATTECH leggings under trousers &amp; midi dresses.
                </p>
              </div>
              <div className="rounded-2xl bg-[#FAF6FC] border border-[#EBDCF3] p-3 space-y-1">
                <p className="font-extrabold text-[#6B3E80]">4. Extremities (70% of chill!)</p>
                <p className="text-[#5B4569]">
                  Merino socks + 100% cashmere beanie + soft scarf + cashmere-lined leather gloves.
                  Biggest comfort boost for someone from Malaysia!
                </p>
              </div>
            </div>
          </div>

          {/* Live Stock Traps Caught */}
          <div className="rounded-2xl bg-[#FFF8F2] border border-[#F3D8BE] p-4 text-xs text-[#7D4B1E] space-y-1">
            <p className="font-extrabold inline-flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" /> Stock Traps to Avoid (Verified Live):
            </p>
            <p>
              • <strong>DILLING Pine Green leggings (£31.99)</strong> = UK 6 only;{' '}
              <strong>M&amp;S Roll Neck</strong> = OOS in light colours UK 6–12;{' '}
              <strong>UNIQLO £24.90 66 Blue Cardigan</strong> = OOS in XS–XL;{' '}
              <strong>MW Black Merino II Leggings</strong> = OOS in UK 6–12 (pick Light Grey, Dark
              Khaki, or £26.99 Light Blue in UK 8!).
            </p>
          </div>
        </div>
      )}

      {/* TAB 6: UK RETURN POLICY CHEAT SHEET */}
      {tab === 'returns' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {RETURN_POLICIES.map((rp) => (
            <div
              key={rp.store}
              className={`rounded-2xl border p-4 space-y-1.5 text-xs ${
                rp.good ? 'bg-white border-[#D6E8DC]' : 'bg-[#FFF7F8] border-[#F0CCD4]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-bold text-[#4D2D3D]">{rp.store}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    rp.good ? 'bg-[#E6F5EC] text-[#246644]' : 'bg-[#FDE4EA] text-[#A32B47]'
                  }`}
                >
                  {rp.window}
                </span>
              </div>
              <p className={`font-bold ${rp.good ? 'text-[#286B49]' : 'text-[#A32B47]'}`}>
                {rp.good ? '✓ ' : '⚠ '}
                {rp.stratford}
              </p>
              <p className="text-[#664C57] leading-relaxed">{rp.note}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
