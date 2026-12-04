export const THEME_KEYS = ['ha', 'light', 'dark', 'rainbow', 'space'];
export const STYLES = ['standard', 'transparent', 'glass'];
export const THEME_NAMES = { ha: { de: 'Standard', en: 'Standard' }, light: { de: 'Hell', en: 'Light' }, dark: { de: 'Dunkel', en: 'Dark' },
  rainbow: { de: 'Regenbogen', en: 'Rainbow' }, space: { de: 'Weltall', en: 'Space' }, planer: { de: 'Wie Family Planer', en: 'Like Family Planer' } };
export const STYLE_NAMES = { standard: { de: 'Standard', en: 'Standard' }, transparent: { de: 'Transparent', en: 'Transparent' }, glass: { de: 'Glas', en: 'Glass' } };
export const DARK_THEMES = ['dark', 'rainbow', 'space'];
export const HIDE_CHOICES = [0, 3, 5, 10, -1];
export const CC_CHOICES = ['off', 'icon', 'card'];

export const themeName = (n) => (THEME_KEYS.includes(n) ? n : 'ha');
export const styleName = (s) => (STYLES.includes(s) ? s : 'standard');

/** Surfaces of a design in a style: transparent = see-through, glass = see-through + frosted blur + light edge. */
export function surfaces(t, style) {
  if (style === 'transparent' || style === 'glass') {
    const a = style === 'glass' ? 52 : 68;
    const mix = (c, k) => `color-mix(in srgb,${c} ${k}%,transparent)`;
    return { bg1: mix(t.bg1, a), bg2: mix(t.bg2, a + 6), bg3: mix(t.bg3, a + 10), bg4: mix(t.bg4, a + 14),
      line: style === 'glass' ? `color-mix(in srgb,${t.text} 16%,transparent)` : t.line,
      blur: style === 'glass' ? 'blur(18px) saturate(160%)' : 'none' };
  }
  return { bg1: t.bg1, bg2: t.bg2, bg3: t.bg3, bg4: t.bg4, line: t.line, blur: 'none' };
}

/** All CSS variables (--fl-*) of a design in a style. */
export function themeVars(name, style) {
  const t = THEMES[themeName(name)];
  const f = surfaces(t, styleName(style));
  const vars = { band: 'none', ...t, pop: t.bg1, ...f };
  return Object.fromEntries(Object.entries(vars).map(([k, v]) => [`--fl-${k}`, String(v)]));
}

/** Which design applies: card option > choice of the person > default setting (planer = Family Planer) > Standard. */
export function resolveTheme({ card = {}, user = {}, setting = {}, planer = null } = {}) {
  let theme = card.theme || user.theme || setting.theme || 'ha';
  let style = card.style || user.style || null;
  if (theme === 'planer') {
    theme = planer ? planer[0] : 'ha';
    if (!style) style = planer ? planer[1] : null;
  }
  return { theme: themeName(theme), style: styleName(style || setting.style) };
}

// category colours: [light design, dark design]
export const COLORS = {
  pink: ['#d6336c', '#ff7aa8'], green: ['#2b8a3e', '#5fd38a'], wheat: ['#b7791f', '#f0c060'], red: ['#c92a2a', '#ff6b6b'],
  butter: ['#a68a00', '#ffd84f'], mint: ['#0f8a6f', '#4fe0b8'], orange: ['#d9480f', '#ffa34f'], paprika: ['#b8401a', '#ff7a45'],
  coffee: ['#7c4a2d', '#c89478'], magenta: ['#ae3ec9', '#e879f9'], blue: ['#1c64d9', '#5aa9ff'], ice: ['#0b7285', '#5ce1e6'],
  violet: ['#6741d9', '#a78bfa'], teal: ['#0b7a6f', '#2dd4bf'], brown: ['#8a4b16', '#d6a06a'], grey: ['#5f6b7a', '#9ca3af'],
};
export const COLOR_KEYS = Object.keys(COLORS);

