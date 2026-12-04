// The web page (mobile first). Served by the Worker with a strict CSP: no inline scripts or styles, no third parties.
// The script builds the page with textContent and SVG elements only – list texts can never become HTML.
// Designs, category colours and icons come from the same file as in Home Assistant (family-lists-style.js);
// here they become CSS classes in /app.css and data in /app.js – never inline code.
import { CAT_STYLE, CC_CHOICES, COLOR_KEYS, HIDE_CHOICES, ICON_PATHS, STYLES, STYLE_NAMES, THEME_NAMES, webCss } from '../../custom_components/family_lists/frontend/family-lists-style.js';

const UI_ICONS = ['mdi:palette', 'mdi:check', 'mdi:close', 'mdi:timer-sand', 'mdi:tag-outline', 'mdi:dots-horizontal-circle-outline'];
const usedIcons = new Set([...Object.values(CAT_STYLE).map((v) => v[0]), ...UI_ICONS]);
const DATA = {
  themes: ['auto', 'light', 'dark', 'rainbow', 'space'],
  themeNames: { ...THEME_NAMES, auto: THEME_NAMES.ha },
  styles: STYLES, styleNames: STYLE_NAMES, cc: CC_CHOICES, hide: HIDE_CHOICES, colors: COLOR_KEYS,
  cat: CAT_STYLE,
  icons: Object.fromEntries(Object.entries(ICON_PATHS).filter(([k]) => usedIcons.has(k))),
};

export const INDEX_HTML = `<!doctype html>
<html lang="de" class="t-auto decoy">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#121833">
<meta name="robots" content="noindex, nofollow">
<title>Hallo</title>
<meta name="apple-mobile-web-app-title" content="Family Listen">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/app.css">
<script src="/app.js" defer></script>
</head>
<body>
<header class="top">
  <h1 id="title"></h1>
  <button id="refresh" class="iconbtn" type="button" aria-label="Aktualisieren"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg></button>
  <button id="menu" class="iconbtn" type="button" aria-label="Design" aria-expanded="false"></button>
</header>
<div class="tabs-wrap"><nav id="tabs" class="tabs" role="tablist"></nav></div>
<p id="stamp" class="stamp" aria-live="polite"></p>
<main id="main"></main>
<div id="sheet" class="sheet" hidden></div>
<div id="live" class="sr" role="status" aria-live="polite"></div>
<div id="toast" class="toast" role="status" hidden><span id="toast-text"></span><button id="toast-undo" type="button"></button></div>
</body>
</html>
`;

