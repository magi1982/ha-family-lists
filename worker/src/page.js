// The web page (mobile first). Served by the Worker with a strict CSP: no inline scripts or styles, no third parties.
// The script builds the page with textContent only – list texts can never become HTML.

export const INDEX_HTML = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#03a9f4">
<meta name="robots" content="noindex, nofollow">
<title>Listen</title>
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon.svg">
<link rel="stylesheet" href="/app.css">
<script src="/app.js" defer></script>
</head>
<body>
<header class="top">
  <h1 id="title">Listen</h1>
  <button id="refresh" class="iconbtn" type="button" aria-label="Aktualisieren"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg></button>
</header>
<div class="tabs-wrap"><nav id="tabs" class="tabs" role="tablist"></nav></div>
<p id="stamp" class="stamp" aria-live="polite"></p>
<main id="main"></main>
<div id="toast" class="toast" role="status" hidden><span id="toast-text"></span><button id="toast-undo" type="button"></button></div>
</body>
</html>
`;

export const APP_CSS = `:root{--bg:#fafafa;--card:#fff;--text:#212121;--muted:#727272;--line:#e0e0e0;--chip:#f1f3f4;--primary:#03a9f4;--on-primary:#fff;--ok:#43a047;--err:#db4437;--pend:#ff9800;
  --font:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif}
