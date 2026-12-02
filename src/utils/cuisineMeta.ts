export interface CuisineBadgeStyle {
  icon: string;
  /** Single crisp emoji/flag that fits inside circular map pins & compact avatars */
  pinIcon: string;
  bg: string;
  text: string;
  border: string;
}

/** Extracts the first flag or emoji cleanly for compact circular map pins. */
export function toSinglePinIcon(icon: string): string {
  const chars = Array.from(icon);
  if (chars.length >= 2) {
    const c0 = chars[0].codePointAt(0) ?? 0;
    const c1 = chars[1].codePointAt(0) ?? 0;
    // Regional indicator pair (country flag like 🇲🇾, 🇮🇹, 🇯🇵)
    if (c0 >= 0x1f1e6 && c0 <= 0x1f1ff && c1 >= 0x1f1e6 && c1 <= 0x1f1ff) {
      return chars[0] + chars[1];
    }
  }
  return chars[0] || '🍽️';
}

const DEFAULT_CUISINE: CuisineBadgeStyle = {
  icon: '🍽️',
  pinIcon: '🍽️',
  bg: 'bg-[#FDF1EC]',
  text: 'text-[#8F3846]',
  border: 'border-[#F2D3C8]',
};

function make(icon: string, bg: string, text: string, border: string, pinIcon?: string): CuisineBadgeStyle {
  return { icon, pinIcon: pinIcon || toSinglePinIcon(icon), bg, text, border };
}

/**
 * Returns flag(s) / food icon + distinct pastel pill styling for any restaurant cuisine
 * so Kitty & Bear can spot cuisines at a glance in Cards, Compact Sheet, Filters & London Map.
 */
