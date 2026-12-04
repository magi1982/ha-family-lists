// Family Lists – the one component behind the sidebar panel and the dashboard card.
// <family-lists-view> renders lists, categories, dialogs and (panel only) the settings page.
// Security: the DOM is built with createElement/textContent only – list texts can never become HTML.
// Only the integration's own websocket commands (family_lists/*) and Home Assistant's to-do services are used.
// The version query of this file (…/family-lists-view.js?v=0.3.0) is passed on, so an update never mixes old and new files.
const V = (/^\?v=\d{1,3}\.\d{1,3}\.\d{1,3}$/.exec(new URL(import.meta.url).search) || [''])[0]; // only ?v=x.y.z, nothing else
// eslint-disable-next-line no-unsanitized/method -- fixed relative path + validated version query (V)
const { ICON, MAXC, TXT, ago, cardConfig, fmt, groupItems, moveList, pickList, visibleLists } = await import(`./family-lists-logic.js${V}`);

const SAFE_ATTR = /^(class|id|role|title|icon|type|placeholder|value|maxlength|enterkeyhint|tabindex|disabled|for|name|autocomplete|inputmode|aria-[a-z]+|data-[a-z-]+)$/;

/** h('div', {class: 'x', onclick: fn}, 'text', child) – strings become text nodes, never HTML. */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.entries(v).forEach(([p, val]) => el.style.setProperty(p, String(val)));
    else if (k === 'value') el.value = String(v);
    else if (SAFE_ATTR.test(k)) el.setAttribute(k, v === true ? '' : String(v));
  }
  const add = (c) => {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(add); return; }
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  kids.forEach(add);
  return el;
}
const icon = (name) => h('ha-icon', { icon: ICON(name) });