@media (prefers-color-scheme:dark){:root{--bg:#111111;--card:#1c1c1c;--text:#e1e1e1;--muted:#9b9b9b;--line:#2f2f2f;--chip:#262626;--primary:#03a9f4;--on-primary:#fff;--ok:#5cb85f}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.35 var(--font);padding-bottom:calc(96px + env(safe-area-inset-bottom))}
button{font:inherit;color:inherit}
.top{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top)) 16px 10px;background:var(--primary);color:var(--on-primary)}
.top h1{flex:1;margin:0;font-size:20px;font-weight:500}
.iconbtn{width:44px;height:44px;border:0;border-radius:22px;background:transparent;cursor:pointer;display:grid;place-items:center}
.iconbtn:active{background:rgba(255,255,255,.2)}
.ri{width:24px;height:24px;display:block}
.busy .ri{animation:sp .8s linear infinite}
@keyframes sp{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.busy .ri{animation-duration:2.4s}}
.tabs-wrap{position:sticky;top:calc(64px + env(safe-area-inset-top));z-index:2;background:var(--bg);border-bottom:1px solid var(--line)}
.tabs{display:flex;gap:8px;overflow-x:auto;padding:10px 16px;scrollbar-width:none;scroll-snap-type:x proximity}
.tabs::-webkit-scrollbar{display:none}
.tab{flex:none;display:flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:22px;border:1px solid var(--line);background:var(--card);cursor:pointer;scroll-snap-align:start;white-space:nowrap}
.tab[aria-selected="true"]{background:var(--primary);border-color:var(--primary);color:var(--on-primary);font-weight:600}
.tab .n{font-size:12px;min-width:22px;padding:1px 7px;border-radius:11px;background:var(--chip);color:var(--text);text-align:center}
.tab[aria-selected="true"] .n{background:rgba(255,255,255,.25);color:var(--on-primary)}
.stamp{max-width:760px;margin:10px auto 0;padding:0 16px;font-size:13px;color:var(--muted);min-height:18px}
.stamp.err{color:var(--err)}
main{max-width:760px;margin:0 auto;padding:8px 12px}
.sec{background:var(--card);border:1px solid var(--line);border-radius:14px;margin:10px 0;overflow:hidden;box-shadow:inset 0 3px 0 var(--primary)}
.sec h2{display:flex;align-items:center;gap:8px;margin:0;padding:14px 14px 6px;font-size:12px;font-weight:600;letter-spacing:.8px;text-transform:uppercase;color:var(--muted)}
.sec h2 span{flex:1}
.it{display:flex;align-items:center;gap:14px;width:100%;min-height:52px;padding:6px 14px;border:0;border-top:1px solid var(--line);background:transparent;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
.sec h2+.it{border-top:0}
.it:active{background:var(--chip)}
.cb{flex:none;width:24px;height:24px;border-radius:50%;border:2px solid var(--muted);display:grid;place-items:center}
.it.done .cb{background:var(--ok);border-color:var(--ok)}
.it.done .cb::after{content:"";width:6px;height:11px;border:solid #fff;border-width:0 2.5px 2.5px 0;transform:translateY(-1px) rotate(45deg)}
.tx{flex:1;font-size:17px;word-break:break-word}
.it.done .tx{color:var(--muted);text-decoration:line-through}
.pd{flex:none;width:10px;height:10px;border-radius:50%;background:var(--pend)}
.donebtn{display:flex;align-items:center;gap:8px;width:100%;min-height:48px;margin-top:6px;padding:0 6px;border:0;background:transparent;color:var(--muted);cursor:pointer;font-size:15px}
.empty{text-align:center;color:var(--muted);padding:48px 16px}
.empty b{display:block;color:var(--text);font-size:18px;margin-bottom:6px}
.reload{margin-top:16px;min-height:48px;padding:0 22px;border-radius:24px;border:0;background:var(--primary);color:var(--on-primary);font-weight:600;cursor:pointer}
.legend{font-size:13px;color:var(--muted);margin:4px 6px;display:flex;align-items:center;gap:8px}
.toast{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:12px;max-width:calc(100vw - 24px);padding:8px 8px 8px 16px;border-radius:12px;background:var(--text);color:var(--bg);box-shadow:0 4px 16px rgba(0,0,0,.25);z-index:5}
.toast[hidden]{display:none}
.toast button{min-height:40px;padding:0 14px;border:0;border-radius:8px;background:transparent;color:var(--primary);font-weight:700;cursor:pointer}
@media (min-width:700px){.tabs{justify-content:center}}
`;

export const APP_JS = `'use strict';
(() => {
  const de = (navigator.language || 'de').toLowerCase().startsWith('de');
  const T = de ? {
    title: 'Listen', refresh: 'Aktualisieren', empty: 'Nichts mehr offen', emptySub: 'Alles erledigt.', none: 'Noch keine Listen',
    noneSub: 'Sobald Home Assistant die Listen sendet, erscheinen sie hier.', done: 'Erledigt', undo: 'Rückgängig',
    ticked: 'abgehakt', unticked: 'wieder offen', pending: 'wird übertragen', stamp: 'Stand', now: 'gerade eben', min: 'vor {n} Min.',
    h: 'vor {n} Std.', day: 'vor {n} Tagen', offline: 'Keine Verbindung – zeige den letzten Stand.', login: 'Bitte neu anmelden',
    loginSub: 'Die Anmeldung ist abgelaufen.', loginBtn: 'Neu laden', err: 'Das hat nicht geklappt – bitte nochmals versuchen.', other: 'Sonstiges' }
    : {
    title: 'Lists', refresh: 'Refresh', empty: 'Nothing left', emptySub: 'All done.', none: 'No lists yet',
    noneSub: 'As soon as Home Assistant sends the lists, they appear here.', done: 'Done', undo: 'Undo',
    ticked: 'ticked off', unticked: 'open again', pending: 'syncing', stamp: 'Updated', now: 'just now', min: '{n} min ago',
    h: '{n} h ago', day: '{n} days ago', offline: 'No connection – showing the last state.', login: 'Please sign in again',
    loginSub: 'Your sign-in has expired.', loginBtn: 'Reload', err: 'That did not work – please try again.', other: 'Other' };
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  let data = null; let sel = null; let showDone = false; let loading = false; let offline = false; let loginNeeded = false; let toastTimer = 0;
  try { sel = localStorage.getItem('fl_sel'); } catch (e) { sel = null; }

  document.documentElement.lang = de ? 'de' : 'en';
  document.title = T.title; $('title').textContent = T.title; $('refresh').setAttribute('aria-label', T.refresh);

  const cur = () => (data && data.lists.find((l) => l.id === sel)) || (data && data.lists[0]) || null;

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
      const res = await fetch('/api/lists', { credentials: 'same-origin', redirect: 'manual', headers: { Accept: 'application/json' } });
      if (res.type === 'opaqueredirect' || res.status === 401 || res.status === 403) { loginNeeded = true; }
      else if (res.ok) { data = await res.json(); offline = false; loginNeeded = false; }
      else offline = true;
    } catch (e) { offline = true; }
    loading = false; $('refresh').classList.remove('busy');
    render();
  }

  async function toggle(item) {
    const before = item.d;
    item.d = !item.d; item.p = true; render();
    showToast(item, before);
    try {
      const res = await fetch('/api/check', { method: 'POST', credentials: 'same-origin', redirect: 'manual',
        headers: { 'Content-Type': 'application/json', 'X-FL-App': '1' }, body: JSON.stringify({ id: item.id, done: item.d }) });
      if (!res.ok) throw new Error(String(res.status));
      const r = await res.json(); item.d = r.d; item.p = r.p; render();
    } catch (e) { item.d = before; item.p = false; render(); showError(); }
  }

  function showToast(item, before) {
    const t = $('toast'); clearTimeout(toastTimer);
    $('toast-text').textContent = '„' + item.t + '“ ' + (before ? T.unticked : T.ticked);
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
    const b = el('button', 'it' + (it.d ? ' done' : ''));
    b.type = 'button'; b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', String(it.d));
    b.append(el('span', 'cb'), el('span', 'tx', it.t));
    if (it.p) { const p = el('span', 'pd'); p.title = T.pending; p.setAttribute('aria-label', T.pending); b.append(p); }
    b.addEventListener('click', () => toggle(it));
    return b;
  }

  function render() {
    const tabs = $('tabs'); const main = $('main'); const stamp = $('stamp');
    tabs.replaceChildren(); main.replaceChildren();
    stamp.className = 'stamp' + (offline ? ' err' : '');
    stamp.textContent = offline ? T.offline : (data && data.at ? T.stamp + ': ' + ago(data.at) : '');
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
    const open = l.items.filter((i) => !i.d); const done = l.items.filter((i) => i.d);
    const cats = l.cats.length ? l.cats : [{ id: 'other', name: T.other }];
    const known = new Set(cats.map((c) => c.id));
    cats.forEach((c) => {
      const its = open.filter((i) => i.c === c.id || (c.id === 'other' && !known.has(i.c)));
      if (!its.length) return;
      const sec = el('section', 'sec'); const h = el('h2'); h.append(el('span', null, c.name), el('em', null, String(its.length)));
      sec.append(h); its.forEach((i) => sec.append(itemRow(i))); main.append(sec);
    });
    if (!open.length) { const box = el('div', 'empty'); box.append(el('b', null, T.empty), el('span', null, T.emptySub)); main.append(box); }
    if (l.items.some((i) => i.p)) { const lg = el('p', 'legend'); lg.append(el('span', 'pd'), el('span', null, T.pending)); main.append(lg); }
    if (done.length) {
      const btn = el('button', 'donebtn', (showDone ? '▾ ' : '▸ ') + T.done + ' (' + done.length + ')'); btn.type = 'button';
      btn.setAttribute('aria-expanded', String(showDone));
      btn.addEventListener('click', () => { showDone = !showDone; render(); });
      main.append(btn);
      if (showDone) { const sec = el('section', 'sec'); done.forEach((i) => sec.append(itemRow(i))); main.append(sec); }
    }
  }

  $('refresh').addEventListener('click', load);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
  setInterval(() => { if (!document.hidden) load(); }, 30000);
  setInterval(() => { if (data && !document.hidden) render(); }, 60000);
  load();
})();
`;

export const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"> <rect x="0" y="0" width="512" height="512" rx="112" fill="#121833"/> <g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="34">  <path d="M86 158 l34 34 62 -70" stroke="#ff3b5c"/>  <path d="M86 284 l34 34 62 -70" stroke="#ff9a1f"/>  <circle cx="134" cy="400" r="40" stroke="#22d3ee" stroke-width="28"/>  <path d="M240 168 H420" stroke="#5d6478"/>  <path d="M240 294 H420" stroke="#5d6478"/>  <path d="M240 400 H420" stroke="#ffffff"/> </g> <path d="M430 40 l9 20 22 2 -17 14 5 22 -19 -12 -19 12 5 -22 -17 -14 22 -2z" fill="#ffd60a"/></svg>`;

export const MANIFEST = JSON.stringify({
  name: 'Listen', short_name: 'Listen', start_url: '/', scope: '/', display: 'standalone',
  background_color: '#121833', theme_color: '#03a9f4',
  icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
});