export function getCuisineMeta(cuisineRaw: string, itemName = ''): CuisineBadgeStyle {
  const c = (cuisineRaw || '').trim().toLowerCase();
  const n = (itemName || '').trim().toLowerCase();
  if (!c) return DEFAULT_CUISINE;

  // Fusion / multi-country first
  if ((c.includes('japan') && c.includes('peru')) || c.includes('nikkei')) {
    return make('🇯🇵🇵🇪', 'bg-[#FCEBF2]', 'text-[#9B2956]', 'border-[#F2C5D8]', '🇯🇵');
  }
  if (c.includes('french') && c.includes('british')) {
    return make('🇫🇷🇬🇧', 'bg-[#EEF1FA]', 'text-[#394A82]', 'border-[#D1DAF2]', '🇫🇷');
  }

  // Seafood / Oysters
  if (c.includes('oyster') || c.includes('seafood') || c.includes('fish')) {
    return make('🦪', 'bg-[#E8F5FA]', 'text-[#1F617D]', 'border-[#BFE2F0]', '🦪');
  }

  // Southeast & East Asia
  if (c.includes('malay') || c.includes('nyonya') || c.includes('kopitiam')) {
    return make('🇲🇾', 'bg-[#FEF4DF]', 'text-[#965B10]', 'border-[#F5DAA0]');
  }
  if (c.includes('singapor')) {
    return make('🇸🇬', 'bg-[#FDECEE]', 'text-[#A3283A]', 'border-[#F5C2C9]');
  }
  if (c.includes('thai')) {
    return make('🇹🇭', 'bg-[#E9F7F0]', 'text-[#246E4E]', 'border-[#BEE6D3]');
  }
  if (c.includes('dim sum') || c.includes('dimsum') || c.includes('hong kong')) {
    return make('🇭🇰🥟', 'bg-[#FDECE9]', 'text-[#A63429]', 'border-[#F5C6BF]', '🥟');
  }
  if (c.includes('roast') && (c.includes('chinese') || c.includes('canton') || c.includes('noodle'))) {
    return make('🇨🇳🍜', 'bg-[#FDEFE6]', 'text-[#A6461E]', 'border-[#F3CEB6]', '🍜');
  }
  if (c.includes('chinese') || c.includes('canton') || c.includes('sichuan') || c.includes('szechuan')) {
    return make('🇨🇳🥢', 'bg-[#FDECE9]', 'text-[#A33329]', 'border-[#F5C6BF]', '🇨🇳');
  }
  if (c.includes('korean') || c.includes('kbbq')) {
    return make('🇰🇷', 'bg-[#EEF0FC]', 'text-[#3B4691]', 'border-[#CFD5F5]');
  }
  if (c.includes('ramen') || c.includes('noodle') || c.includes('bao') || c.includes('asian')) {
    return make('🍜', 'bg-[#FDF0F3]', 'text-[#9E2B4E]', 'border-[#F3C8D5]', '🍜');
  }
  if (c.includes('sushi') || c.includes('japan') || c.includes('izakaya') || c.includes('omakase')) {
    return make('🇯🇵🍣', 'bg-[#FDF0F3]', 'text-[#9E2B4E]', 'border-[#F3C8D5]', '🇯🇵');
  }
  if (c.includes('vietnam') || c.includes('pho') || c.includes('banh mi')) {
    return make('🇻🇳🍲', 'bg-[#ECF7ED]', 'text-[#2E6B38]', 'border-[#C2E6C7]', '🇻🇳');
  }
  if (c.includes('taiwan')) {
    return make('🇹🇼🧋', 'bg-[#F7EEF9]', 'text-[#6D3A80]', 'border-[#E2C8EB]', '🇹🇼');
  }
  if (c.includes('indones')) {
    return make('🇮🇩', 'bg-[#FDEEE9]', 'text-[#9E3A26]', 'border-[#F4C9BC]');
  }

  // South Asia
  if (c.includes('bengal') || c.includes('bangladesh')) {
    return make('🇧🇩🍛', 'bg-[#E9F5EC]', 'text-[#20663C]', 'border-[#BFE3C9]', '🇧🇩');
  }
  if (c.includes('indian') || c.includes('curry') || c.includes('biryani') || c.includes('pakistani')) {
    return make('🇮🇳🍛', 'bg-[#FEF2E2]', 'text-[#A65314]', 'border-[#F7D3A8]', '🇮🇳');
  }
  if (c.includes('sri lank')) {
    return make('🇱🇰🍛', 'bg-[#FEF3E2]', 'text-[#9E5218]', 'border-[#F5D3A8]', '🇱🇰');
  }

  // Middle East & Mediterranean
  if (c.includes('leban')) {
    return make('🇱🇧🫓', 'bg-[#EDF6EE]', 'text-[#2B663B]', 'border-[#C3E3C8]', '🇱🇧');
  }
  if (c.includes('greek')) {
    const isFrozen = c.includes('yoghurt') || c.includes('yogurt') || c.includes('gelato') || c.includes('ice');
    return make(isFrozen ? '🇬🇷🍦' : '🇬🇷', 'bg-[#E8F3FC]', 'text-[#215A8E]', 'border-[#BEDCF5]', isFrozen ? '🍦' : '🇬🇷');
  }
  if (c.includes('turkish') || c.includes('kebab') || c.includes('mangal')) {
    return make('🇹🇷', 'bg-[#FDECEE]', 'text-[#9E2B3B]', 'border-[#F4C2CA]');
  }
  if (c.includes('middle east') || c.includes('persian') || c.includes('levant') || c.includes('falafel')) {
    return make('🫓', 'bg-[#FBF3E4]', 'text-[#8F591E]', 'border-[#EED8B2]');
  }

  // Europe
  if (c.includes('italian') || c.includes('pasta') || c.includes('pizza')) {
    const isPizza = c.includes('pizza') || n.includes('pizza');
    return make(isPizza ? '🇮🇹🍕' : '🇮🇹🍝', 'bg-[#EFF6EA]', 'text-[#396B29]', 'border-[#CBE3BD]', isPizza ? '🍕' : '🇮🇹');
  }
  if (c.includes('french') || c.includes('bistro') || c.includes('brasserie')) {
    return make('🇫🇷', 'bg-[#EEF1FA]', 'text-[#384C87]', 'border-[#CFD9F2]');
  }
  if (c.includes('british') || c.includes('pub') || c.includes('roast') || c.includes('pie')) {
    return make('🇬🇧', 'bg-[#F4EFF8]', 'text-[#5A3D7A]', 'border-[#DDD0EB]');
  }
  if (c.includes('spanish') || c.includes('tapas')) {
    return make('🇪🇸🥘', 'bg-[#FEF1E6]', 'text-[#A8481B]', 'border-[#F7CFAF]', '🇪🇸');
  }
  if (c.includes('georgian') || c.includes('khinkali')) {
    return make('🇬🇪🥟', 'bg-[#FBECEE]', 'text-[#962B3E]', 'border-[#F2C4CB]', '🇬🇪');
  }
  if (c.includes('ethiopian') || c.includes('eritrean')) {
    return make('🇪🇹', 'bg-[#ECF6EC]', 'text-[#286634]', 'border-[#C0E3C4]');
  }
  if (c.includes('polish')) {
    return make('🇵🇱🥟', 'bg-[#FDECEF]', 'text-[#9E2942]', 'border-[#F4C2CC]', '🇵🇱');
  }
  if (c.includes('german') || c.includes('austrian')) {
    return make('🇩🇪🥨', 'bg-[#FAF3E3]', 'text-[#855B18]', 'border-[#EBD9B0]', '🇩🇪');
  }

  // Americas & General
  if (c.includes('mexic') || c.includes('taco')) {
    return make('🇲🇽🌮', 'bg-[#ECF6EB]', 'text-[#2F6B30]', 'border-[#C2E3C0]', '🇲🇽');
  }
  if (c.includes('peru')) {
    return make('🇵🇪', 'bg-[#FDECEE]', 'text-[#9E2B3D]', 'border-[#F4C4CC]');
  }
  if (c.includes('steak') || c.includes('grill') || c.includes('bbq')) {
    return make('🥩', 'bg-[#FBECEB]', 'text-[#8F2F2B]', 'border-[#EFC4C2]');
  }
  if (c.includes('burger') || c.includes('american')) {
    return make('🇺🇸🍔', 'bg-[#FEF2E6]', 'text-[#9C4C1A]', 'border-[#F5D3B3]', '🍔');
  }
  if (c.includes('bakery') || c.includes('pastry') || c.includes('dessert') || c.includes('cake') || c.includes('yoghurt') || c.includes('gelato')) {
    return make('🍰', 'bg-[#FCEEF5]', 'text-[#9E3568]', 'border-[#F2C9DE]');
  }
  if (c.includes('cafe') || c.includes('coffee') || c.includes('brunch') || c.includes('tea')) {
    return make('☕', 'bg-[#F7EFE8]', 'text-[#7A4C2E]', 'border-[#E6D1BF]');
  }
  if (c.includes('wine') || c.includes('cocktail') || c.includes('bar')) {
    return make('🍷', 'bg-[#F7EBF2]', 'text-[#822B59]', 'border-[#E6C3D7]');
  }

  return DEFAULT_CUISINE;
}