const CSS = `
:host{display:block;
  --pri:var(--primary-color,#03a9f4);--bg:var(--primary-background-color,#fafafa);--card:var(--card-background-color,#fff);
  --text:var(--primary-text-color,#212121);--sec:var(--secondary-text-color,#727272);--div:var(--divider-color,rgba(0,0,0,.12));
  --chip:var(--secondary-background-color,#f2f2f2);--ok:var(--success-color,#43a047);--err:var(--error-color,#db4437);--warn:var(--warning-color,#ffa000);
  --row:54px;--chiph:40px;--gap:12px;--pad:16px;--fs:15px;
  color:var(--text);font-family:var(--ha-font-family-body,Roboto,-apple-system,"Segoe UI",sans-serif);font-size:14px;line-height:1.45}
:host([mode=card]){--row:60px;--chiph:48px;--fs:17px;height:100%}
:host([mode=card][compact]){--row:48px;--chiph:44px;--gap:8px;--pad:12px;--fs:15px}
*{box-sizing:border-box}
button{font:inherit;color:inherit}
ha-icon{--mdc-icon-size:20px;display:inline-flex}
.wrap{display:flex;flex-direction:column;height:100%;min-height:0;min-width:0;container-type:inline-size}
.bar{position:sticky;top:0;z-index:4;display:flex;align-items:center;gap:4px;height:var(--header-height,56px);padding:0 8px 0 4px;
  background:var(--app-header-background-color,var(--pri));color:var(--app-header-text-color,#fff);border-bottom:var(--app-header-border-bottom,none);flex:none}
.bar h1{margin:0 0 0 12px;font-size:20px;font-weight:400;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.menu{display:flex}
.hb{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border:0;border-radius:50%;background:transparent;color:inherit;cursor:pointer}
.pill{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,255,255,.4);background:transparent;color:inherit;font-size:12px;cursor:pointer;white-space:nowrap}
.pill.error{background:var(--err);border-color:var(--err);color:#fff}
.pill ha-icon{--mdc-icon-size:16px}
.top .pill{border-color:var(--div);color:var(--sec);min-height:var(--chiph);font-size:13px;padding:0 14px}
.top .pill.ok{color:var(--ok)}.top .pill.error{color:#fff}
.page{max-width:1150px;width:100%;margin:0 auto;padding:var(--pad)}
:host([mode=card]) .page{max-width:none;padding:var(--pad) var(--pad) calc(var(--pad) + 8px)}
.scroll{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.top{display:flex;align-items:flex-start;gap:8px;flex:none;padding:var(--pad) var(--pad) 0}
.top .chips{flex:1;margin:0}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 var(--gap)}
.ch{display:inline-flex;align-items:center;gap:6px;min-height:var(--chiph);max-width:100%;padding:4px 8px 4px 12px;border-radius:999px;border:1px solid var(--div);background:var(--card);color:var(--text);font-size:14px;cursor:pointer;-webkit-tap-highlight-color:transparent}
:host([mode=card]) .ch{font-size:15px;padding:4px 10px 4px 16px}
.ch .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:240px}
.ch em{font-style:normal;font-size:12px;min-width:22px;padding:1px 7px;border-radius:999px;background:var(--chip);color:var(--sec);text-align:center}
.ch.on{border-color:var(--pri);background:color-mix(in srgb,var(--pri) 14%,var(--card));color:var(--pri);font-weight:500}
.ch.on em{background:var(--pri);color:#fff}
.ch ha-icon{--mdc-icon-size:18px}
.card{background:var(--card);border-radius:var(--ha-card-border-radius,12px);border:var(--ha-card-border-width,1px) solid var(--ha-card-border-color,var(--div));box-shadow:var(--ha-card-box-shadow,none);padding:var(--pad);margin:0 0 var(--gap);min-width:0}
.chead{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.ci{width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none;background:color-mix(in srgb,var(--c,var(--pri)) 16%,transparent);color:var(--c,var(--pri))}
.ci ha-icon{--mdc-icon-size:18px}
.ct{flex:1 1 160px;min-width:0}
.chead h3{margin:0;font-size:16px;font-weight:500;line-height:1.3;overflow-wrap:anywhere}
.chead small{display:block;font-size:12px;color:var(--sec)}
.acts{display:flex;gap:8px;flex-wrap:wrap}
.desc{margin:4px 0 0 44px;font-size:12px;color:var(--sec)}
.b{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;padding:6px 14px;border-radius:999px;border:1px solid var(--div);background:var(--card);color:var(--text);font-size:14px;font-weight:500;cursor:pointer;white-space:nowrap;max-width:100%}
:host([mode=card]) .b{min-height:44px;padding:6px 18px}
.b:hover{border-color:var(--pri)}.b:focus-visible,.ch:focus-visible,.ib:focus-visible,.it:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.b.p{background:var(--pri);border-color:var(--pri);color:#fff}
.b.ghost{border-color:transparent;background:transparent;color:var(--pri);padding-left:8px}
.b[disabled]{opacity:.5;cursor:default}
.b ha-icon{--mdc-icon-size:18px}
.addr{display:flex;gap:8px;margin-top:12px}
.inp{flex:1;min-width:0;height:44px;border-radius:10px;border:1px solid var(--div);background:var(--bg);color:var(--text);font:inherit;font-size:16px;padding:0 14px;outline:none}
:host([mode=card]) .inp{height:52px;font-size:17px}
.inp:focus{border-color:var(--pri)}
.addb{flex:none;width:48px;height:44px;border-radius:10px;border:0;background:var(--pri);color:#fff;cursor:pointer}
:host([mode=card]) .addb{width:60px;height:52px}
.grid{display:grid;gap:var(--gap);grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr));align-items:start}
.grid.c1{grid-template-columns:1fr}.grid.c2{grid-template-columns:repeat(2,minmax(0,1fr))}.grid.c3{grid-template-columns:repeat(3,minmax(0,1fr))}
.grid .card{margin:0}
.lgroup{display:flex;flex-direction:column;border-radius:14px;background:var(--chip);border:1px solid var(--div);margin:12px 0 0;overflow:hidden}
.lrow{display:flex;align-items:center;gap:12px;min-height:var(--row);padding:8px 12px;border-top:1px solid var(--div);min-width:0;flex-wrap:wrap}
.lrow:first-child{border-top:0}
.lic{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;flex:none;background:color-mix(in srgb,var(--c,var(--sec)) 16%,transparent);color:var(--c,var(--sec))}
.lic ha-icon{--mdc-icon-size:18px}
.ltx{flex:1 1 140px;min-width:0;display:flex;flex-direction:column;gap:2px}
.ltx b{font-weight:600;font-size:14px;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ltx small{font-size:12px;line-height:1.35;color:var(--sec);overflow-wrap:anywhere}
.lend{margin-left:auto;flex:0 1 auto;max-width:100%;display:flex;align-items:center;gap:6px}
.it{cursor:pointer;-webkit-tap-highlight-color:transparent;flex-wrap:nowrap;user-select:none}
.it:hover{background:color-mix(in srgb,var(--pri) 6%,transparent)}
.it:active{background:color-mix(in srgb,var(--pri) 12%,transparent)}
.cb{width:24px;height:24px;border-radius:50%;border:2px solid var(--sec);flex:none;display:flex;align-items:center;justify-content:center}
:host([mode=card]) .cb{width:28px;height:28px}
.it.done .cb{background:var(--ok);border-color:var(--ok)}
.it.done .cb::after{content:"";width:6px;height:11px;border:solid #fff;border-width:0 2.5px 2.5px 0;transform:translateY(-1px) rotate(45deg)}
.tx{flex:1;min-width:0;font-size:var(--fs);line-height:1.3;overflow-wrap:anywhere}
.it.done .tx{color:var(--sec);text-decoration:line-through}
.ib{width:44px;height:44px;flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:10px;border:1px solid transparent;background:transparent;color:var(--sec);cursor:pointer}
.ib:hover{border-color:var(--div);color:var(--text)}
.ib[disabled]{opacity:.3;cursor:default}
.sect{margin:16px 2px 4px;font:700 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--sec)}
.mseg{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;padding:4px;border-radius:14px;background:var(--bg);min-width:228px}
.mseg button{min-height:34px;border:0;border-radius:10px;background:transparent;color:var(--sec);font-size:13px;padding:0 8px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mseg button[aria-pressed="true"]{background:var(--card);color:var(--text);box-shadow:0 2px 8px rgba(0,0,0,.15);font-weight:500}
.mseg button[aria-pressed="true"].web{color:var(--pri)}
.mseg.n4{min-width:200px}
.ord{display:flex;gap:2px;flex:none}
.hint{margin:8px 2px 0;font-size:12px;color:var(--sec)}
.note{margin:12px 0 0;padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--pri) 10%,var(--card));color:var(--text);font-size:12px}
.empty{text-align:center;color:var(--sec);padding:32px 12px}
.empty>ha-icon{--mdc-icon-size:48px;color:var(--pri);margin-bottom:8px}
.empty b{display:block;color:var(--text);font-size:16px;font-weight:500;margin-bottom:4px}
.empty .b{margin-top:16px}
.ld{width:24px;height:24px;margin:24px auto;border-radius:50%;border:3px solid var(--div);border-top-color:var(--pri);animation:sp .8s linear infinite}
.b .ld{width:16px;height:16px;margin:0;border-width:2px}
@keyframes sp{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.ld{animation-duration:2.4s}}
.dhead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dhead .b.ghost{color:var(--sec)}
.sp{flex:1}
.msg{position:fixed;left:50%;transform:translateX(-50%);bottom:24px;z-index:9;max-width:calc(100vw - 32px);padding:10px 16px;border-radius:12px;background:var(--text);color:var(--bg);font-size:14px;box-shadow:0 4px 16px rgba(0,0,0,.25)}
.msg.e{background:var(--err);color:#fff}
.ov{position:fixed;inset:0;z-index:8;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}
.dlg{width:min(640px,100%);max-height:85vh;overflow:auto;background:var(--card);color:var(--text);border-radius:16px 16px 0 0;padding:16px}
@media (min-width:700px){.ov{align-items:flex-start;padding-top:80px}.dlg{border-radius:16px}}
.dlg h3{margin:0 0 4px;font-size:16px;font-weight:500;overflow-wrap:anywhere}
.dlg .sub{font-size:12px;color:var(--sec);margin-bottom:12px;overflow-wrap:anywhere}
.opts{display:flex;flex-wrap:wrap;gap:8px}
.er{display:flex;align-items:center;gap:6px;margin-bottom:8px}
.er .inp{height:44px;font-size:15px}
.ea{display:flex;gap:8px;margin-top:16px;align-items:center;flex-wrap:wrap}
@container (max-width:600px){
  .top .pill span{display:none}.top .pill{padding:0 12px}
  .grid.c2,.grid.c3{grid-template-columns:1fr}.chead .acts{width:100%}.chead .acts .b{flex:1}.ch .nm{max-width:160px}
}
@media (max-width:600px){
  .page{padding:12px}.grid,.grid.c2,.grid.c3{grid-template-columns:1fr}.chead .acts{width:100%}.chead .acts .b{flex:1}
  .lend.wide{order:3;width:100%;margin-left:0}.lend.wide .mseg{flex:1;min-width:0}.ord{order:2;margin-left:auto}.ltx{flex-basis:0}
  .ch .nm{max-width:200px}.desc{margin-left:0}
}`;

