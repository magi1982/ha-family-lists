// Family Lists – pure helpers shared by the panel and the dashboard card (no DOM, unit-tested with node --test).

export const TXT = {
  de: {
    title: 'Family Listen', settings: 'Einstellungen', back: 'Zurück zu den Listen', add: 'Was fehlt?', addb: 'Hinzufügen',
    sorting: 'Wird einsortiert …', done: 'Erledigt', clear: 'Erledigte löschen', cats: 'Kategorien', optimize: 'Optimieren',
    open: '{n} offen', move: 'Verschieben nach', learned: '„{i}“ ist jetzt in {c} – die Liste merkt es sich.',
    empty: 'Nichts mehr offen.', emptyAdd: 'Nichts mehr offen. Oben kannst du etwas hinzufügen.',
    nolists: 'Keine Liste ausgewählt', nolistsSub: 'Wähle in den Einstellungen, welche Listen hier erscheinen.', toSettings: 'Einstellungen öffnen',
    nolistsUser: 'Eine Person mit Admin-Rechten wählt in den Einstellungen, welche Listen hier erscheinen.',
    listOff: 'Diese Liste ist in den Einstellungen von Family Listen auf „Aus“.',
    unavailable: 'Liste nicht erreichbar', edit: 'Kategorien bearbeiten', limit: '{n} von max. {m}', newcat: 'Kategorie hinzufügen',
    save: 'Speichern', cancel: 'Abbrechen', other: 'bleibt immer zuletzt', created: 'Neu: {x}', removed: 'Zusammengefasst: {x}',
    nothing: 'Alles ist schon gut sortiert.', err: 'Fehler: ', slow: 'dauert zu lange – später nochmals versuchen',
    sync: { off: 'Webseite aus', waiting: 'Webseite wartet', ok: 'Webseite synchron', error: 'Webseite: Fehler' },
    st: { off: 'Aus', waiting: 'Wartet', ok: 'OK', error: 'Fehler' },
    syncnow: 'Jetzt synchronisieren', up: 'Nach oben', down: 'Nach unten', del: 'Löschen', name: 'Name',
    sListsT: 'Listen', sListsD: 'Wähle pro Liste, wo sie erscheint. Mit den Pfeilen legst du die Reihenfolge fest.',
    search: 'Liste suchen', shown: 'Angezeigt', hidden: 'Aus', mOff: 'Aus', mHa: 'HA', mWeb: 'HA + Web',
    mHint: 'Aus = nirgends · HA = nur in Home Assistant · HA + Web = auch auf der Webseite',
    managed: 'vom Family Planer', webNotReady: 'Die Webseite ist noch nicht eingerichtet. Listen mit „HA + Web“ erscheinen dort, sobald sie läuft.',
    sCatsT: 'Kategorien', sCatsD: 'Einträge sortieren sich selbst in Kategorien, wie die Abteilungen im Laden.',
    maxT: 'Höchstens Kategorien pro Liste', maxD: 'Selten gebrauchte Kategorien kommen in „Sonstiges“.',
    sWebT: 'Webseite', sWebD: 'Zeigt die Listen mit „HA + Web“ auf deiner eigenen, gesicherten Seite. Dort kann man nur abhaken.',
    webState: 'Web-Sync', last: 'Zuletzt synchron: {x}', never: 'noch nie', code: 'Fehlercode: {x}',
    connT: 'Verbindung', connD: 'Adresse, Service-Token und Schlüssel stellst du in der Integration ein.', openInt: 'Öffnen',
    now: 'gerade eben', min: 'vor {n} Min.', h: 'vor {n} Std.', loadErr: 'Family Listen ist nicht geladen.',
  },
  en: {
    title: 'Family Lists', settings: 'Settings', back: 'Back to the lists', add: 'What do you need?', addb: 'Add',
    sorting: 'Sorting …', done: 'Done', clear: 'Clear done', cats: 'Categories', optimize: 'Optimise',
    open: '{n} open', move: 'Move to', learned: '“{i}” is now in {c} – the list remembers it.',
    empty: 'Nothing left.', emptyAdd: 'Nothing left. Add something above.',
    nolists: 'No list chosen', nolistsSub: 'Choose in the settings which lists appear here.', toSettings: 'Open settings',
    nolistsUser: 'A person with admin rights chooses in the settings which lists appear here.',
    listOff: 'This list is set to “Off” in the Family Lists settings.',
    unavailable: 'List not available', edit: 'Edit categories', limit: '{n} of max. {m}', newcat: 'Add category',
    save: 'Save', cancel: 'Cancel', other: 'always stays last', created: 'New: {x}', removed: 'Merged: {x}',
    nothing: 'Everything is sorted well already.', err: 'Error: ', slow: 'taking too long – try again later',
    sync: { off: 'Web page off', waiting: 'Web page waiting', ok: 'Web page in sync', error: 'Web page: error' },
    st: { off: 'Off', waiting: 'Waiting', ok: 'OK', error: 'Error' },
    syncnow: 'Sync now', up: 'Up', down: 'Down', del: 'Delete', name: 'Name',
    sListsT: 'Lists', sListsD: 'Choose for each list where it appears. Use the arrows to set the order.',
    search: 'Search list', shown: 'Shown', hidden: 'Off', mOff: 'Off', mHa: 'HA', mWeb: 'HA + Web',
    mHint: 'Off = nowhere · HA = Home Assistant only · HA + Web = also on the web page',
    managed: 'from Family Planer', webNotReady: 'The web page is not set up yet. Lists with “HA + Web” appear there as soon as it runs.',
    sCatsT: 'Categories', sCatsD: 'Items sort themselves into categories, like the aisles in a shop.',
    maxT: 'Maximum categories per list', maxD: 'Rarely used categories go into “Other”.',
    sWebT: 'Web page', sWebD: 'Shows the lists with “HA + Web” on your own secure page. There you can only tick items off.',
    webState: 'Web sync', last: 'Last sync: {x}', never: 'never', code: 'Error code: {x}',
    connT: 'Connection', connD: 'Set the address, service token and keys in the integration.', openInt: 'Open',
    now: 'just now', min: '{n} min ago', h: '{n} h ago', loadErr: 'Family Lists is not loaded.',
  },
};