export const APP_CSS = `${webCss()}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;--ok:#43a047;--err:#db4437;--pend:#ff9800}
body{margin:0;min-height:100vh;background:var(--fl-page);background-attachment:fixed;color:var(--fl-text);font:16px/1.35 var(--fl-font);padding-bottom:calc(96px + env(safe-area-inset-bottom))}
button{font:inherit;color:inherit}
svg.i{width:20px;height:20px;fill:currentColor;flex:none;display:block}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.top{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:4px;padding:calc(10px + env(safe-area-inset-top)) 12px 10px 16px;background:color-mix(in srgb,var(--fl-bg1) 82%,transparent);border-bottom:1px solid var(--fl-line);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.top h1{flex:1;margin:0;font-size:20px;font-weight:600;background:var(--fl-grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.iconbtn{width:44px;height:44px;border:0;border-radius:22px;background:transparent;cursor:pointer;display:grid;place-items:center;color:var(--fl-text2)}
.iconbtn:active{background:var(--fl-bg3)}
.ri{width:24px;height:24px;display:block;fill:currentColor}
.busy .ri{animation:sp .8s linear infinite}
@keyframes sp{to{transform:rotate(360deg)}}
.tabs-wrap{position:sticky;top:calc(65px + env(safe-area-inset-top));z-index:2}
.tabs{display:flex;gap:8px;overflow-x:auto;padding:10px 16px;scrollbar-width:none;scroll-snap-type:x proximity}
.tabs::-webkit-scrollbar{display:none}
.tab{flex:none;display:flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:22px;border:1px solid var(--fl-line);background:var(--fl-bg1);color:var(--fl-text);cursor:pointer;scroll-snap-align:start;white-space:nowrap;backdrop-filter:var(--fl-blur);-webkit-backdrop-filter:var(--fl-blur)}
.tab[aria-selected="true"]{background:var(--fl-grad);border-color:transparent;color:var(--fl-on-accent);font-weight:600}
.tab .n{font-size:12px;min-width:22px;padding:1px 7px;border-radius:11px;background:var(--fl-bg3);color:var(--fl-text2);text-align:center}
.tab[aria-selected="true"] .n{background:rgba(255,255,255,.25);color:inherit}
.stamp{max-width:760px;margin:6px auto 0;padding:0 16px;font-size:13px;color:var(--fl-text3);min-height:18px}
.stamp.err{color:var(--err)}
main{max-width:760px;margin:0 auto;padding:8px 12px}
.sec{position:relative;background:var(--fl-bg1);border:1px solid var(--fl-line);border-radius:var(--fl-radius);margin:12px 0;overflow:hidden;box-shadow:var(--fl-glow);backdrop-filter:var(--fl-blur);-webkit-backdrop-filter:var(--fl-blur)}
.sec::before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:var(--fl-band)}
.sec h2{position:relative;display:flex;align-items:center;gap:10px;margin:0;padding:14px 14px 6px;font-size:15px;font-weight:600;color:var(--fl-text)}
.sec h2 .nm{flex:1;min-width:0;overflow-wrap:anywhere}.sec h2 em{font-style:normal;font-size:12px;color:var(--fl-text3)}
.ci{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;flex:none;background:color-mix(in srgb,var(--cc,var(--fl-accent)) 18%,transparent);color:var(--cc,var(--fl-accent))}
.ci svg.i{width:18px;height:18px}
.cc-off .sec{--cc:var(--fl-accent)}
.sec.tint{background:linear-gradient(135deg,color-mix(in srgb,var(--cc) 20%,var(--fl-bg1)),color-mix(in srgb,var(--cc) 7%,var(--fl-bg1)) 70%);border-color:color-mix(in srgb,var(--cc) 35%,var(--fl-line))}
.sec.tint::before{background:var(--cc);height:4px}
.sec.tint .ci{background:var(--cc);color:#fff}
.sec .wm{position:absolute;right:-14px;bottom:-18px;width:120px;height:120px;fill:var(--cc);opacity:.1;pointer-events:none}
.it{position:relative;display:flex;align-items:center;gap:14px;width:100%;min-height:56px;padding:8px 16px;border:0;border-top:1px solid var(--fl-line);background:transparent;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent;color:var(--fl-text)}
.sec h2+.it{border-top:0}
.it:active{background:color-mix(in srgb,var(--cc,var(--fl-accent)) 14%,transparent)}
.dot{flex:none;width:9px;height:9px;border-radius:50%;background:var(--cc,var(--fl-accent));opacity:.8}
.tx{flex:1;font-size:17px;word-break:break-word}
.it.done .tx{color:var(--fl-text3);text-decoration:line-through;text-decoration-thickness:2px}
.it.done .dot{opacity:.25}
.it.fading{animation:flash .5s ease-out var(--el,0ms) both}
@keyframes flash{0%{background:color-mix(in srgb,var(--cc,var(--fl-accent)) 35%,transparent)}100%{background:transparent}}
.prog{position:absolute;left:0;bottom:0;height:3px;width:100%;background:var(--cc,var(--fl-accent));transform-origin:left;animation:shrink 5s linear var(--el,0ms) forwards}
.h3 .prog{animation-duration:3s}.h10 .prog{animation-duration:10s}
@keyframes shrink{from{transform:scaleX(1)}to{transform:scaleX(0)}}
@media (prefers-reduced-motion:reduce){.it.fading,.busy .ri{animation:none}.prog{animation:none;opacity:.4}}
.pd{flex:none;width:10px;height:10px;border-radius:50%;background:var(--pend)}
.donebtn{display:flex;align-items:center;gap:8px;width:100%;min-height:48px;margin-top:6px;padding:0 6px;border:0;background:transparent;color:var(--fl-text2);cursor:pointer;font-size:15px}
.empty{text-align:center;color:var(--fl-text2);padding:48px 16px}
.empty b{display:block;color:var(--fl-text);font-size:18px;margin-bottom:6px}
.reload{margin-top:16px;min-height:48px;padding:0 22px;border-radius:24px;border:0;background:var(--fl-grad);color:var(--fl-on-accent);font-weight:600;cursor:pointer}
.legend{font-size:13px;color:var(--fl-text2);margin:8px 6px;display:flex;align-items:center;gap:8px}
.toast{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:12px;max-width:calc(100vw - 24px);padding:8px 8px 8px 16px;border-radius:12px;background:var(--fl-text);color:var(--fl-bg0);box-shadow:0 4px 16px rgba(0,0,0,.25);z-index:5}
.toast[hidden],.sheet[hidden]{display:none}
.toast button{min-height:40px;padding:0 14px;border:0;border-radius:8px;background:transparent;color:var(--fl-accent);font-weight:700;cursor:pointer}
.sheet{position:fixed;inset:0;z-index:6;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}
.panel{width:min(520px,100%);max-height:88vh;overflow:auto;background:var(--fl-pop);color:var(--fl-text);border-radius:18px 18px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));border:1px solid var(--fl-line)}
@media (min-width:700px){.sheet{align-items:flex-start;justify-content:flex-end;padding:70px 16px}.panel{border-radius:18px}}
.panel h3{margin:0 0 10px;font-size:17px}
.panel h4{margin:16px 2px 6px;font:700 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--fl-text2)}
.tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
.tg{display:flex;flex-direction:column;gap:6px;padding:6px;border-radius:12px;border:1px solid var(--fl-line);background:var(--fl-bg2);cursor:pointer;color:var(--fl-text);font-size:12px;font-weight:600}
.tg[aria-pressed="true"]{outline:2px solid var(--fl-accent);outline-offset:1px}
.mini{display:block;height:56px;border-radius:8px;padding:6px;background:var(--fl-page);overflow:hidden}
.mini i{display:block;height:11px;margin-bottom:4px;border-radius:5px;background:var(--fl-bg1);border:1px solid var(--fl-line)}
.mini i.a{width:60%;background:var(--fl-grad);border:0}
.seg{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;padding:4px;border-radius:14px;background:var(--fl-bg2)}
.seg button{min-height:40px;border:0;border-radius:10px;background:transparent;color:var(--fl-text2);font-size:14px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seg button[aria-pressed="true"]{background:var(--fl-bg1);color:var(--fl-text);font-weight:600;box-shadow:0 2px 8px rgba(0,0,0,.15)}
.close{margin-top:16px;width:100%;min-height:48px;border:0;border-radius:24px;background:var(--fl-grad);color:var(--fl-on-accent);font-weight:600;cursor:pointer}
@media (min-width:700px){.tabs{justify-content:center}}
.pair{max-width:420px;margin:24px auto;padding:24px 20px;text-align:center;background:var(--fl-bg1);border:1px solid var(--fl-line);border-radius:var(--fl-radius);box-shadow:var(--fl-glow)}
.pair h2{margin:0 0 8px;font-size:20px}
.pair p{margin:0 0 16px;color:var(--fl-text2);font-size:15px}
.pair input{width:100%;max-width:260px;min-height:56px;padding:0 12px;border:2px solid var(--fl-line);border-radius:14px;background:var(--fl-bg2);color:var(--fl-text);font:600 28px/1 ui-monospace,Menlo,monospace;letter-spacing:.3em;text-align:center}
.pair input:focus{outline:none;border-color:var(--fl-accent)}
.pair .reload{display:block;width:100%;max-width:260px;margin:16px auto 0}
.pair .err{color:var(--err);min-height:20px;margin:10px 0 0;font-size:14px}
.pair .big{font:700 34px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.25em;margin:8px 0 16px;color:var(--fl-text)}
.pair ol{text-align:left;color:var(--fl-text2);margin:0 0 12px;padding-left:22px;font-size:15px}
.decoy .top,.decoy .tabs-wrap,.decoy .stamp{display:none}
.dec{min-height:80vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;color:var(--fl-text2)}
.dec h2{margin:18px 0 6px;font-size:22px;color:var(--fl-text)}
.dec p{margin:0;font-size:16px}
.fridge{font-size:72px;line-height:1;border:0;background:transparent;cursor:default;animation:float 3s ease-in-out infinite;-webkit-tap-highlight-color:transparent}
.fridge.wob{animation:wob .4s ease-in-out}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes wob{0%,100%{transform:rotate(0)}25%{transform:rotate(-12deg)}75%{transform:rotate(12deg)}}
@media (prefers-reduced-motion:reduce){.fridge,.fridge.wob{animation:none}}
.linkbtn{margin-top:14px;min-height:44px;border:0;background:transparent;color:var(--fl-accent);font-weight:600;cursor:pointer}
`;