/**
 * Helpful visual icon for non-restaurant category chips (Date kinds, Winter items, Home rooms).
 */
export function getSectionCategoryIcon(section: 'restaurants' | 'dates' | 'winter' | 'home', label: string): string {
  if (section === 'restaurants') return getCuisineMeta(label).icon;
  const v = (label || '').trim().toLowerCase();
  if (section === 'dates') {
    if (v.includes('home')) return '🏠';
    if (v.includes('outing')) return '🌆';
    if (v.includes('experience')) return '✨';
    if (v.includes('day trip')) return '🚆';
    return '💐';
  }
  if (section === 'winter') {
    if (v.includes('jacket') || v.includes('coat')) return '🧥';
    if (v.includes('shoe') || v.includes('boot')) return '🥾';
    if (v.includes('legging') || v.includes('tight')) return '🧦';
    if (v.includes('knit') || v.includes('layer')) return '🧶';
    if (v.includes('accessor')) return '🧣';
    return '❄️';
  }
  // home
  if (v.includes('kitchen')) return '🍳';
  if (v.includes('bedroom')) return '🛏️';
  if (v.includes('bathroom')) return '🚿';
  if (v.includes('living')) return '🛋️';
  if (v.includes('hallway') || v.includes('storage')) return '🚪';
  if (v.includes('whole')) return '🏡';
  return '🪴';
}
