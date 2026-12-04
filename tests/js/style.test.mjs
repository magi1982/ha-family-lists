// Tests for the shared design module (panel, card and web page use the same file).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CAT_STYLE, COLORS, COLOR_KEYS, ICON_PATHS, THEMES, THEME_KEYS, STYLES, catStyle, resolveTheme, surfaces, themeVars, webCss }
  from '../../custom_components/family_lists/frontend/family-lists-style.js';

const hex = (h) => { const n = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255); };
const lum = (h) => { const [r, g, b] = hex(h).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('every design has the same variables in every style', () => {
  const keys = Object.keys(themeVars('ha', 'standard')).sort();
  for (const t of THEME_KEYS) for (const s of STYLES) assert.deepEqual(Object.keys(themeVars(t, s)).sort(), keys, `${t}/${s}`);
  assert.equal(surfaces(THEMES.dark, 'glass').blur.startsWith('blur('), true);
  assert.equal(surfaces(THEMES.dark, 'standard').blur, 'none');
});

test('design choice order: card > person > default > planer', () => {
  assert.deepEqual(resolveTheme({}), { theme: 'ha', style: 'standard' });
  assert.deepEqual(resolveTheme({ card: { theme: 'space' }, user: { theme: 'light' } }).theme, 'space');
  assert.deepEqual(resolveTheme({ user: { theme: 'light' }, setting: { theme: 'dark' } }).theme, 'light');
  assert.deepEqual(resolveTheme({ setting: { theme: 'planer' }, planer: ['rainbow', 'glass'] }), { theme: 'rainbow', style: 'glass' });
  assert.deepEqual(resolveTheme({ setting: { theme: 'planer' } }), { theme: 'ha', style: 'standard' });
  assert.deepEqual(resolveTheme({ user: { theme: 'evil', style: 'x' } }), { theme: 'ha', style: 'standard' });
});

test('every category has an icon that exists and a known colour', () => {
  for (const [k, [icon, color]] of Object.entries(CAT_STYLE)) {
    assert.ok(ICON_PATHS[icon], `${k}: ${icon}`);
    assert.ok(COLOR_KEYS.includes(color), `${k}: ${color}`);
  }
  assert.deepEqual(catStyle({ kb: 'dairy', color: 'violet' }).color, 'violet');
  assert.deepEqual(catStyle({ kb: 'dairy', color: 'url(x)' }).color, CAT_STYLE.dairy[1]);
  assert.equal(catStyle({ kb: 'nope' }).icon, 'mdi:tag-outline');
});

test('category colours stay readable: white icon on light colour, colour on dark page', () => {
  for (const [k, [light, dark]] of Object.entries(COLORS)) {
    assert.ok(contrast('#ffffff', light) >= 3, `white on ${k} ${contrast('#ffffff', light).toFixed(2)}`);
    assert.ok(contrast(dark, '#111111') >= 4.5, `${k} on dark ${contrast(dark, '#111111').toFixed(2)}`);
  }
});

test('web CSS contains every design, style and colour class and no url()', () => {
  const css = webCss();
  for (const t of ['auto', 'light', 'dark', 'rainbow', 'space']) assert.ok(css.includes(`.t-${t}`), t);
  for (const s of ['transparent', 'glass']) assert.ok(css.includes(`.s-${s}`), s);
  for (const c of COLOR_KEYS) assert.ok(css.includes(`.cc-${c}`), c);
  assert.doesNotMatch(css, /url\(|@import|expression\(/);
});
