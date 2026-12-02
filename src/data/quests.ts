export interface SideQuest {
  id: string;
  name: string;
  kind: 'food' | 'coffee' | 'sweet' | 'shop' | 'fun';
  badge: string;
  walkNote: string;
  priceHint?: string;
  tip: string;
  lat: number;
  lng: number;
  mapsQuery: string;
}

export interface QuestStop {
  id: string;
  title: string;
  subtitle: string;
  area: string;
  mode: 'walking' | 'transit';
  transitBadge: string;
  /** Exact step-by-step navigation: line, direction, stops, EXACT exit, floor level */
  navInstruction: string;
  /** What to do/look for once you arrive */
  missionTip: string;
  estTime: string;
  lat: number;
  lng: number;
  mapsQuery: string;
  optional?: boolean;
  sideQuests?: SideQuest[];
}

export interface DayQuest {
  id: 'friday-westend' | 'friday' | 'saturday' | 'sunday';
  shortLabel: string;
  emoji: string;
  title: string;
  subtitle: string;
  accent: string;
  softBg: string;
  border: string;
  stops: QuestStop[];
}

export const DAY_QUESTS: DayQuest[] = [
  {
    id: 'saturday',
    shortLabel: 'Sat · Coats',
    emoji: '🧥',
    title: 'Saturday Coat & Clothes Quest',
    subtitle: 'Westfield Stratford → Bond St (Davies St Exit) → Regent St → Covent Garden → Direct Elizabeth Line Home',
    accent: '#7A4D91',
    softBg: '#F7F1FA',
    border: '#DFCCE8',
    stops: [
      {
        id: 'sat-1',
        title: 'Westfield Stratford — Ground Floor (L0)',
        subtitle: 'TK Maxx · The North Face · COS · John Lewis',
        area: 'Westfield Stratford (Level 0)',
        mode: 'walking',
        transitBadge: '🚶 3 min walk from home',
        navInstruction:
          'Walk 3 mins into Westfield Stratford Ground Floor (The Street). Start at TK Maxx (The Street) → walk inside to The North Face (Centrale Arcade) → COS (Ground Floor) → John Lewis (Ground Floor entrance).',
        missionTip:
          'Calibrate length, ivory/cream tone & warmth in ~35 mins! TK Maxx is one-of-a-kind — if you find a dream real-down coat, buy it & keep the receipt (28-day returns).',
        estTime: '~35 mins',
        lat: 51.5434,
        lng: -0.0074,
        mapsQuery: 'TK Maxx Westfield Stratford City London',
        sideQuests: [
          {
            id: 'sq-wf-lg',
            name: 'Christmas Supermarket, Kenji & MINISO',
            kind: 'shop',
            badge: '🎄 Lower Ground (-1)',
            walkNote: '1 min down escalator',
            priceHint: '£5–£30',
            tip: 'All 4 cute stores (Christmas Supermarket, Kenji, MINISO, Flying Tiger) sit right together on Lower Ground!',
            lat: 51.5431,
            lng: -0.0074,
            mapsQuery: 'Westfield Stratford City London E20 1EJ',
          },
          {
            id: 'sq-wf-hmhome',
            name: 'H&M Home',
            kind: 'shop',
            badge: '🏡 Ground Floor (L0)',
            walkNote: 'Right on Ground Floor',
            priceHint: '£10–£35',
            tip: 'Quick look at cushions, throws, vases & wine glasses while on Level 0.',
            lat: 51.5433,
            lng: -0.0069,
            mapsQuery: 'H&M Westfield Stratford City London',
          },
        ],
      },
      {
        id: 'sat-2',
        title: 'Westfield Stratford — First Floor (L1)',
        subtitle: 'UNIQLO · M&S (Merino C&C) · Zara · Mango',
        area: 'Westfield Stratford (Level 1)',
        mode: 'walking',
        transitBadge: '🪜 Escalator up to Level 1',
        navInstruction:
          'Take any central escalator up to First Floor (Level 1): UNIQLO first → M&S anchor store → quick sweep of Zara & Mango.',
        missionTip:
          'At UNIQLO: try Seamless Down Long Coat (~£179.90, Wind 8/10) + grab £24.90 100% Cashmere Beanie (Off White/Beige) & HEATTECH Cashmere Blend (Size S) in-store so returns are free until 31 Jan! At M&S: pick up Ivory Pure Merino Jumper (Size S) Click & Collect.',
        estTime: '~30 mins',
        lat: 51.5439,
        lng: -0.0072,
        mapsQuery: 'UNIQLO Westfield Stratford City London',
      },
      {
        id: 'sat-3',
        title: 'Elizabeth Line → Bond Street (Davies St Exit!)',
        subtitle: '5 stops direct (~14 mins) — NO train changes',
        area: 'Stratford → Bond Street',
        mode: 'transit',
        transitBadge: '🚆 Elizabeth Line Westbound · 14m',
        navInstruction:
          'Walk 3 mins from Westfield into Stratford Station → follow purple Elizabeth Line signs (Westbound towards Heathrow / Reading / Paddington). Sit near the FRONT/MIDDLE. Exit at Bond Street (5 stops) and follow signs for DAVIES STREET / MARYLEBONE LANE (Western Exit) — NOT Hanover Square!',
        missionTip:
          'Davies Street exit pops you right beside Selfridges & 4 mins from TK Maxx Gold Label Flagship!',
        estTime: '~20 mins door-to-door',
        lat: 51.5142,
        lng: -0.1494,
        mapsQuery: 'Bond Street Station Davies Street Exit London',
      },
      {
        id: 'sat-4',
        title: 'TK Maxx Gold Label Flagship (Optional Bargain Hunt)',
        subtitle: '508–520 Oxford Street · 3-floor designer coats',
        area: 'Oxford Street West',
        mode: 'walking',
        transitBadge: '🚶 4 min walk LEFT from Davies St exit',
        navInstruction:
          'Step out of Davies Street exit onto Oxford Street and turn LEFT (west) for 4 mins towards Marble Arch to 508–520 Oxford St.',
        missionTip:
          'Biggest TK Maxx in Central London with a Gold Label designer coat section — quick 15-min scan for lucky Mackage / Max Mara / French down bargains. Skip if short on time!',
        estTime: '~15–20 mins',
        lat: 51.5136,
        lng: -0.1569,
        mapsQuery: 'TK Maxx 508 Oxford Street London',
        optional: true,
      },
      {
        id: 'sat-5',
        title: 'Selfridges (2F Shoes & 3F Coats) → John Lewis',
        subtitle: '400 Oxford St → 300 Oxford St (5 min straight east)',
        area: 'Oxford Street',
        mode: 'walking',
        transitBadge: '🚶 2m from Davies St exit → 5m east',
        navInstruction:
          'Walk EAST along Oxford Street: Selfridges (400 Oxford St — 2F Shoe Galleries for chic boots + 3F Women’s Outerwear for coats!) → walk 5 mins straight east to John Lewis Flagship (300 Oxford St: coats + Vagabond / Whistles / Mint Velvet boots!).',
        missionTip:
          'Selfridges 2F is the world’s largest shoe gallery — amazing to test sleek ankle vs knee-high leather boot silhouettes (try boots wearing warm socks!). John Lewis stocks super-comfy Swedish Vagabond leather boots (Cosmo 2.0 / Blanca / Marja).',
        estTime: '~45 mins',
        lat: 51.5144,
        lng: -0.1528,
        mapsQuery: 'Selfridges 400 Oxford Street London',
        sideQuests: [
          {
            id: 'sq-bobbies',
            name: 'Bobbies Paris (Chic Handmade Leather Boots)',
            kind: 'shop',
            badge: '🥾 6 min north · Marylebone',
            walkNote: '102 Marylebone High St (behind Selfridges)',
            priceHint: '£180–£280',
            tip: 'Parisian chic leather ankle & knee-high boots with super-flattering low heels — worth a quick detour if she loves French style!',
            lat: 51.5204,
            lng: -0.1520,
            mapsQuery: 'Bobbies 102 Marylebone High Street London',
          },
        ],
      },
      {
        id: 'sat-6',
        title: 'Regent St: Coats + Chic Leather Boots Strip',
        subtitle: '& Other Stories → ARKET → COS → Kurt Geiger → Lululemon → Massimo Dutti → Russell & Bromley',
        area: 'Regent Street',
        mode: 'walking',
        transitBadge: '🚶 4m east to Oxford Circus → turn RIGHT',
        navInstruction:
          'From John Lewis (300 Oxford St), walk 4 mins east to Oxford Circus, then turn RIGHT (south) down Regent Street in exact order: & Other Stories (256 · coats & sleek boots!) → ARKET (224) → COS (222) → Kurt Geiger Flagship (198 · dressy boots!) → Lululemon (179–191) → Massimo Dutti (156 · chic Spanish leather boots & cream coats!) → Russell & Bromley (126–128 · classic luxury leather boots!).',
        missionTip:
          'CHIC BOOT TIP: & Other Stories & Massimo Dutti are #1 for sleek, stylish leather boots that look amazing with a long cream coat! Pick rubber/subtle-lug soles (never slippery smooth leather soles) & grab £6 waterproof spray.',
        estTime: '~60 mins',
        lat: 51.5137,
        lng: -0.1411,
        mapsQuery: 'ARKET 224 Regent Street London',
        sideQuests: [
          {
            id: 'sq-arang',
            name: 'Arang (Sizzling Korean BBQ & Stews)',
            kind: 'food',
            badge: '🇰🇷 2 min off Regent St',
            walkNote: '2 min walk behind Lululemon',
            priceHint: '~£65 for two',
            tip: '9 Golden Square, Soho — literally 2 mins east of Lululemon! Hot kimchi jjigae & Korean BBQ warms you straight up.',
            lat: 51.5117,
            lng: -0.1373,
            mapsQuery: 'Arang 9 Golden Square Soho London',
          },
          {
            id: 'sq-yauatcha',
            name: 'Yauatcha Soho (Treat Dim Sum & Pastries)',
            kind: 'food',
            badge: '🇭🇰🥟 3 min behind ARKET',
            walkNote: '3 min walk east onto Broadwick St',
            priceHint: '~£95 for two',
            tip: '15–17 Broadwick St — Michelin-level dim sum & gorgeous macarons if you want a special mid-shop treat.',
            lat: 51.5136,
            lng: -0.1355,
            mapsQuery: 'Yauatcha Soho 15 Broadwick Street London',
          },
          {
            id: 'sq-singapulah',
            name: 'Singapulah (Malaysian / Singaporean)',
            kind: 'food',
            badge: '🇲🇾 5 min OTW to Covent Garden',
            walkNote: 'Right on your walk east to Covent Garden',
            priceHint: '~£65 for two',
            tip: '53 Shaftesbury Ave — zero detour on the walk from Regent St to Covent Garden!',
            lat: 51.5122,
            lng: -0.1319,
            mapsQuery: 'Singapulah 53 Shaftesbury Avenue London',
          },
          {
            id: 'sq-cr',
            name: 'C&R Cafe Restaurant (Fast Iconic Malaysian)',
            kind: 'food',
            badge: '🇲🇾 6 min OTW · Walk-in',
            walkNote: 'Rupert Court, Chinatown (on the way!)',
            priceHint: '~£45 for two',
            tip: 'Fast, super comforting laksa, char kway teow & Hainanese chicken rice — zero booking needed.',
            lat: 51.5119,
            lng: -0.1322,
            mapsQuery: 'C&R Cafe Restaurant 4 Rupert Court London',
          },
          {
            id: 'sq-joyking',
            name: 'Joy King Lau (Classic Chinatown Dim Sum)',
            kind: 'food',
            badge: '🇭🇰🥟 6 min OTW · Chinatown',
            walkNote: '3 Leicester St, Chinatown',
            priceHint: '~£55 for two',
            tip: 'Authentic Cantonese dim sum lunch right between Soho and Covent Garden!',
            lat: 51.5114,
            lng: -0.1304,
            mapsQuery: 'Joy King Lau 3 Leicester Street London',
          },
          {
            id: 'sq-myka',
            name: 'Myka (Greek Frozen Yoghurt)',
            kind: 'sweet',
            badge: '🇬🇷🍦 Sweet Refuel',
            walkNote: 'Quick Soho detour',
            priceHint: '~£12 for two',
            tip: 'From your saved list — creamy Greek frozen yoghurt with pistachio/honey toppings!',
            lat: 51.5128,
            lng: -0.1342,
            mapsQuery: 'Myka Greek Frozen Yogurt Soho London',
          },
        ],
      },
      {
        id: 'sat-7',
        title: 'Nordic Outdoor → Cotswold Outdoor (Covent Garden)',
        subtitle: '48 Neal St → 1 min around corner → 4 Mercer St',
        area: 'Covent Garden · Seven Dials',
        mode: 'walking',
        transitBadge: '🚶 8m east from Regent St (or 5m from Chinatown)',
        navInstruction:
          'Walk east across Shaftesbury Ave / Charing Cross Rd into Seven Dials → Nordic Outdoor (48–49 Neal St) first, then turn right around the corner (1 min!) to Cotswold Outdoor / Snow+Rock (4 Mercer St).',
        missionTip:
          'Try Didriksons (Neja Long style!) & Fjällräven at Nordic Outdoor, then try Rab Deep Cover Parka (Wind 8/10, 700-fill hydrophobic down!), Patagonia Jackson Glacier (Wind 9.5/10), TNF Arctic & warm winter boots at Cotswold Outdoor!',
        estTime: '~45 mins',
        lat: 51.5142,
        lng: -0.1254,
        mapsQuery: 'Nordic Outdoor 48 Neal Street London',
      },
      {
        id: 'sat-8',
        title: 'Long Acre (ARKET, TK Maxx & Russell & Bromley) → Ellis Brigham',
        subtitle: '27 Long Acre · 15 Long Acre · 107 Long Acre (Boots!) → 10 Southampton St',
        area: 'Covent Garden Piazza',
        mode: 'walking',
        transitBadge: '🚶 2 min south → 3 min across Piazza',
        navInstruction:
          'Walk 2 mins south down Neal St to Long Acre: ARKET (27–29 Long Acre), TK Maxx (15–17 Long Acre) & Russell & Bromley Boot Flagship (107 Long Acre, opposite Covent Garden Tube!) → walk 3 mins south across Covent Garden Piazza to Ellis Brigham (10–12 Southampton St).',
        missionTip:
          'Ellis Brigham stocks French down specialist Pyrenex plus Patagonia & Rab; Russell & Bromley (107 Long Acre) has gorgeous sleek everyday leather boots. Now sit down for coffee & compare all your photos before buying the winners!',
        estTime: '~40 mins',
        lat: 51.5112,
        lng: -0.1222,
        mapsQuery: 'Ellis Brigham 10 Southampton Street Covent Garden London',
        sideQuests: [
          {
            id: 'sq-oystermen',
            name: 'The Oystermen (Celebratory Coat Dinner!)',
            kind: 'food',
            badge: '🦪 3 min walk · Reserve!',
            walkNote: '32 Henrietta St (right behind Ellis Brigham)',
            priceHint: '~£100 for two',
            tip: 'From your saved list — warm, intimate Covent Garden oyster & seafood celebration once Kitty has her brand-new dream coat!',
            lat: 51.5118,
            lng: -0.1235,
            mapsQuery: 'The Oystermen 32 Henrietta Street London',
          },
          {
            id: 'sq-monmouth',
            name: 'Monmouth Coffee (Compare Coat Photos!)',
            kind: 'coffee',
            badge: '☕ 3 min walk · Seven Dials',
            walkNote: '27 Monmouth St, Seven Dials',
            priceHint: '~£10 for two',
            tip: 'Iconic London coffee spot right beside Cotswold Outdoor — sit down, compare your top 2–3 coat photos & walk straight back to buy!',
            lat: 51.5143,
            lng: -0.1269,
            mapsQuery: 'Monmouth Coffee Company 27 Monmouth Street London',
          },
        ],
      },
      {
        id: 'sat-9',
        title: 'Direct Elizabeth Line Home → Stratford',
        subtitle: 'Tottenham Court Rd → Stratford (4 stops, 12 mins!)',
        area: 'Covent Garden → Stratford',
        mode: 'transit',
        transitBadge: '🚆 Walk 7m NW → Elizabeth Line Eastbound · 12m',
        navInstruction:
          'Walk 7–8 mins north-west up Neal St / St Giles High St to Tottenham Court Road Station (Dean St / Charing Cross Rd entrance) → take purple Elizabeth Line EASTBOUND (towards Shenfield / Abbey Wood) → 4 stops (12 mins!) straight to Stratford!',
        missionTip:
          'Zero train changes, spacious air-conditioned carriages for shopping bags — and home in ~20 mins total!',
        estTime: '~20 mins door-to-door',
        lat: 51.5165,
        lng: -0.1310,
        mapsQuery: 'Tottenham Court Road Elizabeth Line Station London',
      },
    ],
  },

  {
    id: 'sunday',
    shortLabel: 'Sun · Greenwich',
    emoji: '🏡',
    title: 'Sunday Golf → Haidilao (The O2) → Greenwich Home Quest',
    subtitle: 'O2 Driving Range FIRST (hands-free!) → Haidilao Hot Pot + Søstrene Grene at The O2 → Homesense, Dunelm, B&Q & IKEA → Uber Home',
    accent: '#4F8467',
    softBg: '#EFF7F2',
    border: '#C6DFCF',
    stops: [
      {
        id: 'sun-1',
        title: 'Jubilee Line → North Greenwich (O2 Driving Range)',
        subtitle: 'Stratford → North Greenwich (4 stops, 10m) + 6m walk',
        area: 'Greenwich Peninsula',
        mode: 'transit',
        transitBadge: '🚇 Jubilee Line Southbound · 16m',
        navInstruction:
          'Take Jubilee Line from Stratford (4 stops, 10 mins) to North Greenwich. Exit following signs for Greenwich Peninsula Golf Range (6 min walk south-east along the river).',
        missionTip:
          'Do the O2 Driving Range FIRST while you’re completely hands-free (never haul a Monstera plant & 4 pillows to golf!). Heated bays & skyline views over Canary Wharf.',
        estTime: '~60–75 mins',
        lat: 51.5008,
        lng: 0.0063,
        mapsQuery: 'Greenwich Peninsula Golf Range London SE10 0PE',
      },
      {
        id: 'sun-2',
        title: 'Haidilao Hot Pot (The O2) + Søstrene Grene & Rituals',
        subtitle: 'Icon Outlet at The O2 (open 11:30–22:00 Sun · book ahead!)',
        area: 'Outlet Shopping at The O2',
        mode: 'walking',
        transitBadge: '🚶 5 min walk back into The O2',
        navInstruction:
          'Walk 5 mins from the Driving Range straight into Outlet Shopping at The O2 (Peninsula Square): Haidilao Hot Pot is right inside the Outlet! Right after lunch, pop into the brand-new Søstrene Grene, Rituals, ProCook & Le Creuset in the exact same indoor hall.',
        missionTip:
          'Book Haidilao online at haidilaoattheo2.com for Sunday lunch (~12:30–13:30) so you skip weekend queues! Steaming hotpot after winter golf + Danish hygge mugs/candles at Søstrene Grene = elite Sunday combo.',
        estTime: '~90–110 mins',
        lat: 51.5031,
        lng: 0.0033,
        mapsQuery: 'Haidilao Hot Pot The O2 Peninsula Square London',
        sideQuests: [
          {
            id: 'sq-sostrene',
            name: 'Søstrene Grene & Rituals (Outlet at The O2)',
            kind: 'shop',
            badge: '🕯️ Same Building · 1m walk',
            walkNote: 'Right next to Haidilao inside Icon Outlet at The O2',
            priceHint: '£15–£40',
            tip: 'Brand-new Søstrene Grene branch + Rituals spa scents + ProCook + Le Creuset all indoors under The O2 roof!',
            lat: 51.5029,
            lng: 0.0032,
            mapsQuery: 'Outlet Shopping at The O2 London SE10 0DX',
          },
          {
            id: 'sq-canteen',
            name: 'Canteen Food Hall (Faster Casual Alternative)',
            kind: 'food',
            badge: '🍜 2m walk · Walk-in',
            walkNote: 'Design District, Soames Walk (1m from North Greenwich)',
            priceHint: '~£38 for two',
            tip: 'Backup if Haidilao has a long wait or you want a quicker, lighter street-food lunch!',
            lat: 51.5002,
            lng: 0.0068,
            mapsQuery: 'Canteen Food Hall Design District North Greenwich London',
          },
          {
            id: 'sq-oystercatcher',
            name: 'The Oystercatcher (Riverside Oysters & Seafood)',
            kind: 'food',
            badge: '🦪 8m Riverside Walk',
            walkNote: 'Scenic Thames path south from O2',
            priceHint: '~£85 for two',
            tip: 'Modern Thames-side pub/restaurant with floor-to-ceiling river views if you fancy oysters instead!',
            lat: 51.4945,
            lng: 0.0018,
            mapsQuery: 'The Oystercatcher Greenwich Peninsula London',
          },
        ],
      },
      {
        id: 'sun-3',
        title: 'Homesense & Dunelm Greenwich (Bugsby’s Way)',
        subtitle: 'Cute pillows, throws, hot water bottles, bedding & lamps',
        area: 'Greenwich Shopping Park',
        mode: 'transit',
        transitBadge: '🚌 Bus 108/422/161 (8m) or 5m Uber',
        navInstruction:
          'Hop on Bus 108 / 422 / 161 from North Greenwich Bus Station (~8 mins, 3 stops) OR quick £6 Uber straight to Greenwich Shopping Park (Bugsby’s Way). Start at Homesense (4.3★), then Dunelm right beside it!',
        missionTip:
          'Homesense (TK Maxx’s home sister store!) is unbeatable for cute decorative pillows, plush throws, mugs & bathroom accessories; Dunelm has brushed cotton sheets, 13.5 tog duvets & cosy bedside lamps.',
        estTime: '~45 mins',
        lat: 51.4889,
        lng: 0.0176,
        mapsQuery: 'Homesense Greenwich Shopping Park Bugsby Way London',
      },
      {
        id: 'sun-4',
        title: 'B&Q Greenwich → IKEA Greenwich (2 Min Walk!)',
        subtitle: 'Indoor plants, SKUBB wardrobe organisers, shower shelf & shoe tray',
        area: 'Bugsby’s Way, Greenwich',
        mode: 'walking',
        transitBadge: '🚶 2–3 min walk along Bugsby’s Way',
        navInstruction:
          'Walk 2 mins along Bugsby’s Way to B&Q Greenwich (check their huge indoor plant section & no-drill hooks), then 3 mins to IKEA Greenwich!',
        missionTip:
          'IKEA checklist: indoor plant + ceramic pot, warm 2700K bedside lamps (FADO/TOKABO), SKUBB hanging wardrobe shelves, TISKEN no-drill suction shower caddy, and £3.50 BAGGMUCK boot drip tray!',
        estTime: '~60 mins',
        lat: 51.4917,
        lng: 0.0135,
        mapsQuery: 'IKEA Greenwich 55-57 Bugsby Way London',
        sideQuests: [
          {
            id: 'sq-sichuan',
            name: 'SiChuan Restaurant Greenwich (Hotpot & Noodles!)',
            kind: 'food',
            badge: '🇨🇳🥢 2 min walk from IKEA!',
            walkNote: 'Millennium Leisure Park, Bugsby’s Way',
            priceHint: '~£55 for two',
            tip: 'Literally right beside IKEA & B&Q — cosy, steaming Sichuan hotpot & noodles to warm up before heading home!',
            lat: 51.4914,
            lng: 0.0148,
            mapsQuery: 'SiChuan Restaurant Greenwich Bugsby Way London',
          },
          {
            id: 'sq-ikea-cafe',
            name: 'IKEA Café (Swedish Meatballs & Cinnamon Buns)',
            kind: 'coffee',
            badge: '☕ Inside IKEA · £12',
            walkNote: 'Right inside IKEA Greenwich',
            priceHint: '~£12–£18 for two',
            tip: 'Zero-detour cheap mid-shop boost before loading up the Uber!',
            lat: 51.4917,
            lng: 0.0135,
            mapsQuery: 'IKEA Greenwich London',
          },
        ],
      },
      {
        id: 'sun-5',
        title: 'Uber Straight Home to Stratford (~15–20 mins!)',
        subtitle: 'Skip carrying plants & pillows on the Tube!',
        area: 'IKEA Greenwich → Stratford E20',
        mode: 'transit',
        transitBadge: '🚕 15–20 min Uber via Tunnel',
        navInstruction:
          'Order an Uber right from IKEA Greenwich pick-up bay straight back to Stratford E20 (~15–20 mins through the tunnel, ~£16–£22).',
        missionTip:
          'Worth every penny when you’re carrying a potted Monstera, pillows, bedding & IKEA bags!',
        estTime: '~18 mins',
        lat: 51.5435,
        lng: -0.0068,
        mapsQuery: 'Stratford London E20',
      },
    ],
  },

  {
    id: 'friday-westend',
    shortLabel: 'Fri · Central',
    emoji: '✨',
    title: 'Friday Night: West End Christmas Lights + Arcade + Dinner',
    subtitle: '14 min Elizabeth Line to Regent St Angels → Carnaby St → NQ64 Soho Arcade (£14 for two!) → Warm Dinner → Direct Home',
    accent: '#B84A6F',
    softBg: '#FDF1F5',
    border: '#ECC5D4',
    stops: [
      {
        id: 'friw-1',
        title: 'Elizabeth Line → Bond Street (Hanover Square Exit!)',
        subtitle: 'Stratford → Bond St (14 min) straight onto Regent St Christmas Lights',
        area: 'Stratford → West End',
        mode: 'transit',
        transitBadge: '🚆 Elizabeth Line Westbound · 14m',
        navInstruction:
          'Walk 3 mins to Stratford Station → purple Elizabeth Line westbound (5 stops, 14 mins) to Bond Street. This time take the HANOVER SQUARE (Eastern) EXIT — it pops out 2 minutes from Regent Street!',
        missionTip:
          'Magical first-night London arrival moment! Crisp winter air + bright giant golden angels overhead instantly beats jetlag.',
        estTime: '~18 mins',
        lat: 51.5138,
        lng: -0.1445,
        mapsQuery: 'Bond Street Station Hanover Square Exit London',
      },
      {
        id: 'friw-2',
        title: 'Regent Street Angels → Carnaby Street Christmas Lights',
        subtitle: 'Free, magical 20-min festive light walk right into Soho!',
        area: 'Regent St & Carnaby St',
        mode: 'walking',
        transitBadge: '🚶 20 min bright-lights stroll · £0',
        navInstruction:
          'Walk east 2 mins onto Regent Street → stroll south under the glowing Regent Street Angels → turn left into Carnaby Street for the festive lights & cosy pedestrian alleys!',
        missionTip:
          '100% free, gorgeous first-night photos together, and walking in cool air keeps her wide awake effortlessly.',
        estTime: '~25 mins',
        lat: 51.5133,
        lng: -0.1389,
        mapsQuery: 'Carnaby Street Soho London',
      },
      {
        id: 'friw-3',
        title: 'NQ64 Soho Retro Arcade Bar (Best Value Active Fun!)',
        subtitle: '53–54 Berwick St · ~£13–£14 TOTAL for 25 shared arcade tokens!',
        area: 'Soho (3 min from Carnaby St)',
        mode: 'walking',
        transitBadge: '🕹️ 3 min walk · ~£13–£14 total for two!',
        navInstruction:
          'Walk 3 mins east from Carnaby Street across Broadwick St to 53–54 Berwick Street (NQ64 Soho — neon retro arcade bar!).',
        missionTip:
          'Grab 1 bundle of 25 tokens (~£13–£14 total!) to split between both of you — Mario Kart, Street Fighter, Guitar Hero, Pac-Man & Pinball! Super lively, impossible to fall asleep, and half the price of bowling or ice skating.',
        estTime: '~45–60 mins',
        lat: 51.5150,
        lng: -0.1355,
        mapsQuery: 'NQ64 Soho 53 Berwick Street London',
        sideQuests: [
          {
            id: 'sq-somerset',
            name: 'Somerset House Ice Skating (Magical Friday Lates)',
            kind: 'fun',
            badge: '⛸️ 12m walk · £28.50 pp',
            walkNote: 'Strand (iconic courtyard rink + mulled wine)',
            priceHint: '£28.50 pp (+£1.50 fee)',
            tip: 'Pricier, but one of London’s most romantic December bucket-list nights if she’s up for skating!',
            lat: 51.5111,
            lng: -0.1171,
            mapsQuery: 'Somerset House Strand London',
          },
          {
            id: 'sq-covent-tree',
            name: 'Covent Garden Giant Christmas Tree & Lights',
            kind: 'shop',
            badge: '🎄 8m walk · £0',
            walkNote: 'Covent Garden Piazza',
            priceHint: 'Free',
            tip: 'Walk 8 mins east through Chinatown to see London’s giant Christmas tree & fairy-lit market piazza!',
            lat: 51.5118,
            lng: -0.1228,
            mapsQuery: 'Covent Garden Piazza London',
          },
        ],
      },
      {
        id: 'friw-4',
        title: 'Warm Soho / Chinatown Dinner → Elizabeth Line Home (12m!)',
        subtitle: 'C&R Cafe · Singapulah · Arang · Joy King Lau → Tottenham Court Rd',
        area: 'Soho / Chinatown → Stratford',
        mode: 'walking',
        transitBadge: '🍜 4m walk → 12m Elizabeth Line Home',
        navInstruction:
          'Walk 4 mins south from NQ64 to your choice of warm comfort dinner in Soho/Chinatown! When ready for bed, walk 5–6 mins north to Tottenham Court Road Station → Elizabeth Line EASTBOUND (4 stops, 12 mins!) straight back to Stratford!',
        missionTip:
          'Best warm jetlag comfort: C&R Cafe (walk-in Malaysian laksa/chicken rice), Singapulah (Shaftesbury Ave), Arang (Korean hotpot, Golden Sq), or Joy King Lau (Chinatown dim sum).',
        estTime: '~60 mins + 15m home',
        lat: 51.5119,
        lng: -0.1322,
        mapsQuery: 'C&R Cafe Restaurant 4 Rupert Court Chinatown London',
        sideQuests: [
          {
            id: 'sq-fri-singapulah',
            name: 'Singapulah (Malaysian / Singaporean)',
            kind: 'food',
            badge: '🇲🇾 4m from NQ64',
            walkNote: '53 Shaftesbury Ave',
            priceHint: '~£65 for two',
            tip: 'Cosy Malaysian/Singaporean comfort dishes right on Shaftesbury Ave.',
            lat: 51.5122,
            lng: -0.1319,
            mapsQuery: 'Singapulah 53 Shaftesbury Avenue London',
          },
          {
            id: 'sq-fri-arang',
            name: 'Arang (Sizzling Korean Stews & BBQ)',
            kind: 'food',
            badge: '🇰🇷 4m from NQ64',
            walkNote: '9 Golden Square, Soho',
            priceHint: '~£65 for two',
            tip: 'Super warming Korean stews & BBQ right in Golden Square.',
            lat: 51.5117,
            lng: -0.1373,
            mapsQuery: 'Arang 9 Golden Square London',
          },
          {
            id: 'sq-fri-tcr',
            name: 'Tottenham Court Rd Station (Elizabeth Line Home!)',
            kind: 'fun',
            badge: '🚆 12m direct to Stratford',
            walkNote: '5–6 min walk north from Chinatown/Soho',
            priceHint: 'Tube fare',
            tip: 'Take Elizabeth Line EASTBOUND (towards Shenfield / Abbey Wood) — 4 stops straight to Stratford!',
            lat: 51.5165,
            lng: -0.1310,
            mapsQuery: 'Tottenham Court Road Elizabeth Line Station London',
          },
        ],
      },
    ],
  },

  {
    id: 'friday',
    shortLabel: 'Fri · Stratford',
    emoji: '⚡',
    title: 'Friday Night Jetlag-Buster (7 PM → 10 PM)',
    subtitle: 'Stay 3–5 mins from home in Stratford — bright lights, active fun & hot food so Kitty hits 10 PM smoothly!',
    accent: '#C95D7E',
    softBg: '#FDF0F4',
    border: '#ECC6D3',
    stops: [
      {
        id: 'fri-1',
        title: 'Warm-Up: Bright-Lights Lower-Ground Stroll (Free!)',
        subtitle: 'Christmas Supermarket → Kenji → MINISO → Flying Tiger (open until 9 PM)',
        area: 'Westfield Stratford (Lower Ground)',
        mode: 'walking',
        transitBadge: '🚶 3 min walk from home · £0',
        navInstruction:
          'Drop bags, freshen up, put on warm layers & walk 3 mins to Westfield Stratford Lower Ground Floor (The Street) before shops close at 9 PM.',
        missionTip:
          'Bright lights + cute festive browsing wakes up the brain naturally without feeling like a chore — grab a mini Christmas ornament or cute indoor slippers!',
        estTime: '~25 mins',
        lat: 51.5431,
        lng: -0.0074,
        mapsQuery: 'Westfield Stratford City London E20 1EJ',
      },
      {
        id: 'fri-2',
        title: 'Active Game: Gravity MAX / Bat & Ball / All Star Lanes',
        subtitle: 'Standing, laughing & moving (impossible to doze off!)',
        area: 'Westfield Stratford (3–5m walk)',
        mode: 'walking',
        transitBadge: '🎯 £15–£28 total for two · Open late',
        navInstruction:
          'Stay inside Westfield Stratford and pick whichever vibe fits her energy right now — all 3 are 2 mins apart and open until 11 PM–1 AM!',
        missionTip:
          'Best money-wise: Bat & Ball casual ping-pong table (~£10–£18 total per table!), Gravity MAX 1 game of AR Darts or ShuffleVerse (£22.50 total for two), or All Star Lanes 1 bowling game (£28 total for two). Skip big bundles on Night 1!',
        estTime: '~45–60 mins',
        lat: 51.5437,
        lng: -0.0062,
        mapsQuery: 'Gravity MAX Westfield Stratford City London',
        sideQuests: [
          {
            id: 'sq-batball',
            name: 'The Bat & Ball (Ping Pong · Best Value!)',
            kind: 'fun',
            badge: '🏓 ~£10–£18/table · Until 1 AM',
            walkNote: 'Inside Westfield Stratford (The Street)',
            priceHint: '~£10–£18 total',
            tip: 'Casual table tennis is charged per table (not per person!) — cheapest high-energy jetlag beater.',
            lat: 51.5426,
            lng: -0.0079,
            mapsQuery: 'The Bat and Ball Westfield Stratford City London',
          },
          {
            id: 'sq-allstar',
            name: 'All Star Lanes (Retro Boutique Bowling)',
            kind: 'fun',
            badge: '🎳 £28 for two · Until Midnight',
            walkNote: 'Inside Westfield Stratford',
            priceHint: '£14 pp peak (£28 total)',
            tip: 'Classic first-night date energy + arcade + shakes/cocktails.',
            lat: 51.5435,
            lng: -0.0068,
            mapsQuery: 'All Star Lanes Westfield Stratford City London',
          },
        ],
      },
      {
        id: 'fri-3',
        title: 'Cosy Welcome-Home Dinner (4 Min Walk to Bed!)',
        subtitle: 'Bamboo-Mat (East Village 4.8★) or Busaba (Westfield walk-in)',
        area: 'East Village / Westfield Stratford',
        mode: 'walking',
        transitBadge: '🚶 3–4 min walk from home',
        navInstruction:
          'Walk 4 mins into East Village (Victory Parade) for Bamboo-Mat (Japanese-Peruvian sharing plates) — OR stay right in Westfield for Busaba (zero-booking warm Thai noodles/curries).',
        missionTip:
          'At 9 PM London time her Malaysia body clock says 5 AM! Keeping dinner 4 mins from bed means zero commute stress if she suddenly gets sleepy.',
        estTime: '~60 mins',
        lat: 51.5476,
        lng: -0.0109,
        mapsQuery: 'Bamboo-Mat East Village Stratford London',
        sideQuests: [
          {
            id: 'sq-busaba',
            name: 'Busaba Westfield (Walk-In Warm Thai)',
            kind: 'food',
            badge: '🇹🇭 3 min walk · Walk-in',
            walkNote: 'Westfield Stratford',
            priceHint: '~£65 for two',
            tip: 'Zero reservation needed — instant hot Thai noodles & curries.',
            lat: 51.5433,
            lng: -0.0076,
            mapsQuery: 'Busaba Westfield Stratford City London',
          },
          {
            id: 'sq-apus',
            name: 'Dimsum & Noodles by APUS (If Second Wind!)',
            kind: 'food',
            badge: '🇭🇰🥟 1 Central Line stop',
            walkNote: 'Leytonstone (~15m door-to-door)',
            priceHint: '~£55 for two',
            tip: 'Only if she’s surprisingly wide awake and craving authentic har gau & dumplings!',
            lat: 51.5681,
            lng: 0.0085,
            mapsQuery: 'Dimsum and Noodles by APUS Leytonstone London',
          },
        ],
      },
    ],
  },
];