export const CAT_STYLE = {
  flowers: ['mdi:flower-tulip', 'pink'], produce: ['mdi:fruit-watermelon', 'green'], bakery: ['mdi:baguette', 'wheat'],
  meat: ['mdi:food-steak', 'red'], dairy: ['mdi:cheese', 'butter'], chilled: ['mdi:fridge-outline', 'mint'],
  pasta: ['mdi:pasta', 'orange'], pantry: ['mdi:shaker-outline', 'paprika'], spices: ['mdi:shaker-outline', 'paprika'],
  breakfast: ['mdi:coffee', 'coffee'], sweets: ['mdi:candy', 'magenta'], drinks: ['mdi:bottle-soda-classic-outline', 'blue'],
  frozen: ['mdi:snowflake', 'ice'], drugstore: ['mdi:lotion-outline', 'violet'], household: ['mdi:spray-bottle', 'teal'],
  pets: ['mdi:paw', 'brown'], tools: ['mdi:hammer-wrench', 'blue'], fixings: ['mdi:screw-flat-top', 'grey'],
  paint: ['mdi:format-paint', 'magenta'], garden: ['mdi:shovel', 'green'], electric: ['mdi:lightbulb-outline', 'butter'],
  building: ['mdi:wall', 'brown'], plumbing: ['mdi:pipe', 'ice'], office: ['mdi:pencil', 'violet'],
  other: ['mdi:dots-horizontal-circle-outline', 'grey'],
};
/** Icons offered in the category editor (all have SVG paths for the web page). */
export const ICON_CHOICES = ['mdi:flower-tulip', 'mdi:fruit-watermelon', 'mdi:carrot', 'mdi:food-apple', 'mdi:baguette', 'mdi:cupcake',
  'mdi:food-steak', 'mdi:fish', 'mdi:cheese', 'mdi:egg', 'mdi:fridge-outline', 'mdi:pasta', 'mdi:shaker-outline', 'mdi:coffee',
  'mdi:candy', 'mdi:bottle-soda-classic-outline', 'mdi:bottle-wine', 'mdi:snowflake', 'mdi:lotion-outline', 'mdi:pill',
  'mdi:baby-bottle-outline', 'mdi:spray-bottle', 'mdi:paw', 'mdi:gift-outline', 'mdi:tshirt-crew-outline', 'mdi:book-open-variant',
  'mdi:silverware-fork-knife', 'mdi:home-outline', 'mdi:car-outline', 'mdi:hammer-wrench', 'mdi:screw-flat-top', 'mdi:format-paint',
  'mdi:shovel', 'mdi:lightbulb-outline', 'mdi:wall', 'mdi:pipe', 'mdi:pencil', 'mdi:star-outline', 'mdi:heart-outline',
  'mdi:cart', 'mdi:tag-outline', 'mdi:dots-horizontal-circle-outline'];

const MDI = /^mdi:[a-z0-9-]{1,60}$/;
/** Icon and colour of a category: own choice first, then the knowledge key, then neutral. */
export function catStyle(cat) {
  const c = cat || {};
  const base = CAT_STYLE[c.kb || c.k] || CAT_STYLE[c.id] || ['mdi:tag-outline', 'grey'];
  const own = c.color || c.co;
  const icon = MDI.test(String(c.icon || '')) && c.icon !== 'mdi:tag-outline' ? c.icon : base[0];
  return { icon, color: COLOR_KEYS.includes(own) ? own : base[1] };
}
export const colorValue = (key, dark) => (COLORS[key] || COLORS.grey)[dark ? 1 : 0];
export const hideAfter = (v) => (HIDE_CHOICES.includes(v) ? v : 5);

/** Web page: every design × style as CSS classes on <html>; "auto" follows the system light/dark setting. */
export function webCss() {
  const block = (sel, vars) => `${sel}{${Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';')}}`;
  const out = [];
  const designs = { light: 'light', dark: 'dark', rainbow: 'rainbow', space: 'space' };
  for (const style of STYLES) {
    const s = style === 'standard' ? '' : `.s-${style}`;
    for (const [cls, name] of Object.entries(designs)) out.push(block(`.t-${cls}${s}`, themeVars(name, style)));
    out.push(block(`.t-auto${s}`, themeVars('light', style)));
    out.push(`@media (prefers-color-scheme:dark){${block(`.t-auto${s}`, themeVars('dark', style))}}`);
  }
  for (const [key, [light, dark]] of Object.entries(COLORS)) {
    out.push(`.cc-${key}{--cc:${light}}`);
    out.push(`${DARK_THEMES.map((d) => `.t-${d} .cc-${key}`).join(',')}{--cc:${dark}}`);
    out.push(`@media (prefers-color-scheme:dark){.t-auto .cc-${key}{--cc:${dark}}}`);
  }
  return out.join('\n');
}
