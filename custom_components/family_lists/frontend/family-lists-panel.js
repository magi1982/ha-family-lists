// Family Lists – sidebar panel: every to-do list, grouped by self-organising categories.
// Security: every text from lists, categories or the server goes through esc(); icons are whitelisted (ICON()).
(() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICON = (s) => (/^mdi:[a-z0-9-]{1,60}$/.test(String(s || '')) ? s : 'mdi:tag-outline');
  const TXT = {
    de: { title: 'Listen', add: 'Was fehlt?', addb: 'Hinzufügen', sorting: 'Wird einsortiert …', done: 'Erledigt', clear: 'Erledigte löschen',
      cats: 'Kategorien', optimize: 'Optimieren', move: 'Verschieben nach', learned: '„{i}“ ist jetzt in {c} – die Liste merkt es sich.',
      empty: 'Die Liste ist leer – oben etwas hinzufügen.', nolists: 'Keine Liste gefunden',
      nolistsSub: 'Lege in Home Assistant eine To-do-Liste an (z. B. Einkaufsliste) oder prüfe in den Optionen, welche Listen ausgelassen werden.',
      unavailable: 'Liste nicht erreichbar', edit: 'Kategorien bearbeiten', limit: '{n} von max. {m}', newcat: '+ Kategorie', save: 'Speichern', cancel: 'Abbrechen',
      other: 'bleibt immer zuletzt', created: 'Neu: {x}', removed: 'Zusammengefasst: {x}', nothing: 'Alles ist schon gut sortiert.', err: 'Fehler: ', slow: 'dauert zu lange – später nochmals versuchen',
      sync: { off: 'Webseite aus', waiting: 'Webseite: wartet', ok: 'Webseite synchron', error: 'Webseite: Fehler' }, syncnow: 'Jetzt synchronisieren', up: 'nach oben', down: 'nach unten', del: 'Löschen' },
    en: { title: 'Lists', add: 'What do you need?', addb: 'Add', sorting: 'Sorting …', done: 'Done', clear: 'Clear done',
      cats: 'Categories', optimize: 'Optimise', move: 'Move to', learned: '“{i}” is now in {c} – the list remembers it.',
      empty: 'The list is empty – add something above.', nolists: 'No list found',
      nolistsSub: 'Create a to-do list in Home Assistant (e.g. a shopping list) or check in the options which lists are left out.',
      unavailable: 'List not available', edit: 'Edit categories', limit: '{n} of max. {m}', newcat: '+ Category', save: 'Save', cancel: 'Cancel',
      other: 'always stays last', created: 'New: {x}', removed: 'Merged: {x}', nothing: 'Everything is sorted well already.', err: 'Error: ', slow: 'taking too long – try again later',
      sync: { off: 'Web page off', waiting: 'Web page: waiting', ok: 'Web page in sync', error: 'Web page: error' }, syncnow: 'Sync now', up: 'up', down: 'down', del: 'Delete' },
  };
  const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? '' : o[k]));

  class FamilyListsPanel extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      const r = this.shadowRoot;
      r.addEventListener('click', (e) => this._click(e));
      r.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.addin !== undefined) this._add(); });
      r.addEventListener('input', (e) => {
        if (e.target.dataset.addin !== undefined) this._draft = e.target.value;
        if (e.target.dataset.cn !== undefined && this._edit) this._edit[+e.target.dataset.cn].name = e.target.value;
      });
      try { this._sel = localStorage.getItem('family_lists_sel') || null; } catch (e) { this._sel = null; }
    }
    set hass(h) { const first = !this._hass; this._hass = h; if (first) this._connect(); this._menu && (this._menu.hass = h); }
    set narrow(n) { this._narrow = n; if (this._menu) this._menu.narrow = n; }
    set panel(_p) { /* nothing to configure */ }
    connectedCallback() { if (this._hass && !this._snapSub) this._connect(); }
    disconnectedCallback() { this._unsubSnap(); this._unsubItems(); }

    get T() { return TXT[(this._snap && this._snap.lang) === 'en' ? 'en' : 'de']; }
    _lists() { return (this._snap && this._snap.lists) || []; }
    _cur() { const ls = this._lists(); return ls.find((l) => l.id === this._sel) || ls[0] || null; }

    _connect() {
      if (!this._hass || this._snapSub || !this.isConnected) return;
      this._snapSub = this._hass.connection.subscribeMessage((m) => { this._snap = m; this._checkOpt(); this._resubItems(); this._render(); },
        { type: 'family_lists/subscribe' }).catch((e) => { this._fatal = (e && e.message) || String(e); this._render(); });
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
    _add() {
      const v = (this._draft || '').trim(); if (!v || !this._cur()) return;
      this._draft = ''; const inp = this.shadowRoot.querySelector('[data-addin]'); if (inp) inp.value = '';
      this._svc('add_item', { item: v.slice(0, 255) });
    }
    _click(e) {
      const t = e.target; const l = this._cur();
      const tab = t.closest('[data-tab]');
      if (tab) { this._sel = tab.dataset.tab; try { localStorage.setItem('family_lists_sel', this._sel); } catch (er) { /* private mode */ } this._move = null; this._resubItems(); this._render(); return; }
      if (t.closest('[data-syncnow]')) { this._ws('family_lists/sync_now', {}).catch((er) => this._fail(er)); return; }
      if (!l) return;
      if (t.closest('[data-addb]')) { this._add(); return; }
      const mv = t.closest('[data-mv]');
      if (mv) { e.stopPropagation(); this._move = mv.dataset.mv; this._render(); return; }
      const to = t.closest('[data-to]');
      if (to && this._move) {
        const item = this._move; const cat = l.categories.find((c) => c.id === to.dataset.to); this._move = null;
        if (cat) this._ws('family_lists/assign', { list_id: l.id, item, category_id: cat.id }).then(() => this._flash(fmt(this.T.learned, { i: item, c: cat.name }))).catch((er) => this._fail(er));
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
    _header() {
      if (!this._menu) {
        this._menu = document.createElement('ha-menu-button');
        this._menu.hass = this._hass; this._menu.narrow = this._narrow;
      }
      const slot = this.shadowRoot.querySelector('.menu');
      if (slot && this._menu.parentNode !== slot) slot.appendChild(this._menu);
    }
    _render() {
      const T = this.T; const ls = this._lists(); const l = this._cur();
      const optBusy = !!(l && (l.busy || (this._pend && this._pend[l.id])));
      const active = this.shadowRoot.activeElement; const keepFocus = active && active.dataset && active.dataset.addin !== undefined;
      const sync = (this._snap && this._snap.sync) || { state: 'off' };
      let body = '';
      if (this._fatal) body = `<div class="empty">${esc(T.err + this._fatal)}</div>`;
      else if (!this._snap) body = '<div class="empty"><div class="ld"></div></div>';
      else if (!l) body = `<div class="empty nol"><ha-icon icon="mdi:format-list-checks"></ha-icon><b>${esc(T.nolists)}</b><span>${esc(T.nolistsSub)}</span></div>`;
      else if (this._err || !l.available) body = `<div class="empty">${esc(T.unavailable)}${this._err ? ': ' + esc(this._err) : ''}</div>`;
      else if (this._items) {
        const open = this._items.filter((i) => i.status === 'needs_action');
        const done = this._items.filter((i) => i.status === 'completed');
        const groups = new Map(l.categories.map((c) => [c.id, []])); const pending = [];
        open.forEach((i) => { const cid = l.map[i.summary]; if (cid && groups.has(cid)) groups.get(cid).push(i); else pending.push(i); });
        const row = (i) => `<div class="it${i.status === 'completed' ? ' done' : ''}" data-uid="${esc(i.uid)}" data-st="${esc(i.status)}" role="checkbox" aria-checked="${i.status === 'completed'}" tabindex="0"><span class="cb"></span><span class="tx">${esc(i.summary)}</span>${i.status === 'needs_action' ? `<button class="mv" data-mv="${esc(i.summary)}" title="${esc(T.move)}" aria-label="${esc(T.move)}"><ha-icon icon="mdi:swap-horizontal"></ha-icon></button>` : ''}</div>`;
        const sec = (icon, name, items, cls) => `<section class="${cls || ''}"><h3><ha-icon icon="${esc(ICON(icon))}"></ha-icon><span>${esc(name)}</span><em>${items.length}</em></h3>${items.map(row).join('')}</section>`;
        const secs = [];
        if (pending.length) secs.push(sec('mdi:timer-sand', T.sorting, pending, 'pend'));
        l.categories.forEach((c) => { const g = groups.get(c.id); if (g.length) secs.push(sec(c.icon, c.name, g)); });
        body = (secs.length ? `<div class="cols">${secs.join('')}</div>` : `<div class="empty">${esc(T.empty)}</div>`)
          + (done.length ? `<div class="dn"><button class="lnk" data-showdone><ha-icon icon="mdi:chevron-${this._showDone ? 'up' : 'down'}"></ha-icon>${esc(T.done)} (${done.length})</button><button class="lnk" data-clear><ha-icon icon="mdi:broom"></ha-icon>${esc(T.clear)}</button></div>`
            + (this._showDone ? `<div class="cols donel">${done.map(row).join('')}</div>` : '') : '');
      } else body = '<div class="empty"><div class="ld"></div></div>';
      const moveDlg = this._move && l ? `<div class="ov"><div class="dlg"><div class="dh">${esc(T.move)}<b>${esc(this._move)}</b></div><div class="chips">${l.categories.map((c) => `<button class="chip${l.map[this._move] === c.id ? ' on' : ''}" data-to="${esc(c.id)}"><ha-icon icon="${esc(ICON(c.icon))}"></ha-icon>${esc(c.name)}</button>`).join('')}</div><div class="ea"><span class="sp"></span><button class="sg" data-x>${esc(T.cancel)}</button></div></div></div>` : '';
      const ed = this._edit;
      const editDlg = ed && l ? (() => {
        const others = ed.filter((c) => c.id !== 'other'); const oth = ed.find((c) => c.id === 'other');
        return `<div class="ov"><div class="dlg"><div class="dh">${esc(T.edit)} · ${esc(l.name)}<span class="lim">${esc(fmt(T.limit, { n: ed.length, m: l.max_categories }))}</span></div>
          ${others.map((c, i) => `<div class="er"><ha-icon icon="${esc(ICON(c.icon))}"></ha-icon><input class="in" data-cn="${ed.indexOf(c)}" value="${esc(c.name)}" maxlength="40"><button class="ib" data-up="${i}" aria-label="${esc(T.up)}"><ha-icon icon="mdi:arrow-up"></ha-icon></button><button class="ib" data-dn="${i}" aria-label="${esc(T.down)}"><ha-icon icon="mdi:arrow-down"></ha-icon></button><button class="ib rm" data-rm="${i}" aria-label="${esc(T.del)}"><ha-icon icon="mdi:delete-outline"></ha-icon></button></div>`).join('')}
          ${oth ? `<div class="er"><ha-icon icon="${esc(ICON(oth.icon))}"></ha-icon><input class="in" data-cn="${ed.indexOf(oth)}" value="${esc(oth.name)}" maxlength="40"><span class="hint">${esc(T.other)}</span></div>` : ''}
          <div class="ea">${ed.length < l.max_categories ? `<button class="sg" data-newcat>${esc(T.newcat)}</button>` : ''}<span class="sp"></span><button class="sg" data-x>${esc(T.cancel)}</button><button class="sg ok" data-save>${esc(T.save)}</button></div></div></div>`;
      })() : '';
      const openCount = (x) => (l && x.id === l.id && this._items ? this._items.filter((i) => i.status === 'needs_action').length : null);
      const syncChip = sync.state === 'off' ? '' : `<button class="sync ${esc(sync.state)}" data-syncnow title="${esc(T.syncnow)}"><ha-icon icon="mdi:${sync.state === 'error' ? 'cloud-alert' : 'cloud-check-outline'}"></ha-icon><span>${esc(T.sync[sync.state] || '')}</span></button>`;
      this.shadowRoot.innerHTML = `<style>
        :host{display:block;min-height:100vh;background:var(--primary-background-color);color:var(--primary-text-color);font-family:var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, sans-serif))}
        .bar{display:flex;align-items:center;gap:4px;height:56px;padding:0 8px;background:var(--app-header-background-color, var(--primary-color));color:var(--app-header-text-color, #fff)}
        .bar h1{font-size:20px;font-weight:400;margin:0 0 0 8px;flex:1}
        .sync{display:flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:16px;border:1px solid rgba(255,255,255,.35);background:transparent;color:inherit;font:inherit;font-size:13px;cursor:pointer}
        .sync.error{background:var(--error-color);border-color:var(--error-color)}
        .wrap{max-width:1200px;margin:0 auto;padding:16px}
        .tabs{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}
        .tabs::-webkit-scrollbar{display:none}
        .tab{display:flex;align-items:center;gap:8px;flex:none;height:44px;padding:0 16px;border-radius:12px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);font:inherit;font-size:14px;cursor:pointer}
        .tab.on{border-color:var(--primary-color);color:var(--primary-color);font-weight:600;background:color-mix(in srgb, var(--primary-color) 12%, var(--card-background-color))}
        .tab em{font-style:normal;font-size:11px;background:var(--secondary-background-color);border-radius:9px;padding:1px 7px}
        .tab.on em{background:var(--primary-color);color:var(--text-primary-color, #fff)}
        .tools{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
        .tb{display:flex;align-items:center;gap:6px;height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--secondary-text-color);font:inherit;font-size:13px;cursor:pointer}
        .ld{width:22px;height:22px;margin:auto;border-radius:50%;border:2.5px solid var(--divider-color);border-top-color:var(--primary-color);animation:sp .8s linear infinite}
        .tb .ld{width:16px;height:16px;margin:0}
        @keyframes sp{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.ld{animation-duration:2.4s}}
        ha-icon{--mdc-icon-size:18px}
        .addr{display:flex;gap:8px;margin:14px 0 16px}
        .in{flex:1;height:48px;border-radius:12px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);font:inherit;font-size:16px;padding:0 14px;outline:none;min-width:0;box-sizing:border-box}
        .in:focus{border-color:var(--primary-color)}
        .addb{width:56px;height:48px;border-radius:12px;border:none;background:var(--primary-color);color:var(--text-primary-color, #fff);cursor:pointer}
        .addb ha-icon{--mdc-icon-size:24px}
        .cols{columns:3 280px;column-gap:12px}
        section{break-inside:avoid;background:var(--card-background-color);box-shadow:inset 0 3px 0 var(--primary-color), var(--ha-card-box-shadow, none);border:1px solid var(--divider-color);border-radius:12px;padding:12px 10px 6px;margin:0 0 12px}
        section.pend{border-style:dashed}
        h3{display:flex;align-items:center;gap:8px;margin:0 2px 8px;font-size:12px;font-weight:600;color:var(--secondary-text-color);text-transform:uppercase;letter-spacing:1px}
        h3 ha-icon{color:var(--primary-color)}h3 span{flex:1}h3 em{font-style:normal}
        .it{display:flex;align-items:center;gap:12px;min-height:48px;padding:0 4px 0 12px;border-radius:10px;background:var(--secondary-background-color);margin-bottom:6px;cursor:pointer;-webkit-tap-highlight-color:transparent;break-inside:avoid}
        .cb{width:22px;height:22px;border-radius:50%;border:2px solid var(--secondary-text-color);flex:none;box-sizing:border-box}
        .it.done .cb{background:var(--success-color, #43a047);border-color:var(--success-color, #43a047)}.it.done .tx{color:var(--secondary-text-color);text-decoration:line-through}
        .tx{flex:1;font-size:16px;line-height:1.25;padding:10px 0;word-break:break-word}
        .mv{width:44px;height:44px;border:none;background:none;color:var(--secondary-text-color);cursor:pointer;border-radius:8px}
        .dn{display:flex;gap:10px;margin-top:4px;flex-wrap:wrap}
        .lnk{display:flex;align-items:center;gap:6px;background:none;border:none;color:var(--secondary-text-color);font:inherit;font-size:14px;cursor:pointer;padding:10px 4px;min-height:44px}
        .donel{margin-top:6px}
        .empty{color:var(--secondary-text-color);padding:30px 10px;text-align:center;font-size:15px}
        .nol{display:flex;flex-direction:column;align-items:center;gap:8px;padding:40px 16px}.nol>ha-icon{--mdc-icon-size:48px;color:var(--primary-color)}.nol b{color:var(--primary-text-color);font-size:17px}.nol span{max-width:420px}
        .msg{position:fixed;left:50%;transform:translateX(-50%);bottom:24px;background:var(--primary-text-color);color:var(--primary-background-color);padding:10px 18px;border-radius:12px;font-size:14px;z-index:6;max-width:90vw}
        .msg.e{background:var(--error-color);color:#fff}
        .ov{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;z-index:5}
        .dlg{background:var(--card-background-color);border-radius:16px 16px 0 0;padding:16px;width:min(640px,100%);max-height:85vh;overflow:auto;box-sizing:border-box}
        @media (min-width:700px){.ov{align-items:flex-start;padding-top:80px}.dlg{border-radius:16px}}
        .dh{font-size:13px;color:var(--secondary-text-color);margin-bottom:12px;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.dh b{color:var(--primary-text-color);font-size:16px}
        .lim{margin-left:auto;font-size:12px}
        .chips{display:flex;flex-wrap:wrap;gap:8px}
        .chip{display:flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:22px;border:1px solid var(--divider-color);background:var(--secondary-background-color);color:var(--primary-text-color);font:inherit;font-size:14px;cursor:pointer}
        .chip.on{border-color:var(--primary-color);color:var(--primary-color)}
        .er{display:flex;align-items:center;gap:6px;margin-bottom:8px}.er>ha-icon{color:var(--primary-color)}
        .er .in{height:44px;font-size:15px}
        .ib{width:44px;height:44px;flex:none;border-radius:10px;border:1px solid var(--divider-color);background:var(--secondary-background-color);color:var(--secondary-text-color);cursor:pointer}
        .hint{font-size:12px;color:var(--secondary-text-color);white-space:nowrap}
        .ea{display:flex;gap:8px;margin-top:12px;align-items:center;flex-wrap:wrap}.sp{flex:1}
        .sg{min-height:44px;border-radius:22px;background:var(--secondary-background-color);border:1px solid var(--divider-color);color:var(--primary-text-color);font:inherit;font-size:14px;padding:0 18px;cursor:pointer}
        .sg.ok{background:var(--primary-color);border-color:var(--primary-color);color:var(--text-primary-color, #fff);font-weight:600}
        @media (max-width:600px){.wrap{padding:12px}.cols{columns:1}}
      </style>
      <div class="bar"><div class="menu"></div><h1>${esc(T.title)}</h1>${syncChip}</div>
      <div class="wrap">
        <div class="tabs" role="tablist">${ls.map((x) => { const n = openCount(x); return `<button class="tab${l && x.id === l.id ? ' on' : ''}" data-tab="${esc(x.id)}" role="tab" aria-selected="${!!(l && x.id === l.id)}"><ha-icon icon="${esc(ICON(x.icon))}"></ha-icon>${esc(x.name)}${n != null ? `<em>${n}</em>` : ''}</button>`; }).join('')}</div>
        ${l ? `<div class="tools"><button class="tb" data-cats><ha-icon icon="mdi:shape-outline"></ha-icon>${esc(T.cats)}</button><button class="tb" data-opt${optBusy ? ' aria-busy="true"' : ''}>${optBusy ? '<span class="ld"></span>' : '<ha-icon icon="mdi:auto-fix"></ha-icon>'}${esc(T.optimize)}</button></div>
        <div class="addr"><input class="in" data-addin placeholder="${esc(T.add)}" value="${esc(this._draft || '')}" maxlength="255" enterkeyhint="done" aria-label="${esc(T.add)}"><button class="addb" data-addb title="${esc(T.addb)}" aria-label="${esc(T.addb)}"><ha-icon icon="mdi:plus"></ha-icon></button></div>` : ''}
        ${body}
      </div>
      ${moveDlg}${editDlg}
      ${this._msg ? `<div class="msg${this._msgErr ? ' e' : ''}" role="status">${esc(this._msg)}</div>` : ''}`;
      this._header();
      if (keepFocus) { const i = this.shadowRoot.querySelector('[data-addin]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    }
  }
  if (!customElements.get('family-lists-panel')) customElements.define('family-lists-panel', FamilyListsPanel);
})();