class FamilyListsView extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._cfg = cardConfig({});
    this._panel = false;
    this._view = 'lists';
    this._key = 'family_lists_sel';
  }

  /** {panel: true} for the sidebar panel, else card options (see cardConfig). */
  setConfig(cfg, panel = false) {
    this._panel = !!panel;
    this._cfg = cardConfig(cfg);
    this._key = this._panel ? 'family_lists_sel' : `family_lists_card_sel${this._cfg.list ? '_' + this._cfg.list : ''}`;
    try { this._sel = localStorage.getItem(this._key) || null; } catch (e) { this._sel = null; }
    this.setAttribute('mode', this._panel ? 'panel' : 'card');
    this.toggleAttribute('compact', !this._panel && this._cfg.compact);
    if (this._snap) { this._resubItems(); this._render(); }
  }

  set hass(h) { const first = !this._hass; this._hass = h; if (this._menu) this._menu.hass = h; if (first) this._connect(); }
  set narrow(n) { this._narrow = n; if (this._menu) this._menu.narrow = n; }
  connectedCallback() { if (this._hass && !this._snapSub) this._connect(); }
  disconnectedCallback() { this._unsubSnap(); this._unsubItems(); }

  get T() { return TXT[(this._snap && this._snap.lang) === 'en' ? 'en' : 'de']; }
  _lists() { return visibleLists((this._snap && this._snap.lists) || [], this._panel ? null : this._cfg); }
  _cur() { return pickList(this._lists(), this._sel, this._panel ? '' : this._cfg.start_list); }
  _set() { return this._pendingSet || (this._snap && this._snap.settings) || { lists: [], max_categories: 10 }; }
  _admin() { return !!(this._snap && this._snap.admin); }

  // ------------------------------------------------------------------ data
  _connect() {
    if (!this._hass || this._snapSub || !this.isConnected) return;
    this._snapSub = this._hass.connection.subscribeMessage((m) => {
      this._snap = m; this._pendingSet = null; this._checkOpt(); this._resubItems(); this._render();
    }, { type: 'family_lists/subscribe' }).catch((e) => { this._fatal = (e && e.message) || String(e); this._render(); });
    this._render();
  }
  _unsubSnap() { if (this._snapSub) { this._snapSub.then((u) => u && u()).catch(() => {}); this._snapSub = null; } }
  _unsubItems() { if (this._itemSub) { this._itemSub.then((u) => u && u()).catch(() => {}); this._itemSub = null; this._itemEnt = null; } }
  _resubItems() {
    const l = this._cur(); if (!this._hass || !l) { this._unsubItems(); return; }
    if (this._itemEnt === l.id) return;
    this._unsubItems(); this._items = null; this._err = null; this._itemEnt = l.id;
    this._itemSub = this._hass.connection.subscribeMessage((m) => { this._items = m.items || []; this._render(); },
      { type: 'todo/item/subscribe', entity_id: l.id }).catch((e) => { this._err = (e && e.message) || String(e); this._render(); });
  }
  _checkOpt() {
    const p = this._pend; if (!p) return;
    ((this._snap && this._snap.lists) || []).forEach((x) => {
      const w = p[x.id]; if (!w) return;
      const r = x.opt_result;
      const fin = !x.busy && r && r.at && r.at !== w.prev;
      if (!fin && Date.now() - w.t < 120000) return;
      delete p[x.id];
      if (!fin) return;
      if (!r.ok) { this._flash(this.T.err + this.T.slow, true); return; }
      const parts = [];
      if (r.created && r.created.length) parts.push(fmt(this.T.created, { x: r.created.join(', ') }));
      if (r.removed && r.removed.length) parts.push(fmt(this.T.removed, { x: r.removed.join(', ') }));
      this._flash(parts.join(' · ') || this.T.nothing);
    });
  }
  _flash(msg, err) { this._msg = msg; this._msgErr = !!err; this._render(); clearTimeout(this._mt); this._mt = setTimeout(() => { this._msg = ''; this._render(); }, 3500); }
  _fail(e) { this._flash(this.T.err + ((e && e.message) || e), true); }
  _svc(service, data) { const l = this._cur(); return this._hass.callService('todo', service, data, { entity_id: l.id }).catch((e) => this._fail(e)); }
  _ws(type, data) { return this._hass.connection.sendMessagePromise({ type, ...data }); }
  _nav(path) { history.pushState(null, '', path); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }

  // ------------------------------------------------------------------ actions
  _select(id) { this._sel = id; try { localStorage.setItem(this._key, id); } catch (e) { /* private mode */ } this._move = null; this._showDone = false; this._resubItems(); this._render(); }
  _add() {
    const v = (this._draft || '').trim(); if (!v || !this._cur()) return;
    this._draft = ''; this._svc('add_item', { item: v.slice(0, 255) }); this._render();
  }
  _toggle(item) { this._svc('update_item', { item: item.uid, status: item.status === 'completed' ? 'needs_action' : 'completed' }); }
  _assign(l, cat) {
    const item = this._move; this._move = null; this._render();
    this._ws('family_lists/assign', { list_id: l.id, item, category_id: cat.id }).then(() => this._flash(fmt(this.T.learned, { i: item, c: cat.name }))).catch((e) => this._fail(e));
  }
  _optimize(l) {
    this._pend = this._pend || {};
    if (l.busy || this._pend[l.id]) return;
    this._pend[l.id] = { prev: (l.opt_result && l.opt_result.at) || '', t: Date.now() }; this._render();
    this._ws('family_lists/optimize', { list_id: l.id }).catch((e) => { delete this._pend[l.id]; this._fail(e); });
  }
  _saveCats(l) {
    const list = this._edit.filter((c) => (c.name || '').trim()).map((c) => ({ id: c.id, name: c.name.trim().slice(0, 40), icon: ICON(c.icon) }));
    this._edit = null; this._render();
    this._ws('family_lists/categories', { list_id: l.id, categories: list }).catch((e) => this._fail(e));
  }
  _saveSettings(next) {
    this._pendingSet = next; this._render();
    const modes = {}; next.lists.forEach((r) => { modes[r.id] = r.mode; });
    this._ws('family_lists/settings', { modes, order: next.lists.map((r) => r.id), max_categories: next.max_categories })
      .catch((e) => { this._pendingSet = null; this._fail(e); });
  }
  _go(view) { this._view = view; this._move = null; this._edit = null; this._render(); const s = this.shadowRoot.querySelector('.scroll'); if (s) s.scrollTop = 0; window.scrollTo(0, 0); }

  // ------------------------------------------------------------------ building blocks
  _syncPill() {
    const T = this.T; const sync = (this._snap && this._snap.sync) || { state: 'off' };
    if (sync.state === 'off' || (!this._panel && !this._cfg.show_sync_status)) return null;
    return h('button', { class: `pill ${sync.state}`, title: T.syncnow, 'aria-label': T.syncnow, onclick: () => this._ws('family_lists/sync_now', {}).catch((e) => this._fail(e)) },
      icon(sync.state === 'error' ? 'mdi:cloud-alert' : 'mdi:cloud-check-outline'), h('span', null, T.sync[sync.state] || ''));
  }
  _chips(ls, l) {
    const openN = (x) => (x.id === l.id && this._items ? this._items.filter((i) => i.status === 'needs_action').length : x.open);
    return h('div', { class: 'chips', role: 'tablist' }, ls.map((x) => {
      const n = openN(x);
      return h('button', { class: `ch${x.id === l.id ? ' on' : ''}`, role: 'tab', 'aria-selected': String(x.id === l.id), title: x.name, onclick: () => this._select(x.id) },
        icon(x.icon), h('span', { class: 'nm' }, x.name), n != null ? h('em', null, String(n)) : null);
    }));
  }
  _row(i) {
    const T = this.T; const done = i.status === 'completed';
    const row = h('div', { class: `lrow it${done ? ' done' : ''}`, role: 'checkbox', 'aria-checked': String(done), tabindex: '0',
      onclick: () => { row.classList.toggle('done'); this._toggle(i); },
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._toggle(i); } } },
    h('span', { class: 'cb' }), h('span', { class: 'tx' }, i.summary));
    if (!done) row.append(h('button', { class: 'ib', title: T.move, 'aria-label': T.move, onclick: (e) => { e.stopPropagation(); this._move = i.summary; this._render(); } }, icon('mdi:swap-horizontal')));
    return row;
  }
  _cardHead(ic, title, sub, color, acts) {
    return h('div', { class: 'chead' }, h('span', { class: 'ci', style: color ? { '--c': color } : null }, icon(ic)),
      h('div', { class: 'ct' }, h('h3', null, title), sub != null ? h('small', null, sub) : null), acts || null);
  }
  _empty(ic, title, sub, btn) {
    return h('div', { class: 'card empty' }, icon(ic), h('b', null, title), sub ? h('span', null, sub) : null, btn ? h('div', null, btn) : null);
  }

  // ------------------------------------------------------------------ views
  _listsBody() {
    const T = this.T; const cfg = this._cfg; const card = !this._panel; const ls = this._lists(); const l = this._cur();
    if (!ls.length) {
      if (card && cfg.list) return [this._empty('mdi:eye-off-outline', T.nolists, T.listOff)];
      const btn = this._panel && this._admin() ? h('button', { class: 'b p', onclick: () => this._go('settings') }, icon('mdi:cog'), T.toSettings) : null;
      return [this._empty('mdi:format-list-checks', T.nolists, this._admin() ? T.nolistsSub : T.nolistsUser, btn)];
    }
    const out = [];
    const { pending, sections, open, done } = this._items ? groupItems(l, this._items) : { pending: [], sections: [], open: [], done: [] };
    const optBusy = !!(l.busy || (this._pend && this._pend[l.id]));
    const tools = !card || cfg.show_tools;
    const showAdd = !card || cfg.show_add;
    const head = h('div', { class: 'card' }, this._cardHead(l.icon, l.name, this._items ? fmt(T.open, { n: open.length }) : '', null,
      tools ? h('div', { class: 'acts' },
        h('button', { class: 'b', onclick: () => { this._edit = l.categories.map((c) => ({ ...c })); this._render(); } }, icon('mdi:shape-outline'), T.cats),
        h('button', { class: 'b', disabled: optBusy, 'aria-busy': optBusy ? 'true' : null, onclick: () => this._optimize(l) }, optBusy ? h('span', { class: 'ld' }) : icon('mdi:auto-fix'), T.optimize)) : null));
    if (showAdd) {
      const inp = h('input', { class: 'inp', 'data-key': 'add', placeholder: T.add, 'aria-label': T.add, value: this._draft || '', maxlength: '255', enterkeyhint: 'done',
        oninput: (e) => { this._draft = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') this._add(); } });
      head.append(h('div', { class: 'addr' }, inp, h('button', { class: 'addb', title: T.addb, 'aria-label': T.addb, onclick: () => this._add() }, icon('mdi:plus'))));
    }
    if (tools || showAdd || this._panel) out.push(head);
    if (this._err || !l.available) { out.push(this._empty('mdi:cloud-off-outline', T.unavailable, this._err)); return out; }
    if (!this._items) { out.push(h('div', { class: 'ld' })); return out; }
    const sec = (ic, name, items, color) => h('div', { class: 'card' }, this._cardHead(ic, name, String(items.length), color), h('div', { class: 'lgroup' }, items.map((i) => this._row(i))));
    const cards = [];
    if (pending.length) cards.push(sec('mdi:timer-sand', T.sorting, pending, 'var(--warn)'));
    sections.forEach((s) => cards.push(sec(s.icon, s.name, s.items, 'var(--pri)')));
    const cols = card && cfg.columns !== 'auto' ? ` c${cfg.columns}` : '';
    out.push(cards.length ? h('div', { class: `grid${cols}` }, cards) : this._empty('mdi:check-all', showAdd ? T.emptyAdd : T.empty));
    if (done.length && (!card || cfg.show_done)) {
      out.push(h('div', { class: 'card', style: { 'margin-top': 'var(--gap)' } },
        h('div', { class: 'dhead' },
          h('button', { class: 'b ghost', 'aria-expanded': String(!!this._showDone), onclick: () => { this._showDone = !this._showDone; this._render(); } }, icon(this._showDone ? 'mdi:chevron-up' : 'mdi:chevron-down'), `${T.done} (${done.length})`),
          h('span', { class: 'sp' }),
          h('button', { class: 'b', onclick: () => this._hass.callService('todo', 'remove_completed_items', {}, { entity_id: l.id }).catch((e) => this._fail(e)) }, icon('mdi:broom'), T.clear)),
        this._showDone ? h('div', { class: 'lgroup' }, done.map((i) => this._row(i))) : null));
    }
    return out;
  }

  _settingsBody() {
    const T = this.T; const s = this._set(); const sync = (this._snap && this._snap.sync) || { state: 'off' };
    const q = (this._q || '').trim().toLowerCase(); const match = (r) => !q || r.name.toLowerCase().includes(q);
    const shown = s.lists.filter((r) => r.mode !== 'off'); const off = s.lists.filter((r) => r.mode === 'off');
    const setMode = (r, m) => this._saveSettings({ ...s, lists: s.lists.map((x) => (x.id === r.id ? { ...x, mode: m } : x)) });
    const row = (r, i, arr) => {
      const meta = [r.open != null ? fmt(T.open, { n: r.open }) : '', r.managed ? T.managed : ''].filter(Boolean).join(' · ');
      const color = r.mode === 'web' ? 'var(--pri)' : r.mode === 'ha' ? 'var(--ok)' : 'var(--sec)';
      const seg = h('div', { class: 'mseg', role: 'group', 'aria-label': r.name }, [['off', T.mOff], ['ha', T.mHa], ['web', T.mWeb]].map(([m, lab]) =>
        h('button', { class: m, 'aria-pressed': String(r.mode === m), onclick: () => setMode(r, m) }, lab)));
      const ord = r.mode === 'off' ? null : h('div', { class: 'ord' },
        h('button', { class: 'ib', title: T.up, 'aria-label': T.up, disabled: i === 0, onclick: () => this._saveSettings({ ...s, lists: moveList(s.lists, r.id, -1) }) }, icon('mdi:arrow-up')),
        h('button', { class: 'ib', title: T.down, 'aria-label': T.down, disabled: i === arr.length - 1, onclick: () => this._saveSettings({ ...s, lists: moveList(s.lists, r.id, 1) }) }, icon('mdi:arrow-down')));
      return h('div', { class: 'lrow' }, h('span', { class: 'lic', style: { '--c': color } }, icon(r.icon)),
        h('div', { class: 'ltx' }, h('b', { title: r.name }, r.name), meta ? h('small', null, meta) : null), h('div', { class: 'lend wide' }, seg), ord);
    };
    const group = (label, arr) => (arr.some(match) ? [h('div', { class: 'sect' }, `${label} (${arr.length})`), h('div', { class: 'lgroup' }, arr.map((r, i) => (match(r) ? row(r, i, arr) : null)))] : null);
    const head = (ic, title, desc) => [this._cardHead(ic, title, null), h('div', { class: 'desc' }, desc)];
    const syncC = sync.state === 'ok' ? 'var(--ok)' : sync.state === 'error' ? 'var(--err)' : 'var(--sec)';
    const syncMeta = sync.state === 'off' ? '' : (sync.state === 'error' && sync.last_error ? fmt(T.code, { x: sync.last_error }) + ' · ' : '') + fmt(T.last, { x: ago(sync.last_success, T) });
    const search = s.lists.length > 8 ? h('div', { class: 'addr' }, h('input', { class: 'inp', type: 'search', 'data-key': 'search', placeholder: T.search, 'aria-label': T.search, value: this._q || '',
      oninput: (e) => { this._q = e.target.value; this._render(); } })) : null;
    return [
      h('div', { style: { margin: '0 0 12px' } }, h('button', { class: 'b ghost', onclick: () => this._go('lists') }, icon('mdi:arrow-left'), T.back)),
      h('div', { class: 'card' }, head('mdi:format-list-checks', T.sListsT, T.sListsD), search, group(T.shown, shown), group(T.hidden, off),
        h('p', { class: 'hint' }, T.mHint), s.web_ready ? null : h('p', { class: 'note' }, T.webNotReady)),
      h('div', { class: 'card' }, head('mdi:shape-outline', T.sCatsT, T.sCatsD), h('div', { class: 'lgroup' }, h('div', { class: 'lrow' },
        h('span', { class: 'lic', style: { '--c': 'var(--pri)' } }, icon('mdi:format-list-numbered')), h('div', { class: 'ltx' }, h('b', null, T.maxT), h('small', null, T.maxD)),
        h('div', { class: 'lend wide' }, h('div', { class: 'mseg n4', role: 'group', 'aria-label': T.maxT }, MAXC.map((n) =>
          h('button', { 'aria-pressed': String(s.max_categories === n), onclick: () => this._saveSettings({ ...s, max_categories: n }) }, String(n)))))))),
      h('div', { class: 'card' }, head('mdi:web', T.sWebT, T.sWebD), h('div', { class: 'lgroup' },
        h('div', { class: 'lrow' }, h('span', { class: 'lic', style: { '--c': syncC } }, icon(sync.state === 'error' ? 'mdi:cloud-alert' : sync.state === 'off' ? 'mdi:cloud-off-outline' : 'mdi:cloud-check-outline')),
          h('div', { class: 'ltx' }, h('b', null, `${T.webState}: ${T.st[sync.state] || sync.state}`), syncMeta ? h('small', null, syncMeta) : null),
          h('div', { class: 'lend' }, h('button', { class: 'b', disabled: sync.state === 'off', onclick: () => this._ws('family_lists/sync_now', {}).catch((e) => this._fail(e)) }, icon('mdi:sync'), T.syncnow))),
        h('div', { class: 'lrow' }, h('span', { class: 'lic', style: { '--c': 'var(--pri)' } }, icon('mdi:key-chain-variant')),
          h('div', { class: 'ltx' }, h('b', null, T.connT), h('small', null, T.connD)),
          h('div', { class: 'lend' }, h('button', { class: 'b', onclick: () => this._nav('/config/integrations/integration/family_lists') }, icon('mdi:open-in-app'), T.openInt))))),
    ];
  }

  _dialog() {
    const T = this.T; const l = this._cur(); if (!l || this._view !== 'lists') return null;
    const close = (e) => { if (e.target === e.currentTarget) { this._move = null; this._edit = null; this._render(); } };
    const cancel = () => { this._move = null; this._edit = null; this._render(); };
    if (this._move) {
      return h('div', { class: 'ov', onclick: close }, h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true' },
        h('h3', null, T.move), h('div', { class: 'sub' }, this._move),
        h('div', { class: 'opts' }, l.categories.map((c) => h('button', { class: `ch${l.map[this._move] === c.id ? ' on' : ''}`, onclick: () => this._assign(l, c) }, icon(c.icon), h('span', { class: 'nm' }, c.name)))),
        h('div', { class: 'ea' }, h('span', { class: 'sp' }), h('button', { class: 'b', onclick: cancel }, T.cancel))));
    }
    const ed = this._edit; if (!ed) return null;
    const others = ed.filter((c) => c.id !== 'other'); const oth = ed.find((c) => c.id === 'other');
    const reorder = (i, j) => { if (j < 0 || j >= others.length) return; [others[i], others[j]] = [others[j], others[i]]; this._edit = [...others, ...(oth ? [oth] : [])]; this._render(); };
    const nameInput = (c) => h('input', { class: 'inp', value: c.name, maxlength: '40', 'aria-label': T.name, oninput: (e) => { c.name = e.target.value; } });
    return h('div', { class: 'ov', onclick: close }, h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true' },
      h('h3', null, T.edit), h('div', { class: 'sub' }, `${l.name} · ${fmt(T.limit, { n: ed.length, m: l.max_categories })}`),
      others.map((c, i) => h('div', { class: 'er' }, h('span', { class: 'lic', style: { '--c': 'var(--pri)' } }, icon(c.icon)), nameInput(c),
        h('button', { class: 'ib', 'aria-label': T.up, disabled: i === 0, onclick: () => reorder(i, i - 1) }, icon('mdi:arrow-up')),
        h('button', { class: 'ib', 'aria-label': T.down, disabled: i === others.length - 1, onclick: () => reorder(i, i + 1) }, icon('mdi:arrow-down')),
        h('button', { class: 'ib', 'aria-label': T.del, onclick: () => { this._edit = ed.filter((x) => x !== c); this._render(); } }, icon('mdi:delete-outline')))),
      oth ? h('div', { class: 'er' }, h('span', { class: 'lic' }, icon(oth.icon)), nameInput(oth), h('span', { class: 'hint', style: { margin: '0' } }, T.other)) : null,
      h('div', { class: 'ea' },
        ed.length < l.max_categories ? h('button', { class: 'b', onclick: () => { this._edit = [...others, { id: null, name: '', icon: 'mdi:tag-outline' }, ...(oth ? [oth] : [])]; this._render(); } }, icon('mdi:plus'), T.newcat) : null,
        h('span', { class: 'sp' }), h('button', { class: 'b', onclick: cancel }, T.cancel), h('button', { class: 'b p', onclick: () => this._saveCats(l) }, T.save))));
  }

  _render() {
    const root = this.shadowRoot; const T = this.T; const card = !this._panel;
    const active = root.activeElement; const focusKey = active && active.dataset ? active.dataset.key : null;
    const scrollEl = root.querySelector('.scroll'); const scrollTop = scrollEl ? scrollEl.scrollTop : 0;
    let body;
    if (this._fatal) body = [this._empty('mdi:alert-circle-outline', T.loadErr, this._fatal)];
    else if (!this._snap) body = [h('div', { class: 'ld' })];
    else if (this._panel && this._view === 'settings' && this._admin()) body = this._settingsBody();
    else body = this._listsBody();

    const style = h('style'); style.textContent = CSS;
    const parts = [style];
    if (this._panel) {
      const gear = this._admin() && this._view !== 'settings' ? h('button', { class: 'hb', title: T.settings, 'aria-label': T.settings, onclick: () => this._go('settings') }, icon('mdi:cog')) : null;
      parts.push(h('div', { class: 'bar' }, h('div', { class: 'menu' }), h('h1', null, this._view === 'settings' && this._admin() ? `${T.title} · ${T.settings}` : T.title), this._syncPill(), gear));
      const ls = this._lists(); const l = this._cur();
      const chips = this._view === 'lists' && this._snap && ls.length ? this._chips(ls, l) : null;
      parts.push(h('div', { class: 'page' }, chips, body));
    } else {
      const ls = this._lists(); const l = this._cur();
      const chips = this._snap && ls.length && this._cfg.show_tabs && !this._cfg.list && ls.length > 1 ? this._chips(ls, l) : null;
      const pill = this._snap ? this._syncPill() : null;
      parts.push(h('div', { class: 'wrap' }, chips || pill ? h('div', { class: 'top' }, chips || h('span', { class: 'sp' }), pill) : null,
        h('div', { class: 'scroll' }, h('div', { class: 'page' }, body))));
    }
    parts.push(this._dialog());
    if (this._msg) parts.push(h('div', { class: `msg${this._msgErr ? ' e' : ''}`, role: 'status' }, this._msg));
    root.replaceChildren(...parts.filter(Boolean));
    if (this._panel) this._header();
    if (card) { const s = root.querySelector('.scroll'); if (s) s.scrollTop = scrollTop; }
    if (focusKey) { const i = root.querySelector(`[data-key="${focusKey}"]`); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) { /* search inputs */ } } }
  }

  _header() {
    if (!this._menu) { this._menu = document.createElement('ha-menu-button'); this._menu.hass = this._hass; this._menu.narrow = this._narrow; }
    const slot = this.shadowRoot.querySelector('.menu');
    if (slot && this._menu.parentNode !== slot) slot.appendChild(this._menu);
  }
}

if (!customElements.get('family-lists-view')) customElements.define('family-lists-view', FamilyListsView);