export const APP_JS = `'use strict';
(() => {
  const D = ${JSON.stringify(DATA)};
  const de = (navigator.language || 'de').toLowerCase().startsWith('de');
  const L = de ? 'de' : 'en';
  const T = de ? {
    title: 'Family Listen', refresh: 'Aktualisieren', menu: 'Design & Anzeige', empty: 'Nichts mehr offen', emptySub: 'Alles erledigt.', none: 'Noch keine Listen',
    noneSub: 'Sobald Home Assistant die Listen sendet, erscheinen sie hier.', done: 'Erledigt', undo: 'Rückgängig',
    ticked: 'erledigt', unticked: 'wieder offen', pending: 'wird übertragen', stamp: 'Stand', now: 'gerade eben', min: 'vor {n} Min.',
    h: 'vor {n} Std.', day: 'vor {n} Tagen', offline: 'Keine Verbindung – zeige den letzten Stand.', login: 'Bitte neu anmelden',
    loginSub: 'Die Anmeldung ist abgelaufen.', loginBtn: 'Neu laden', err: 'Das hat nicht geklappt – bitte nochmals versuchen.', other: 'Sonstiges',
    design: 'Design', style: 'Stil', cc: 'Kategorie-Farben', ccN: { off: 'Aus', icon: 'Icon', card: 'Karte' }, hide: 'Erledigte ausblenden nach',
    hideN: { 0: 'Sofort', 3: '3 s', 5: '5 s', 10: '10 s', '-1': 'Nie' }, ok: 'Fertig', saved: 'Gilt für dieses Gerät.',
    pairT: 'Gerät koppeln', pairS: 'Gib den 6-stelligen Code ein. Du findest ihn in Home Assistant unter Family Listen → Handy koppeln.',
    pairBtn: 'Koppeln', pairErr: 'Code falsch oder abgelaufen. Erzeuge in Home Assistant einen neuen.', pairRate: 'Zu viele Versuche – bitte kurz warten.',
    pairFull: 'Schon zu viele Geräte gekoppelt. Entferne eines in Home Assistant.', iosT: 'Zuerst auf den Home-Bildschirm',
    ios1: 'Tippe unten auf „Teilen“ → „Zum Home-Bildschirm“.', ios2: 'Öffne die neue App und gib diesen Code ein:',
    iosHere: 'Nur hier im Browser verwenden',
    decoyT: 'Hier gibt’s nichts zu sehen.', decoyS: 'Nur ein leerer Kühlschrank.', decoyTitle: 'Leer' }
    : {
    title: 'Family Lists', refresh: 'Refresh', menu: 'Design & display', empty: 'Nothing left', emptySub: 'All done.', none: 'No lists yet',
    noneSub: 'As soon as Home Assistant sends the lists, they appear here.', done: 'Done', undo: 'Undo',
    ticked: 'done', unticked: 'open again', pending: 'syncing', stamp: 'Updated', now: 'just now', min: '{n} min ago',
    h: '{n} h ago', day: '{n} days ago', offline: 'No connection – showing the last state.', login: 'Please sign in again',
    loginSub: 'Your sign-in has expired.', loginBtn: 'Reload', err: 'That did not work – please try again.', other: 'Other',
    design: 'Design', style: 'Style', cc: 'Category colours', ccN: { off: 'Off', icon: 'Icon', card: 'Card' }, hide: 'Hide done items after',
    hideN: { 0: 'At once', 3: '3 s', 5: '5 s', 10: '10 s', '-1': 'Never' }, ok: 'Done', saved: 'Applies to this device.',
    pairT: 'Pair this device', pairS: 'Enter the 6-digit code. You find it in Home Assistant under Family Lists → Pair phone.',
    pairBtn: 'Pair', pairErr: 'Wrong or expired code. Make a new one in Home Assistant.', pairRate: 'Too many tries – please wait a moment.',
    pairFull: 'Too many devices are paired. Remove one in Home Assistant.', iosT: 'First add it to the Home Screen',
    ios1: 'Tap “Share” → “Add to Home Screen”.', ios2: 'Open the new app and enter this code:',
    iosHere: 'Use only here in the browser',
    decoyT: 'Nothing to see here.', decoyS: 'Just an empty fridge.', decoyTitle: 'Empty' };
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (name, cls) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', cls || 'i'); s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', D.icons[name] || D.icons['mdi:tag-outline']); s.append(p); return s; };
  let data = null; let sel = null; let showDone = false; let loading = false; let offline = false; let loginNeeded = false; let toastTimer = 0;
  const fading = new Map(); // id -> timer: ticked off here, still visible until the delay is over
  let prefs = {}; let dev = ''; let pairNeeded = false; let pairMsg = ''; let iosCode = ''; let decoy = false; let taps = []; let revealed = false;
  try { sel = localStorage.getItem('fl_sel'); prefs = JSON.parse(localStorage.getItem('fl_prefs') || '{}') || {}; dev = localStorage.getItem('fl_dev') || ''; } catch (e) { prefs = {}; }
  if (!/^[A-Za-z0-9_-]{43}$/.test(dev)) dev = '';
  const setDev = (t) => { dev = t; try { if (t) localStorage.setItem('fl_dev', t); else localStorage.removeItem('fl_dev'); } catch (e) { /* private mode */ } };
  const auth = () => (dev ? { 'X-FL-Device': dev } : {});
  // QR code from Home Assistant: https://…/#pair=123456 – the fragment never goes to the server; removed from the address at once.
  let qrCode = '';
  { const m = /^#pair=([0-9]{6})$/.exec(location.hash); if (location.hash) history.replaceState(null, '', location.pathname); if (m) qrCode = m[1]; }
  const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const pick = (v, list, def) => (list.includes(v) ? v : def);
  const theme = () => pick(prefs.theme, D.themes, 'auto');
  const style = () => pick(prefs.style, D.styles, 'standard');
  const cc = () => pick(prefs.cc, D.cc, (data && data.ui && data.ui.cc) || 'icon');
  const hideAfter = () => pick(prefs.hide, D.hide, (data && data.ui && data.ui.hide != null) ? data.ui.hide : 5);
  const savePrefs = () => { try { localStorage.setItem('fl_prefs', JSON.stringify(prefs)); } catch (e) { /* private mode */ } };
  function applyTheme() {
    const c = document.documentElement.classList;
    [...c].filter((x) => /^(t|s|cc)-/.test(x)).forEach((x) => c.remove(x));
    c.add('t-' + theme()); if (style() !== 'standard') c.add('s-' + style()); c.add('cc-' + cc());
  }
  applyTheme();

  document.documentElement.lang = L;
 $('refresh').setAttribute('aria-label', T.refresh);
  $('menu').setAttribute('aria-label', T.menu); $('menu').append(svg('mdi:palette', 'ri'));

  const cur = () => (data && data.lists.find((l) => l.id === sel)) || (data && data.lists[0]) || null;
  const catStyle = (c) => { const base = D.cat[c.k] || D.cat[c.id] || ['mdi:tag-outline', 'grey']; return { icon: base[0], color: D.colors.includes(c.co) ? c.co : base[1] }; };

  function ago(at) {
    const s = Math.max(0, Date.now() / 1000 - at);
    if (s < 90) return T.now;
    if (s < 3600) return T.min.replace('{n}', Math.round(s / 60));
    if (s < 86400) return T.h.replace('{n}', Math.round(s / 3600));
    return T.day.replace('{n}', Math.round(s / 86400));
  }

  async function load() {
    if (loading) return;
    loading = true; $('refresh').classList.add('busy');
    try {
      const res = await fetch('/api/lists', { credentials: 'same-origin', redirect: 'manual', headers: { Accept: 'application/json', ...auth() } });
      const r401 = res.status === 401 ? await res.json().catch(() => ({})) : null;
      if (r401 && r401.error === 'pair') { setDev(''); pairNeeded = true; data = null; decoy = r401.decoy !== false && !qrCode && !revealed; }
      else if (res.type === 'opaqueredirect' || res.status === 401 || res.status === 403) { loginNeeded = true; }
      else if (res.ok) { data = await res.json(); offline = false; loginNeeded = false; pairNeeded = false; document.title = T.title; applyTheme(); }
      else offline = true;
    } catch (e) { offline = true; }
    loading = false; $('refresh').classList.remove('busy');
    render();
  }

  async function send(item, done) {
    try {
      const res = await fetch('/api/check', { method: 'POST', credentials: 'same-origin', redirect: 'manual',
        headers: { 'Content-Type': 'application/json', 'X-FL-App': '1', ...auth() }, body: JSON.stringify({ id: item.id, done }) });
      if (res.status === 401) { setDev(''); pairNeeded = true; }
      if (!res.ok) throw new Error(String(res.status));
      const r = await res.json(); item.d = r.d; item.p = r.p; return true;
    } catch (e) { return false; }
  }

  /** Tap: ticks off at once (sent to Home Assistant); the row stays visible for the chosen delay – tap again = undo. */
  async function toggle(item) {
    const hide = hideAfter();
    if (fading.has(item.id)) {
      clearTimeout(fading.get(item.id).t); fading.delete(item.id);
      item.d = false; item.p = true; render(); announce(item, false);
      if (!(await send(item, false))) showError();
      render(); return;
    }
    const before = item.d;
    item.d = !item.d; item.p = true;
    if (item.d && hide > 0) fading.set(item.id, { start: Date.now(), t: setTimeout(() => { fading.delete(item.id); render(); }, hide * 1000) });
    render(); announce(item, item.d);
    if (item.d && hide === 0) showToast(item);
    if (!(await send(item, item.d))) { if (fading.has(item.id)) clearTimeout(fading.get(item.id).t); fading.delete(item.id); item.d = before; item.p = false; showError(); }
    render();
  }
  function announce(item, done) { $('live').textContent = '„' + item.t + '“ ' + (done ? T.ticked : T.unticked); }
  function showToast(item) {
    const t = $('toast'); clearTimeout(toastTimer);
    $('toast-text').textContent = '„' + item.t + '“ ' + T.ticked;
    const u = $('toast-undo'); u.textContent = T.undo;
    u.onclick = () => { t.hidden = true; toggle(item); };
    t.hidden = false; toastTimer = setTimeout(() => { t.hidden = true; }, 4000);
  }
  function showError() {
    const t = $('toast'); clearTimeout(toastTimer);
    $('toast-text').textContent = T.err; $('toast-undo').textContent = ''; $('toast-undo').onclick = null;
    t.hidden = false; toastTimer = setTimeout(() => { t.hidden = true; }, 4000);
  }

  function itemRow(it) {
    const isFading = fading.has(it.id);
    const b = el('button', 'it' + (it.d ? ' done' : '') + (isFading ? ' fading h' + hideAfter() : ''));
    b.type = 'button'; b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', String(it.d));
    // re-render: continue the flash and the progress bar where they were (CSSOM, allowed by the CSP)
    if (isFading) b.style.setProperty('--el', '-' + (Date.now() - fading.get(it.id).start) + 'ms');
    b.append(el('span', 'dot'), el('span', 'tx', it.t));
    if (it.p && !isFading) { const p = el('span', 'pd'); p.title = T.pending; p.setAttribute('aria-label', T.pending); b.append(p); }
    if (isFading) b.append(el('span', 'prog'));
    b.addEventListener('click', () => toggle(it));
    return b;
  }

  function seg(label, options, current, onPick) {
    const s = el('div', 'seg'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', label);
    options.forEach(([v, lab]) => { const b = el('button', null, lab); b.type = 'button'; b.setAttribute('aria-pressed', String(current === v)); b.addEventListener('click', () => onPick(v)); s.append(b); });
    return s;
  }
  function openMenu() {
    const sh = $('sheet'); sh.replaceChildren(); sh.hidden = false; $('menu').setAttribute('aria-expanded', 'true');
    const p = el('div', 'panel'); p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', T.menu);
    p.append(el('h3', null, T.menu), el('h4', null, T.design));
    const g = el('div', 'tgrid');
    D.themes.forEach((k) => {
      const b = el('button', 'tg'); b.type = 'button'; b.setAttribute('aria-pressed', String(theme() === k));
      const m = el('span', 'mini t-' + k + (style() !== 'standard' ? ' s-' + style() : '')); m.append(el('i', 'a'), el('i'), el('i'));
      b.append(m, el('span', null, D.themeNames[k][L])); b.addEventListener('click', () => { prefs.theme = k; savePrefs(); applyTheme(); openMenu(); }); g.append(b);
    });
    p.append(g, el('h4', null, T.style), seg(T.style, D.styles.map((s) => [s, D.styleNames[s][L]]), style(), (v) => { prefs.style = v; savePrefs(); applyTheme(); openMenu(); }),
      el('h4', null, T.cc), seg(T.cc, D.cc.map((c) => [c, T.ccN[c]]), cc(), (v) => { prefs.cc = v; savePrefs(); applyTheme(); render(); openMenu(); }),
      el('h4', null, T.hide), seg(T.hide, D.hide.map((x) => [x, T.hideN[x]]), hideAfter(), (v) => { prefs.hide = v; savePrefs(); render(); openMenu(); }),
      el('p', 'legend', T.saved));
    const ok = el('button', 'close', T.ok); ok.type = 'button'; ok.addEventListener('click', closeMenu); p.append(ok);
    sh.append(p); ok.focus();
  }
  function closeMenu() { $('sheet').hidden = true; $('sheet').replaceChildren(); $('menu').setAttribute('aria-expanded', 'false'); }

  async function pair(code) {
    pairMsg = '';
    try {
      const res = await fetch('/api/pair', { method: 'POST', credentials: 'same-origin', redirect: 'manual',
        headers: { 'Content-Type': 'application/json', 'X-FL-App': '1' }, body: JSON.stringify({ code }) });
      if (res.ok) { const r = await res.json(); setDev(r.t); pairNeeded = false; iosCode = ''; await load(); return; }
      pairMsg = res.status === 429 ? T.pairRate : res.status === 409 ? T.pairFull : T.pairErr;
    } catch (e) { pairMsg = T.offline; }
    iosCode = ''; render();
  }

  /** Visitors without a paired device see a harmless page. Tapping the fridge 5× within 3 s opens the code field. */
  function decoyScreen(main) {
    document.documentElement.classList.add('decoy'); document.title = T.decoyTitle;
    const box = el('div', 'dec');
    const fridge = el('button', 'fridge', '🧊'); fridge.type = 'button'; fridge.setAttribute('aria-label', T.decoyS);
    fridge.addEventListener('click', () => {
      const now = Date.now(); taps = taps.filter((t) => now - t < 3000); taps.push(now);
      fridge.classList.remove('wob'); void fridge.offsetWidth; fridge.classList.add('wob');
      if (taps.length >= 5) { revealed = true; decoy = false; taps = []; document.documentElement.classList.remove('decoy'); document.title = T.title; render(); }
    });
    box.append(fridge, el('h2', null, T.decoyT), el('p', null, T.decoyS));
    main.append(box);
  }

  function pairScreen(main) {
    const box = el('div', 'pair');
    if (iosCode) { // iPhone Safari: the Home Screen app has its own storage – pair there, not here
      const ol = el('ol'); ol.append(el('li', null, T.ios1), el('li', null, T.ios2));
      const here = el('button', 'linkbtn', T.iosHere); here.type = 'button'; here.addEventListener('click', () => pair(iosCode));
      box.append(el('h2', null, T.iosT), ol, el('div', 'big', iosCode.slice(0, 3) + ' ' + iosCode.slice(3)), here);
      main.append(box); return;
    }
    const inp = el('input'); inp.type = 'text'; inp.inputMode = 'numeric'; inp.autocomplete = 'one-time-code'; inp.maxLength = 6;
    inp.setAttribute('aria-label', T.pairT); inp.placeholder = '000000';
    const btn = el('button', 'reload', T.pairBtn); btn.type = 'button';
    const go = () => { const c = inp.value.replace(/[^0-9]/g, ''); if (c.length === 6) { btn.disabled = true; pair(c); } };
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/[^0-9]/g, '').slice(0, 6); if (inp.value.length === 6) go(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    btn.addEventListener('click', go);
    box.append(el('h2', null, T.pairT), el('p', null, T.pairS), inp, btn, el('p', 'err', pairMsg));
    main.append(box); requestAnimationFrame(() => inp.focus());
  }

  function render() {
    const tabs = $('tabs'); const main = $('main'); const stamp = $('stamp');
    tabs.replaceChildren(); main.replaceChildren();
    stamp.className = 'stamp' + (offline ? ' err' : '');
    stamp.textContent = offline ? T.offline : (data && data.at ? T.stamp + ': ' + ago(data.at) : '');
    if (pairNeeded && decoy && !iosCode) { stamp.textContent = ''; decoyScreen(main); return; }
    document.documentElement.classList.remove('decoy'); $('title').textContent = T.title;
    if (pairNeeded) { stamp.textContent = ''; pairScreen(main); return; }
    if (loginNeeded) {
      const box = el('div', 'empty'); box.append(el('b', null, T.login), el('span', null, T.loginSub));
      const btn = el('button', 'reload', T.loginBtn); btn.type = 'button'; btn.addEventListener('click', () => location.reload());
      box.append(el('br'), btn); main.append(box); return;
    }
    if (!data) return;
    if (!data.lists.length) { const box = el('div', 'empty'); box.append(el('b', null, T.none), el('span', null, T.noneSub)); main.append(box); return; }
    const l = cur(); sel = l.id;
    data.lists.forEach((x) => {
      const b = el('button', 'tab'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(x.id === l.id));
      b.append(el('span', null, x.name), el('span', 'n', String(x.items.filter((i) => !i.d).length)));
      b.addEventListener('click', () => { sel = x.id; try { localStorage.setItem('fl_sel', sel); } catch (e) { /* private mode */ } showDone = false; render(); window.scrollTo(0, 0); });
      tabs.append(b);
      if (x.id === l.id) requestAnimationFrame(() => b.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    });
    const keep = hideAfter() === -1;
    const inPlace = (i) => !i.d || fading.has(i.id) || keep;
    const open = l.items.filter(inPlace); const done = l.items.filter((i) => !inPlace(i));
    const cats = l.cats.length ? l.cats : [{ id: 'other', name: T.other, k: 'other', co: '' }];
    const known = new Set(cats.map((c) => c.id));
    const mode = cc();
    cats.forEach((c) => {
      const its = open.filter((i) => i.c === c.id || (c.id === 'other' && !known.has(i.c)));
      if (!its.length) return;
      const st = catStyle(c);
      const sec = el('section', 'sec cc-' + st.color + (mode === 'card' ? ' tint' : ''));
      if (mode === 'card') sec.append(svg(st.icon, 'wm'));
      const h = el('h2'); const ci = el('span', 'ci'); ci.append(svg(st.icon));
      h.append(ci, el('span', 'nm', c.name), el('em', null, String(its.filter((i) => !i.d).length)));
      sec.append(h); its.forEach((i) => sec.append(itemRow(i))); main.append(sec);
    });
    if (!open.some((i) => !i.d)) { const box = el('div', 'empty'); box.append(el('b', null, T.empty), el('span', null, T.emptySub)); main.append(box); }
    if (l.items.some((i) => i.p && !fading.has(i.id))) { const lg = el('p', 'legend'); lg.append(el('span', 'pd'), el('span', null, T.pending)); main.append(lg); }
    if (done.length) {
      const btn = el('button', 'donebtn', (showDone ? '▾ ' : '▸ ') + T.done + ' (' + done.length + ')'); btn.type = 'button';
      btn.setAttribute('aria-expanded', String(showDone));
      btn.addEventListener('click', () => { showDone = !showDone; render(); });
      main.append(btn);
      if (showDone) { const sec = el('section', 'sec'); done.forEach((i) => sec.append(itemRow(i))); main.append(sec); }
    }
  }

  $('refresh').addEventListener('click', load);
  $('menu').addEventListener('click', openMenu);
  $('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('sheet').hidden) closeMenu(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !pairNeeded) load(); });
  setInterval(() => { if (!document.hidden && !fading.size && !pairNeeded) load(); }, 30000);
  setInterval(() => { if (data && !document.hidden && !fading.size && !pairNeeded) render(); }, 60000);
  if (qrCode && isIos && !standalone) { iosCode = qrCode; pairNeeded = true; render(); }
  else if (qrCode) pair(qrCode);
  else load();
})();
`;

export const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect x="0" y="0" width="512" height="512" rx="112" fill="#121833"/><g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="34"><path d="M86 158 l34 34 62 -70" stroke="#ff3b5c"/><path d="M86 284 l34 34 62 -70" stroke="#ff9a1f"/><circle cx="134" cy="400" r="40" stroke="#22d3ee" stroke-width="28"/><path d="M240 168 H420" stroke="#5d6478"/><path d="M240 294 H420" stroke="#5d6478"/><path d="M240 400 H420" stroke="#ffffff"/></g><path d="M430 40 l9 20 22 2 -17 14 5 22 -19 -12 -19 12 5 -22 -17 -14 22 -2z" fill="#ffd60a"/></svg>`;

export const MANIFEST = JSON.stringify({
  name: 'Family Listen', short_name: 'Family Listen', start_url: '/', scope: '/', display: 'standalone',
  background_color: '#121833', theme_color: '#121833',
  icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
});
