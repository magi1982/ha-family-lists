// Family Lists – sidebar panel: every chosen to-do list, grouped by self-organising categories, plus a settings page.
// Look: Home Assistant colours (light/dark from the HA theme), building blocks like Bifrost (cards, list groups,
// segmented controls). Security: every text goes through esc(); icons are whitelisted (ICON()).
(() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICON = (s) => (/^mdi:[a-z0-9-]{1,60}$/.test(String(s || '')) ? s : 'mdi:tag-outline');
  const TXT = {
    de: {
      title: 'Listen', settings: 'Einstellungen', back: 'Zurück zu den Listen', add: 'Was fehlt?', addb: 'Hinzufügen',
      sorting: 'Wird einsortiert …', done: 'Erledigt', clear: 'Erledigte löschen', cats: 'Kategorien', optimize: 'Optimieren',
      open: '{n} offen', move: 'Verschieben nach', learned: '„{i}“ ist jetzt in {c} – die Liste merkt es sich.',
      empty: 'Nichts mehr offen. Oben kannst du etwas hinzufügen.',
      nolists: 'Keine Liste ausgewählt', nolistsSub: 'Wähle in den Einstellungen, welche Listen hier erscheinen.', toSettings: 'Einstellungen öffnen',
      nolistsUser: 'Eine Person mit Admin-Rechten wählt in den Einstellungen, welche Listen hier erscheinen.',
      unavailable: 'Liste nicht erreichbar', edit: 'Kategorien bearbeiten', limit: '{n} von max. {m}', newcat: 'Kategorie hinzufügen',
      save: 'Speichern', cancel: 'Abbrechen', other: 'bleibt immer zuletzt', created: 'Neu: {x}', removed: 'Zusammengefasst: {x}',
      nothing: 'Alles ist schon gut sortiert.', err: 'Fehler: ', slow: 'dauert zu lange – später nochmals versuchen',
      sync: { off: 'Webseite aus', waiting: 'Webseite wartet', ok: 'Webseite synchron', error: 'Webseite: Fehler' },
      syncnow: 'Jetzt synchronisieren', up: 'Nach oben', down: 'Nach unten', del: 'Löschen', name: 'Name',
      sListsT: 'Listen', sListsD: 'Wähle pro Liste, wo sie erscheint. Mit den Pfeilen legst du die Reihenfolge fest.',
      search: 'Liste suchen', shown: 'Angezeigt', hidden: 'Aus', mOff: 'Aus', mHa: 'HA', mWeb: 'HA + Web',
      mHint: 'Aus = nirgends · HA = nur hier · HA + Web = auch auf der Webseite',
      managed: 'vom Family Planer', webNotReady: 'Die Webseite ist noch nicht eingerichtet. Listen mit „HA + Web“ erscheinen dort, sobald sie läuft.',
      sCatsT: 'Kategorien', sCatsD: 'Einträge sortieren sich selbst in Kategorien, wie die Abteilungen im Laden.',
      maxT: 'Höchstens Kategorien pro Liste', maxD: 'Selten gebrauchte Kategorien kommen in „Sonstiges“.',
      sWebT: 'Webseite', sWebD: 'Zeigt die Listen mit „HA + Web“ auf deiner eigenen, gesicherten Seite. Dort kann man nur abhaken.',
      webState: 'Web-Sync', last: 'Zuletzt synchron: {x}', never: 'noch nie', code: 'Fehlercode: {x}',
      connT: 'Verbindung', connD: 'Adresse, Service-Token und Schlüssel stellst du in der Integration ein.', openInt: 'Öffnen',
      now: 'gerade eben', min: 'vor {n} Min.', h: 'vor {n} Std.', saved: 'Gespeichert',
      st: { off: 'Aus', waiting: 'Wartet', ok: 'OK', error: 'Fehler' },
    },
    en: {
      title: 'Lists', settings: 'Settings', back: 'Back to the lists', add: 'What do you need?', addb: 'Add',
      sorting: 'Sorting …', done: 'Done', clear: 'Clear done', cats: 'Categories', optimize: 'Optimise',
      open: '{n} open', move: 'Move to', learned: '“{i}” is now in {c} – the list remembers it.',
      empty: 'Nothing left. Add something above.',
      nolists: 'No list chosen', nolistsSub: 'Choose in the settings which lists appear here.', toSettings: 'Open settings',
      nolistsUser: 'A person with admin rights chooses in the settings which lists appear here.',
      unavailable: 'List not available', edit: 'Edit categories', limit: '{n} of max. {m}', newcat: 'Add category',
      save: 'Save', cancel: 'Cancel', other: 'always stays last', created: 'New: {x}', removed: 'Merged: {x}',
      nothing: 'Everything is sorted well already.', err: 'Error: ', slow: 'taking too long – try again later',
      sync: { off: 'Web page off', waiting: 'Web page waiting', ok: 'Web page in sync', error: 'Web page: error' },
      syncnow: 'Sync now', up: 'Up', down: 'Down', del: 'Delete', name: 'Name',
      sListsT: 'Lists', sListsD: 'Choose for each list where it appears. Use the arrows to set the order.',
      search: 'Search list', shown: 'Shown', hidden: 'Off', mOff: 'Off', mHa: 'HA', mWeb: 'HA + Web',
      mHint: 'Off = nowhere · HA = here only · HA + Web = also on the web page',
      managed: 'from Family Planer', webNotReady: 'The web page is not set up yet. Lists with “HA + Web” appear there as soon as it runs.',
      sCatsT: 'Categories', sCatsD: 'Items sort themselves into categories, like the aisles in a shop.',
      maxT: 'Maximum categories per list', maxD: 'Rarely used categories go into “Other”.',
      sWebT: 'Web page', sWebD: 'Shows the lists with “HA + Web” on your own secure page. There you can only tick items off.',
      webState: 'Web sync', last: 'Last sync: {x}', never: 'never', code: 'Error code: {x}',
      connT: 'Connection', connD: 'Set the address, service token and keys in the integration.', openInt: 'Open',
      now: 'just now', min: '{n} min ago', h: '{n} h ago', saved: 'Saved',
      st: { off: 'Off', waiting: 'Waiting', ok: 'OK', error: 'Error' },
    },
  };
  const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? '' : o[k]));
  const MAXC = [5, 10, 15, 20];

  const CSS = `
  :host{display:block;min-height:100%;
    --pri:var(--primary-color,#03a9f4);--bg:var(--primary-background-color,#fafafa);--card:var(--card-background-color,#fff);
    --text:var(--primary-text-color,#212121);--sec:var(--secondary-text-color,#727272);--div:var(--divider-color,rgba(0,0,0,.12));
    --chip:var(--secondary-background-color,#f2f2f2);--ok:var(--success-color,#43a047);--err:var(--error-color,#db4437);--warn:var(--warning-color,#ffa000);
    background:var(--bg);color:var(--text);font-family:var(--ha-font-family-body,Roboto,-apple-system,"Segoe UI",sans-serif);font-size:14px;line-height:1.45}
  *{box-sizing:border-box}
  button{font:inherit;color:inherit}
  ha-icon{--mdc-icon-size:20px;display:inline-flex}
  .bar{position:sticky;top:0;z-index:4;display:flex;align-items:center;gap:4px;height:var(--header-height,56px);padding:0 8px 0 4px;
    background:var(--app-header-background-color,var(--pri));color:var(--app-header-text-color,#fff);border-bottom:var(--app-header-border-bottom,none)}
  .bar h1{margin:0 0 0 12px;font-size:20px;font-weight:400;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .menu{display:flex}
  .hb{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border:0;border-radius:50%;background:transparent;color:inherit;cursor:pointer}
  .hb:hover{background:rgba(255,255,255,.12)}
  .pill{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,255,255,.4);background:transparent;color:inherit;font-size:12px;cursor:pointer;white-space:nowrap}
  .pill.error{background:var(--err);border-color:var(--err)}
  .pill ha-icon{--mdc-icon-size:16px}
  .page{max-width:1150px;margin:0 auto;padding:16px}
  .ptitle{display:flex;align-items:center;gap:8px;margin:0 0 12px}
  .ptitle h2{margin:0;font-size:20px;font-weight:400}
  .chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
  .ch{display:inline-flex;align-items:center;gap:6px;min-height:40px;max-width:100%;padding:4px 8px 4px 12px;border-radius:999px;border:1px solid var(--div);background:var(--card);color:var(--text);font-size:14px;cursor:pointer}
  .ch .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:240px}
  .ch em{font-style:normal;font-size:12px;min-width:22px;padding:1px 7px;border-radius:999px;background:var(--chip);color:var(--sec);text-align:center}
  .ch.on{border-color:var(--pri);background:color-mix(in srgb,var(--pri) 14%,var(--card));color:var(--pri);font-weight:500}
  .ch.on em{background:var(--pri);color:#fff}
  .ch ha-icon{--mdc-icon-size:18px}
  .card{background:var(--card);border-radius:var(--ha-card-border-radius,12px);border:var(--ha-card-border-width,1px) solid var(--ha-card-border-color,var(--div));box-shadow:var(--ha-card-box-shadow,none);padding:16px;margin:0 0 12px;min-width:0}
  .chead{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  .chead .ci{width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none;background:color-mix(in srgb,var(--c,var(--pri)) 16%,transparent);color:var(--c,var(--pri))}
  .chead .ci ha-icon{--mdc-icon-size:18px}
  .chead .ct{flex:1 1 160px;min-width:0}
  .chead h3{margin:0;font-size:16px;font-weight:500;line-height:1.3;overflow-wrap:anywhere}
  .chead small{display:block;font-size:12px;color:var(--sec)}
  .chead .acts{display:flex;gap:8px;flex-wrap:wrap}
  .desc{margin:4px 0 0 44px;font-size:12px;color:var(--sec)}
  .b{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;padding:6px 14px;border-radius:999px;border:1px solid var(--div);background:var(--card);color:var(--text);font-size:14px;font-weight:500;cursor:pointer;white-space:nowrap;max-width:100%}
  .b:hover{border-color:var(--pri)}.b:focus-visible,.ch:focus-visible,.ib:focus-visible,.it:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
  .b.p{background:var(--pri);border-color:var(--pri);color:#fff}
  .b.ghost{border-color:transparent;background:transparent;color:var(--pri);padding-left:8px}
  .b[disabled]{opacity:.5;cursor:default}
  .b ha-icon{--mdc-icon-size:18px}
  .addr{display:flex;gap:8px;margin-top:12px}
  .inp{flex:1;min-width:0;height:44px;border-radius:10px;border:1px solid var(--div);background:var(--bg);color:var(--text);font:inherit;font-size:16px;padding:0 14px;outline:none}
  .inp:focus{border-color:var(--pri)}
  .addb{flex:none;width:48px;height:44px;border-radius:10px;border:0;background:var(--pri);color:#fff;cursor:pointer}
  .grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));align-items:start}
  .grid .card{margin:0}
  .lgroup{display:flex;flex-direction:column;border-radius:14px;background:var(--chip);border:1px solid var(--div);margin:12px 0 0;overflow:hidden}
  .lrow{display:flex;align-items:center;gap:12px;min-height:54px;padding:8px 12px;border-top:1px solid var(--div);min-width:0;flex-wrap:wrap}
  .lrow:first-child{border-top:0}
  .lic{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;flex:none;background:color-mix(in srgb,var(--c,var(--sec)) 16%,transparent);color:var(--c,var(--sec))}
  .lic ha-icon{--mdc-icon-size:18px}
  .ltx{flex:1 1 140px;min-width:0;display:flex;flex-direction:column;gap:2px}
  .ltx b{font-weight:600;font-size:14px;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .ltx small{font-size:12px;line-height:1.35;color:var(--sec);overflow-wrap:anywhere}
  .lend{margin-left:auto;flex:0 1 auto;max-width:100%;display:flex;align-items:center;gap:6px}
  .it{cursor:pointer;-webkit-tap-highlight-color:transparent;flex-wrap:nowrap}
  .it:hover{background:color-mix(in srgb,var(--pri) 6%,transparent)}
  .cb{width:24px;height:24px;border-radius:50%;border:2px solid var(--sec);flex:none;display:flex;align-items:center;justify-content:center}
  .it.done .cb{background:var(--ok);border-color:var(--ok)}
  .it.done .cb::after{content:"";width:6px;height:11px;border:solid #fff;border-width:0 2.5px 2.5px 0;transform:translateY(-1px) rotate(45deg)}
  .tx{flex:1;min-width:0;font-size:15px;line-height:1.3;overflow-wrap:anywhere}
  .it.done .tx{color:var(--sec);text-decoration:line-through}
  .ib{width:40px;height:40px;flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:10px;border:1px solid transparent;background:transparent;color:var(--sec);cursor:pointer}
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
  .empty ha-icon{--mdc-icon-size:48px;color:var(--pri);margin-bottom:8px}
  .empty b{display:block;color:var(--text);font-size:16px;font-weight:500;margin-bottom:4px}
  .empty .b{margin-top:16px}
  .ld{width:24px;height:24px;margin:24px auto;border-radius:50%;border:3px solid var(--div);border-top-color:var(--pri);animation:sp .8s linear infinite}
  .b .ld{width:16px;height:16px;margin:0;border-width:2px}
  @keyframes sp{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.ld{animation-duration:2.4s}}
  .dhead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .dhead .b.ghost{color:var(--sec)}
  .msg{position:fixed;left:50%;transform:translateX(-50%);bottom:24px;z-index:9;max-width:calc(100vw - 32px);padding:10px 16px;border-radius:12px;background:var(--text);color:var(--bg);font-size:14px;box-shadow:0 4px 16px rgba(0,0,0,.25)}
  .msg.e{background:var(--err);color:#fff}
  .ov{position:fixed;inset:0;z-index:8;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}
  .dlg{width:min(640px,100%);max-height:85vh;overflow:auto;background:var(--card);border-radius:16px 16px 0 0;padding:16px}
  @media (min-width:700px){.ov{align-items:flex-start;padding-top:80px}.dlg{border-radius:16px}}
  .dlg h3{margin:0 0 4px;font-size:16px;font-weight:500;overflow-wrap:anywhere}
  .dlg .sub{font-size:12px;color:var(--sec);margin-bottom:12px;overflow-wrap:anywhere}
  .opts{display:flex;flex-wrap:wrap;gap:8px}
  .er{display:flex;align-items:center;gap:6px;margin-bottom:8px}
  .er .inp{height:40px;font-size:14px}
  .ea{display:flex;gap:8px;margin-top:16px;align-items:center;flex-wrap:wrap}.sp{flex:1}
  @media (max-width:600px){
    .page{padding:12px}.grid{grid-template-columns:1fr}.chead .acts{width:100%}.chead .acts .b{flex:1}
    .lend.wide{order:3;width:100%;margin-left:0}.lend.wide .mseg{flex:1;min-width:0}.ord{order:2;margin-left:auto}.ltx{flex-basis:0}
    .ch .nm{max-width:200px}.desc{margin-left:0}
  }`;

  class FamilyListsPanel extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      const r = this.shadowRoot;
      r.addEventListener('click', (e) => this._click(e));
      r.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target.dataset.addin !== undefined) this._add();
        if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('it')) { e.preventDefault(); this._click(e); }
      });
      r.addEventListener('input', (e) => {
        const d = e.target.dataset;
        if (d.addin !== undefined) this._draft = e.target.value;
        if (d.cn !== undefined && this._edit) this._edit[+d.cn].name = e.target.value;
        if (d.search !== undefined) { this._q = e.target.value; this._render(); }
      });
      try { this._sel = localStorage.getItem('family_lists_sel') || null; } catch (e) { this._sel = null; }
      this._view = 'lists';
    }
    set hass(h) { const first = !this._hass; this._hass = h; if (this._menu) this._menu.hass = h; if (first) this._connect(); }
    set narrow(n) { this._narrow = n; if (this._menu) this._menu.narrow = n; }
    set panel(_p) { /* nothing to configure */ }
    connectedCallback() { if (this._hass && !this._snapSub) this._connect(); }
    disconnectedCallback() { this._unsubSnap(); this._unsubItems(); }

    get T() { return TXT[(this._snap && this._snap.lang) === 'en' ? 'en' : 'de']; }
    _lists() { return (this._snap && this._snap.lists) || []; }
    _cur() { const ls = this._lists(); return ls.find((l) => l.id === this._sel) || ls[0] || null; }
    _set() { return this._pendingSet || (this._snap && this._snap.settings) || { lists: [], max_categories: 10 }; }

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
      this._lists().forEach((x) => {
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
    _add() {
      const v = (this._draft || '').trim(); if (!v || !this._cur()) return;
      this._draft = ''; const inp = this.shadowRoot.querySelector('[data-addin]'); if (inp) inp.value = '';
      this._svc('add_item', { item: v.slice(0, 255) });
    }
    _saveSettings(next) {
      this._pendingSet = next; this._render();
      const modes = {}; next.lists.forEach((r) => { modes[r.id] = r.mode; });
      this._ws('family_lists/settings', { modes, order: next.lists.map((r) => r.id), max_categories: next.max_categories })
        .catch((er) => { this._pendingSet = null; this._fail(er); });
    }

    _click(e) {
      const t = e.target; const T = this.T;
      if (t.closest('[data-view]')) { this._view = t.closest('[data-view]').dataset.view; this._move = null; this._edit = null; this._render(); window.scrollTo(0, 0); return; }
      if (t.closest('[data-syncnow]')) { this._ws('family_lists/sync_now', {}).catch((er) => this._fail(er)); return; }
      if (t.closest('[data-openint]')) { this._nav('/config/integrations/integration/family_lists'); return; }
      if (this._view === 'settings') { this._settingsClick(t); return; }
      const tab = t.closest('[data-tab]');
      if (tab) { this._sel = tab.dataset.tab; try { localStorage.setItem('family_lists_sel', this._sel); } catch (er) { /* private mode */ } this._move = null; this._showDone = false; this._resubItems(); this._render(); return; }
      const l = this._cur(); if (!l) return;
      if (t.closest('[data-addb]')) { this._add(); return; }
      const mv = t.closest('[data-mv]');
      if (mv) { e.stopPropagation(); this._move = mv.dataset.mv; this._render(); return; }
      const to = t.closest('[data-to]');
      if (to && this._move) {
        const item = this._move; const cat = l.categories.find((c) => c.id === to.dataset.to); this._move = null;
        if (cat) this._ws('family_lists/assign', { list_id: l.id, item, category_id: cat.id }).then(() => this._flash(fmt(T.learned, { i: item, c: cat.name }))).catch((er) => this._fail(er));
        this._render(); return;
      }
      if (t.classList.contains('ov') || t.closest('[data-x]')) { this._move = null; this._edit = null; this._render(); return; }
      const it = t.closest('[data-uid]');
      if (it) { const done = it.dataset.st === 'completed'; it.classList.toggle('done'); this._svc('update_item', { item: it.dataset.uid, status: done ? 'needs_action' : 'completed' }); return; }
      if (t.closest('[data-clear]')) { this._hass.callService('todo', 'remove_completed_items', {}, { entity_id: l.id }).catch((er) => this._fail(er)); return; }
      if (t.closest('[data-showdone]')) { this._showDone = !this._showDone; this._render(); return; }
      if (t.closest('[data-opt]')) {
        this._pend = this._pend || {};
        if (l.busy || this._pend[l.id]) return;
        this._pend[l.id] = { prev: (l.opt_result && l.opt_result.at) || '', t: Date.now() }; this._render();
        this._ws('family_lists/optimize', { list_id: l.id }).catch((er) => { delete this._pend[l.id]; this._fail(er); });
        return;
      }
      if (t.closest('[data-cats]')) { this._edit = l.categories.map((c) => ({ ...c })); this._render(); return; }
      if (this._edit) this._editClick(t, l);
    }
    _settingsClick(t) {
      const cur = this._set();
      const md = t.closest('[data-mode]');
      if (md) {
        const lists = cur.lists.map((r) => (r.id === md.dataset.id ? { ...r, mode: md.dataset.mode } : r));
        this._saveSettings({ ...cur, lists }); return;
      }
      const mvb = t.closest('[data-ord]');
      if (mvb && !mvb.disabled) {
        const id = mvb.dataset.id; const dir = +mvb.dataset.ord;
        const shown = cur.lists.filter((r) => r.mode !== 'off'); const off = cur.lists.filter((r) => r.mode === 'off');
        const i = shown.findIndex((r) => r.id === id); const j = i + dir;
        if (i < 0 || j < 0 || j >= shown.length) return;
        [shown[i], shown[j]] = [shown[j], shown[i]];
        this._saveSettings({ ...cur, lists: [...shown, ...off] }); return;
      }
      const mx = t.closest('[data-max]');
      if (mx) { this._saveSettings({ ...cur, max_categories: +mx.dataset.max }); }
    }
    _editClick(t, l) {
      const up = t.closest('[data-up]'); const dn = t.closest('[data-dn]'); const rm = t.closest('[data-rm]');
      const ed = this._edit; const others = ed.filter((c) => c.id !== 'other'); const oth = ed.filter((c) => c.id === 'other');
      if (up || dn) {
        const i = +(up || dn).dataset[up ? 'up' : 'dn']; const j = i + (up ? -1 : 1);
        if (j >= 0 && j < others.length) { [others[i], others[j]] = [others[j], others[i]]; this._edit = [...others, ...oth]; }
        this._render(); return;
      }
      if (rm) { others.splice(+rm.dataset.rm, 1); this._edit = [...others, ...oth]; this._render(); return; }
      if (t.closest('[data-newcat]')) { if (ed.length < l.max_categories) { others.push({ id: null, name: '', icon: 'mdi:tag-outline' }); this._edit = [...others, ...oth]; } this._render(); return; }
      if (t.closest('[data-save]')) {
        const list = this._edit.filter((c) => (c.name || '').trim()).map((c) => ({ id: c.id, name: c.name.trim().slice(0, 40), icon: ICON(c.icon) }));
        this._edit = null; this._render();
        this._ws('family_lists/categories', { list_id: l.id, categories: list }).catch((er) => this._fail(er));
      }
    }

    // ------------------------------------------------------------------ views
    _ago(iso) {
      if (!iso) return this.T.never;
      const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
      if (s < 90) return this.T.now;
      if (s < 3600) return fmt(this.T.min, { n: Math.round(s / 60) });
      return fmt(this.T.h, { n: Math.round(s / 3600) });
    }
    _listsView() {
      const T = this.T; const ls = this._lists(); const l = this._cur(); const admin = !!(this._snap && this._snap.admin);
      if (!ls.length) {
        return `<div class="card empty"><ha-icon icon="mdi:format-list-checks"></ha-icon><b>${esc(T.nolists)}</b><span>${esc(admin ? T.nolistsSub : T.nolistsUser)}</span>${admin ? `<div><button class="b p" data-view="settings"><ha-icon icon="mdi:cog"></ha-icon>${esc(T.toSettings)}</button></div>` : ''}</div>`;
      }
      const openN = (x) => (x.id === l.id && this._items ? this._items.filter((i) => i.status === 'needs_action').length : x.open);
      const chips = `<div class="chips" role="tablist">${ls.map((x) => { const n = openN(x); return `<button class="ch${x.id === l.id ? ' on' : ''}" data-tab="${esc(x.id)}" role="tab" aria-selected="${x.id === l.id}" title="${esc(x.name)}"><ha-icon icon="${esc(ICON(x.icon))}"></ha-icon><span class="nm">${esc(x.name)}</span>${n != null ? `<em>${esc(n)}</em>` : ''}</button>`; }).join('')}</div>`;
      const optBusy = !!(l.busy || (this._pend && this._pend[l.id]));
      const open = (this._items || []).filter((i) => i.status === 'needs_action');
      const done = (this._items || []).filter((i) => i.status === 'completed');
      const head = `<div class="card"><div class="chead"><span class="ci"><ha-icon icon="${esc(ICON(l.icon))}"></ha-icon></span><div class="ct"><h3>${esc(l.name)}</h3><small>${this._items ? esc(fmt(T.open, { n: open.length })) : '&nbsp;'}</small></div>
        <div class="acts"><button class="b" data-cats><ha-icon icon="mdi:shape-outline"></ha-icon>${esc(T.cats)}</button><button class="b" data-opt${optBusy ? ' aria-busy="true" disabled' : ''}>${optBusy ? '<span class="ld"></span>' : '<ha-icon icon="mdi:auto-fix"></ha-icon>'}${esc(T.optimize)}</button></div></div>
        <div class="addr"><input class="inp" data-addin placeholder="${esc(T.add)}" aria-label="${esc(T.add)}" value="${esc(this._draft || '')}" maxlength="255" enterkeyhint="done"><button class="addb" data-addb title="${esc(T.addb)}" aria-label="${esc(T.addb)}"><ha-icon icon="mdi:plus"></ha-icon></button></div></div>`;
      let body;
      if (this._err || !l.available) body = `<div class="card empty"><ha-icon icon="mdi:cloud-off-outline"></ha-icon><b>${esc(T.unavailable)}</b>${this._err ? `<span>${esc(this._err)}</span>` : ''}</div>`;
      else if (!this._items) body = '<div class="ld"></div>';
      else {
        const groups = new Map(l.categories.map((c) => [c.id, []])); const pending = [];
        open.forEach((i) => { const cid = l.map[i.summary]; if (cid && groups.has(cid)) groups.get(cid).push(i); else pending.push(i); });
        const row = (i) => `<div class="lrow it${i.status === 'completed' ? ' done' : ''}" data-uid="${esc(i.uid)}" data-st="${esc(i.status)}" role="checkbox" aria-checked="${i.status === 'completed'}" tabindex="0"><span class="cb"></span><span class="tx">${esc(i.summary)}</span>${i.status === 'needs_action' ? `<button class="ib" data-mv="${esc(i.summary)}" title="${esc(T.move)}" aria-label="${esc(T.move)}"><ha-icon icon="mdi:swap-horizontal"></ha-icon></button>` : ''}</div>`;
        const sec = (icon, name, items, c) => `<div class="card"><div class="chead"><span class="ci" style="--c:${c}"><ha-icon icon="${esc(ICON(icon))}"></ha-icon></span><div class="ct"><h3>${esc(name)}</h3><small>${items.length}</small></div></div><div class="lgroup">${items.map(row).join('')}</div></div>`;
        const secs = [];
        if (pending.length) secs.push(sec('mdi:timer-sand', T.sorting, pending, 'var(--warn)'));
        l.categories.forEach((c) => { const g = groups.get(c.id); if (g.length) secs.push(sec(c.icon, c.name, g, 'var(--pri)')); });
        body = secs.length ? `<div class="grid">${secs.join('')}</div>` : `<div class="card empty"><ha-icon icon="mdi:check-all"></ha-icon><b>${esc(T.empty)}</b></div>`;
        if (done.length) {
          body += `<div class="card" style="margin-top:12px"><div class="dhead"><button class="b ghost" data-showdone aria-expanded="${!!this._showDone}"><ha-icon icon="mdi:chevron-${this._showDone ? 'up' : 'down'}"></ha-icon>${esc(T.done)} (${done.length})</button><span class="sp"></span><button class="b" data-clear><ha-icon icon="mdi:broom"></ha-icon>${esc(T.clear)}</button></div>${this._showDone ? `<div class="lgroup">${done.map(row).join('')}</div>` : ''}</div>`;
        }
      }
      return chips + head + body;
    }
    _settingsView() {
      const T = this.T; const s = this._set(); const sync = (this._snap && this._snap.sync) || { state: 'off' };
      const q = (this._q || '').trim().toLowerCase();
      const match = (r) => !q || r.name.toLowerCase().includes(q);
      const shown = s.lists.filter((r) => r.mode !== 'off'); const off = s.lists.filter((r) => r.mode === 'off');
      const seg = (r) => `<div class="mseg" role="group" aria-label="${esc(r.name)}">${[['off', T.mOff], ['ha', T.mHa], ['web', T.mWeb]].map(([m, lab]) => `<button class="${m}" data-mode="${m}" data-id="${esc(r.id)}" aria-pressed="${r.mode === m}">${esc(lab)}</button>`).join('')}</div>`;
      const row = (r, i, arr) => {
        const meta = [r.open != null ? fmt(T.open, { n: r.open }) : '', r.managed ? T.managed : ''].filter(Boolean).join(' · ');
        const arrows = r.mode === 'off' ? '' : `<button class="ib" data-ord="-1" data-id="${esc(r.id)}" aria-label="${esc(T.up)}" title="${esc(T.up)}"${i === 0 ? ' disabled' : ''}><ha-icon icon="mdi:arrow-up"></ha-icon></button><button class="ib" data-ord="1" data-id="${esc(r.id)}" aria-label="${esc(T.down)}" title="${esc(T.down)}"${i === arr.length - 1 ? ' disabled' : ''}><ha-icon icon="mdi:arrow-down"></ha-icon></button>`;
        const c = r.mode === 'web' ? 'var(--pri)' : r.mode === 'ha' ? 'var(--ok)' : 'var(--sec)';
        return `<div class="lrow"><span class="lic" style="--c:${c}"><ha-icon icon="${esc(ICON(r.icon))}"></ha-icon></span><div class="ltx"><b title="${esc(r.name)}">${esc(r.name)}</b>${meta ? `<small>${esc(meta)}</small>` : ''}</div><div class="lend wide">${seg(r)}</div>${arrows ? `<div class="ord">${arrows}</div>` : ''}</div>`;
      };
      const group = (label, arr) => (arr.filter(match).length ? `<div class="sect">${esc(label)} (${arr.length})</div><div class="lgroup">${arr.map((r, i) => (match(r) ? row(r, i, arr) : '')).join('')}</div>` : '');
      const cardHead = (icon, title, desc, c) => `<div class="chead"><span class="ci" style="--c:${c || 'var(--pri)'}"><ha-icon icon="${icon}"></ha-icon></span><div class="ct"><h3>${esc(title)}</h3></div></div><div class="desc">${esc(desc)}</div>`;
      const syncC = sync.state === 'ok' ? 'var(--ok)' : sync.state === 'error' ? 'var(--err)' : 'var(--sec)';
      const syncMeta = sync.state === 'off' ? '' : (sync.state === 'error' && sync.last_error ? fmt(T.code, { x: sync.last_error }) + ' · ' : '') + fmt(T.last, { x: this._ago(sync.last_success) });
      return `<div class="ptitle"><button class="b ghost" data-view="lists"><ha-icon icon="mdi:arrow-left"></ha-icon>${esc(T.back)}</button></div>
        <div class="card">${cardHead('mdi:format-list-checks', T.sListsT, T.sListsD)}
          ${s.lists.length > 8 ? `<div class="addr"><input class="inp" data-search type="search" placeholder="${esc(T.search)}" aria-label="${esc(T.search)}" value="${esc(this._q || '')}"></div>` : ''}
          ${group(T.shown, shown)}${group(T.hidden, off)}
          <p class="hint">${esc(T.mHint)}</p>
          ${s.web_ready ? '' : `<p class="note">${esc(T.webNotReady)}</p>`}</div>
        <div class="card">${cardHead('mdi:shape-outline', T.sCatsT, T.sCatsD)}
          <div class="lgroup"><div class="lrow"><span class="lic" style="--c:var(--pri)"><ha-icon icon="mdi:format-list-numbered"></ha-icon></span><div class="ltx"><b>${esc(T.maxT)}</b><small>${esc(T.maxD)}</small></div>
          <div class="lend wide"><div class="mseg n4" role="group" aria-label="${esc(T.maxT)}">${MAXC.map((n) => `<button data-max="${n}" aria-pressed="${s.max_categories === n}">${n}</button>`).join('')}</div></div></div></div></div>
        <div class="card">${cardHead('mdi:web', T.sWebT, T.sWebD)}
          <div class="lgroup"><div class="lrow"><span class="lic" style="--c:${syncC}"><ha-icon icon="mdi:${sync.state === 'error' ? 'cloud-alert' : sync.state === 'off' ? 'cloud-off-outline' : 'cloud-check-outline'}"></ha-icon></span><div class="ltx"><b>${esc(T.webState)}: ${esc(T.st[sync.state] || sync.state)}</b>${syncMeta ? `<small>${esc(syncMeta)}</small>` : ''}</div>
            <div class="lend"><button class="b" data-syncnow${sync.state === 'off' ? ' disabled' : ''}><ha-icon icon="mdi:sync"></ha-icon>${esc(T.syncnow)}</button></div></div>
          <div class="lrow"><span class="lic" style="--c:var(--pri)"><ha-icon icon="mdi:key-chain-variant"></ha-icon></span><div class="ltx"><b>${esc(T.connT)}</b><small>${esc(T.connD)}</small></div>
            <div class="lend"><button class="b" data-openint><ha-icon icon="mdi:open-in-app"></ha-icon>${esc(T.openInt)}</button></div></div></div></div>`;
    }
    _dialogs() {
      const T = this.T; const l = this._cur(); if (!l || this._view !== 'lists') return '';
      if (this._move) {
        return `<div class="ov"><div class="dlg" role="dialog" aria-modal="true"><h3>${esc(T.move)}</h3><div class="sub">${esc(this._move)}</div><div class="opts">${l.categories.map((c) => `<button class="ch${l.map[this._move] === c.id ? ' on' : ''}" data-to="${esc(c.id)}"><ha-icon icon="${esc(ICON(c.icon))}"></ha-icon><span class="nm">${esc(c.name)}</span></button>`).join('')}</div><div class="ea"><span class="sp"></span><button class="b" data-x>${esc(T.cancel)}</button></div></div></div>`;
      }
      const ed = this._edit; if (!ed) return '';
      const others = ed.filter((c) => c.id !== 'other'); const oth = ed.find((c) => c.id === 'other');
      return `<div class="ov"><div class="dlg" role="dialog" aria-modal="true"><h3>${esc(T.edit)}</h3><div class="sub">${esc(l.name)} · ${esc(fmt(T.limit, { n: ed.length, m: l.max_categories }))}</div>
        ${others.map((c, i) => `<div class="er"><span class="lic" style="--c:var(--pri)"><ha-icon icon="${esc(ICON(c.icon))}"></ha-icon></span><input class="inp" data-cn="${ed.indexOf(c)}" value="${esc(c.name)}" maxlength="40" aria-label="${esc(T.name)}"><button class="ib" data-up="${i}" aria-label="${esc(T.up)}"${i === 0 ? ' disabled' : ''}><ha-icon icon="mdi:arrow-up"></ha-icon></button><button class="ib" data-dn="${i}" aria-label="${esc(T.down)}"${i === others.length - 1 ? ' disabled' : ''}><ha-icon icon="mdi:arrow-down"></ha-icon></button><button class="ib" data-rm="${i}" aria-label="${esc(T.del)}"><ha-icon icon="mdi:delete-outline"></ha-icon></button></div>`).join('')}
        ${oth ? `<div class="er"><span class="lic"><ha-icon icon="${esc(ICON(oth.icon))}"></ha-icon></span><input class="inp" data-cn="${ed.indexOf(oth)}" value="${esc(oth.name)}" maxlength="40" aria-label="${esc(T.name)}"><span class="hint" style="margin:0">${esc(T.other)}</span></div>` : ''}
        <div class="ea">${ed.length < l.max_categories ? `<button class="b" data-newcat><ha-icon icon="mdi:plus"></ha-icon>${esc(T.newcat)}</button>` : ''}<span class="sp"></span><button class="b" data-x>${esc(T.cancel)}</button><button class="b p" data-save>${esc(T.save)}</button></div></div></div>`;
    }
    _render() {
      const T = this.T; const sync = (this._snap && this._snap.sync) || { state: 'off' }; const admin = !!(this._snap && this._snap.admin);
      const active = this.shadowRoot.activeElement;
      const focusKey = active && active.dataset ? (active.dataset.addin !== undefined ? 'addin' : active.dataset.search !== undefined ? 'search' : null) : null;
      let body;
      if (this._fatal) body = `<div class="card empty"><ha-icon icon="mdi:alert-circle-outline"></ha-icon><b>${esc(T.err + this._fatal)}</b></div>`;
      else if (!this._snap) body = '<div class="ld"></div>';
      else body = this._view === 'settings' && admin ? this._settingsView() : this._listsView();
      const pill = sync.state === 'off' ? '' : `<button class="pill ${esc(sync.state)}" data-syncnow title="${esc(T.syncnow)}"><ha-icon icon="mdi:${sync.state === 'error' ? 'cloud-alert' : 'cloud-check-outline'}"></ha-icon><span>${esc(T.sync[sync.state] || '')}</span></button>`;
      const gear = admin && this._view !== 'settings' ? `<button class="hb" data-view="settings" title="${esc(T.settings)}" aria-label="${esc(T.settings)}"><ha-icon icon="mdi:cog"></ha-icon></button>` : '';
      this.shadowRoot.innerHTML = `<style>${CSS}</style>
        <div class="bar"><div class="menu"></div><h1>${esc(this._view === 'settings' && admin ? T.title + ' · ' + T.settings : T.title)}</h1>${pill}${gear}</div>
        <div class="page">${body}</div>${this._dialogs()}
        ${this._msg ? `<div class="msg${this._msgErr ? ' e' : ''}" role="status">${esc(this._msg)}</div>` : ''}`;
      this._header();
      if (focusKey) { const i = this.shadowRoot.querySelector(`[data-${focusKey}]`); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    }
    _header() {
      if (!this._menu) { this._menu = document.createElement('ha-menu-button'); this._menu.hass = this._hass; this._menu.narrow = this._narrow; }
      const slot = this.shadowRoot.querySelector('.menu');
      if (slot && this._menu.parentNode !== slot) slot.appendChild(this._menu);
    }
  }
  if (!customElements.get('family-lists-panel')) customElements.define('family-lists-panel', FamilyListsPanel);
})();