export const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? '' : o[k]));
export const ICON = (s) => (/^mdi:[a-z0-9-]{1,60}$/.test(String(s || '')) ? s : 'mdi:tag-outline');
export const MAXC = [5, 10, 15, 20];
const ENTITY = /^todo\.[a-z0-9_]{1,200}$/;

/** Card options: unknown keys dropped, wrong values replaced by the defaults. */
export const CARD_DEFAULTS = Object.freeze({
  list: '', start_list: '', show_tabs: true, show_sync_status: true, compact: false, show_add: true,
  show_tools: true, show_done: true, columns: 'auto', background: 'transparent', height: '100%',
});
export function cardConfig(raw) {
  const c = raw && typeof raw === 'object' ? raw : {};
  const out = { ...CARD_DEFAULTS };
  for (const k of ['list', 'start_list']) if (typeof c[k] === 'string' && ENTITY.test(c[k])) out[k] = c[k];
  for (const k of ['show_tabs', 'show_sync_status', 'compact', 'show_add', 'show_tools', 'show_done']) if (typeof c[k] === 'boolean') out[k] = c[k];
  if (['auto', '1', '2', '3', 1, 2, 3].includes(c.columns)) out.columns = String(c.columns);
  if (['transparent', 'card'].includes(c.background)) out.background = c.background;
  if (typeof c.height === 'string' && /^(auto|\d{1,4}(\.\d+)?(px|vh|%|dvh|svh))$/.test(c.height.trim())) out.height = c.height.trim();
  return out;
}

/** Which lists a view shows, given the snapshot lists and the card's `list` option. */
export function visibleLists(lists, cfg) {
  if (cfg && cfg.list) return lists.filter((l) => l.id === cfg.list);
  return lists;
}

/** Selected list: the remembered one if still there, else start_list, else the first. */
export function pickList(lists, remembered, startList) {
  return lists.find((l) => l.id === remembered) || lists.find((l) => l.id === startList) || lists[0] || null;
}

/** Open items grouped like the panel: pending (not yet sorted) first, then categories in their order. */
export function groupItems(list, items) {
  const open = items.filter((i) => i.status === 'needs_action');
  const done = items.filter((i) => i.status === 'completed');
  const groups = new Map(list.categories.map((c) => [c.id, []]));
  const pending = [];
  open.forEach((i) => { const cid = list.map[i.summary]; if (cid && groups.has(cid)) groups.get(cid).push(i); else pending.push(i); });
  const sections = list.categories.filter((c) => groups.get(c.id).length).map((c) => ({ id: c.id, name: c.name, icon: c.icon, items: groups.get(c.id) }));
  return { pending, sections, open, done };
}

export function ago(iso, T, now = Date.now()) {
  if (!iso) return T.never;
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 90) return T.now;
  if (s < 3600) return fmt(T.min, { n: Math.round(s / 60) });
  return fmt(T.h, { n: Math.round(s / 3600) });
}

/** Move a shown list up or down in the settings; lists that are off stay at the end. */
export function moveList(rows, id, dir) {
  const shown = rows.filter((r) => r.mode !== 'off'); const off = rows.filter((r) => r.mode === 'off');
  const i = shown.findIndex((r) => r.id === id); const j = i + dir;
  if (i < 0 || j < 0 || j >= shown.length) return rows;
  [shown[i], shown[j]] = [shown[j], shown[i]];
  return [...shown, ...off];
}
