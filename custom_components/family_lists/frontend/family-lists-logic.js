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
    nothing: 'Alles ist schon gut sortiert.', err: 'Fehler: ', wait: 'Bitte kurz warten und dann nochmals versuchen.', slow: 'dauert zu lange – später nochmals versuchen',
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
    connT: 'Verbindung', connD: 'Adresse und Schlüssel stellst du in der Integration ein.', openInt: 'Öffnen',
    now: 'gerade eben', min: 'vor {n} Min.', h: 'vor {n} Std.', loadErr: 'Family Listen ist nicht geladen.',
    design: 'Design', designStd: 'Standard der Einstellungen', reset: 'Zurücksetzen', style: 'Stil',
    sLookT: 'Darstellung', sLookD: 'Design, Farben der Kategorien und wie lange Erledigtes sichtbar bleibt.',
    themeDefT: 'Standard-Design', themeDefD: 'Gilt für alle, die oben rechts (Palette) nichts gewählt haben.',
    planerMissing: 'Family Planer nicht gefunden – es gilt „Standard“.',
    ccT: 'Kategorie-Farben', ccD: 'Icon = farbiger Icon-Kreis · Karte = auch der Hintergrund der Kategorie ist gefärbt.',
    cc: { off: 'Aus', icon: 'Icon', card: 'Karte' },
    hideT: 'Erledigte ausblenden nach', hideD: 'Antippen erledigt sofort; so lange bleibt der Eintrag noch sichtbar (nochmals tippen = rückgängig).',
    hide: { 0: 'Sofort', 3: '3 s', 5: '5 s', 10: '10 s', '-1': 'Nie' },
    storeT: 'Laden-Reihenfolge für Lebensmittel', storeD: 'Lebensmittel-Listen zeigen die Kategorien wie im Laden: frisch zuerst, Tiefkühl am Schluss.',
    on: 'An', offW: 'Aus', storeBtn: 'Laden-Reihenfolge anwenden', before: 'Vorher', after: 'Nachher',
    resetNames: 'Namen auf Standard zurücksetzen', apply: 'Anwenden', applied: 'Laden-Reihenfolge angewendet.',
    iconColor: 'Icon & Farbe', autoColor: 'Automatisch', ticked: '„{i}“ erledigt', unticked: '„{i}“ wieder offen',
    pairBtn: 'Handy koppeln', pairT: 'Handy koppeln', pairD: 'Scanne den QR-Code mit der Kamera des Handys. Der Code gilt einmal und 10 Minuten.',
    decoyT: 'Fremden zeigen', decoyD: 'Wer die Webseite ohne gekoppeltes Gerät öffnet, sieht eine Tarnseite („leerer Kühlschrank“). Kühlschrank 5× antippen öffnet die Code-Eingabe (z. B. für die iPhone-App).',
    decoyOn: 'Tarnseite', decoyOff: 'Code-Eingabe',
    rename: 'Text ändern', more: 'Mehr', moveCat: 'Andere Kategorie', tick: 'Abhaken', renameT: 'Eintrag bearbeiten', renameD: 'Text korrigieren, z. B. wenn Alexa etwas falsch verstanden hat.',
    pairNameD: 'Wie soll das Gerät heissen? So erkennst du es später unter „Gekoppelte Geräte“.', pairMake: 'Code erstellen',
    clearing: 'Lösche {n} erledigte …', cleared: '{n} erledigte gelöscht.', clearPart: '{n} gelöscht, {m} konnten nicht gelöscht werden.', clearHidden: '{n} erledigte ausgeblendet – die Liste (z. B. Alexa) behält sie, hier erscheinen sie nicht mehr.',
    pairOr: 'Oder auf der Webseite eingeben:', pairLeft: 'Noch {m}:{s}', pairGone: 'Abgelaufen', pairNew: 'Neuer Code', pairName: 'Name des Geräts',
    pairDefault: 'Handy', pairIos: 'iPhone: nach dem Scan „Teilen → Zum Home-Bildschirm“ und den Code in der neuen App eingeben.',
    pairErr: 'Die Webseite ist nicht erreichbar – Code konnte nicht erstellt werden.', devT: 'Gekoppelte Geräte',
    devD: 'Handys und Computer, die die Webseite ohne Anmeldung öffnen dürfen. Entfernen wirkt sofort.', devNone: 'Noch kein Gerät gekoppelt.',
    devPaired: 'gekoppelt {d}', devSeen: 'zuletzt {d}', devRemove: 'Entfernen', devAll: 'Alle entfernen', devLoad: 'Geräte laden',
    idleT: 'Abmelden nach Nichtbenutzung', idleD: 'Ein Gerät, das so lange nicht geöffnet wurde, braucht einen neuen Code.',
    idle: { 0: 'Nie', 7: '7 T', 30: '30 T', 90: '90 T', 180: '6 M', 365: '1 J' }, accessMode: 'Anmeldung über Cloudflare Access – Geräte werden dort verwaltet.',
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
    nothing: 'Everything is sorted well already.', err: 'Error: ', wait: 'Please wait a moment and try again.', slow: 'taking too long – try again later',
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
    connT: 'Connection', connD: 'Set the address and keys in the integration.', openInt: 'Open',
    now: 'just now', min: '{n} min ago', h: '{n} h ago', loadErr: 'Family Lists is not loaded.',
    design: 'Design', designStd: 'Default of the settings', reset: 'Reset', style: 'Style',
    sLookT: 'Appearance', sLookD: 'Design, category colours and how long done items stay visible.',
    themeDefT: 'Default design', themeDefD: 'Used by everyone who has not picked a design top right (palette).',
    planerMissing: 'Family Planer not found – “Standard” is used.',
    ccT: 'Category colours', ccD: 'Icon = coloured icon circle · Card = the background of the category is coloured too.',
    cc: { off: 'Off', icon: 'Icon', card: 'Card' },
    hideT: 'Hide done items after', hideD: 'Tapping ticks off at once; the item stays visible this long (tap again = undo).',
    hide: { 0: 'At once', 3: '3 s', 5: '5 s', 10: '10 s', '-1': 'Never' },
    storeT: 'Store order for groceries', storeD: 'Grocery lists show the categories like in the shop: fresh first, frozen last.',
    on: 'On', offW: 'Off', storeBtn: 'Apply store order', before: 'Before', after: 'After',
    resetNames: 'Reset names to default', apply: 'Apply', applied: 'Store order applied.',
    iconColor: 'Icon & colour', autoColor: 'Automatic', ticked: '“{i}” done', unticked: '“{i}” open again',
    pairBtn: 'Pair phone', pairT: 'Pair a phone', pairD: 'Scan the QR code with the phone camera. The code works once and for 10 minutes.',
    decoyT: 'Show visitors', decoyD: 'Who opens the page without a paired device sees a decoy page (“empty fridge”). Tapping the fridge 5× opens the code field (e.g. for the iPhone app).',
    decoyOn: 'Decoy page', decoyOff: 'Code field',
    rename: 'Edit text', more: 'More', moveCat: 'Other category', tick: 'Tick off', renameT: 'Edit item', renameD: 'Fix the text, e.g. when a voice assistant got it wrong.',
    pairNameD: 'What should the device be called? That is how you find it later under “Paired devices”.', pairMake: 'Create code',
    clearing: 'Removing {n} done items …', cleared: '{n} done items removed.', clearPart: '{n} removed, {m} could not be removed.', clearHidden: '{n} done items hidden – the list (e.g. Alexa) keeps them, they no longer show here.',
    pairOr: 'Or enter it on the web page:', pairLeft: '{m}:{s} left', pairGone: 'Expired', pairNew: 'New code', pairName: 'Device name',
    pairDefault: 'Phone', pairIos: 'iPhone: after scanning, “Share → Add to Home Screen” and enter the code in the new app.',
    pairErr: 'The web page cannot be reached – no code was made.', devT: 'Paired devices',
    devD: 'Phones and computers that may open the web page without signing in. Removing works at once.', devNone: 'No device paired yet.',
    devPaired: 'paired {d}', devSeen: 'last seen {d}', devRemove: 'Remove', devAll: 'Remove all', devLoad: 'Load devices',
    idleT: 'Sign out when unused', idleD: 'A device not opened for this long needs a new code.',
    idle: { 0: 'Never', 7: '7 d', 30: '30 d', 90: '90 d', 180: '6 mo', 365: '1 y' }, accessMode: 'Sign-in through Cloudflare Access – devices are managed there.',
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
  theme: '', style: '', theme_picker: true, category_colors: '', hide_done_after: '', show_checkbox: false,
  page_background: false, item_button: 'edit', show_source: true, show_pair: true,
});
const THEMES_OK = ['ha', 'light', 'dark', 'rainbow', 'space', 'planer'];
const COLS_OK = ['auto', '1', '2', '3', '4'];
const STYLES_OK = ['standard', 'transparent', 'glass'];
export function cardConfig(raw) {
  const c = raw && typeof raw === 'object' ? raw : {};
  const out = { ...CARD_DEFAULTS };
  for (const k of ['list', 'start_list']) if (typeof c[k] === 'string' && ENTITY.test(c[k])) out[k] = c[k];
  for (const k of ['show_tabs', 'show_sync_status', 'compact', 'show_add', 'show_tools', 'show_done', 'theme_picker', 'show_checkbox', 'page_background', 'show_source', 'show_pair']) if (typeof c[k] === 'boolean') out[k] = c[k];
  if (THEMES_OK.includes(c.theme)) out.theme = c.theme;
  if (STYLES_OK.includes(c.style)) out.style = c.style;
  if (['off', 'icon', 'card'].includes(c.category_colors)) out.category_colors = c.category_colors;
  if ([0, 3, 5, 10, -1].includes(c.hide_done_after)) out.hide_done_after = c.hide_done_after;
  if (c.hide_done_after === 'never') out.hide_done_after = -1;
  if (COLS_OK.includes(String(c.columns))) out.columns = String(c.columns);
  if (['edit', 'move', 'both', 'none'].includes(c.item_button)) out.item_button = c.item_button;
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

/**
 * Items grouped like the panel: pending (not yet sorted) first, then categories in their order.
 * `fading` = uids just ticked off that stay in place until their delay is over; keepDone = done items stay in place.
 */
/**
 * Sort items into category sections. `pos` (uid -> index while the item was open) keeps a just-ticked item in its
 * place: some lists (e.g. CalDAV) move completed items to the end, which made the row jump while it fades out.
 */
export function groupItems(list, items, fading = new Set(), keepDone = false, pos = null) {
  const hidden = new Set(list.hidden_done || []);
  if (hidden.size) items = items.filter((i) => !(i.status === 'completed' && hidden.has(i.uid)));
  const inPlace = (i) => i.status === 'needs_action' || (i.status === 'completed' && (keepDone || fading.has(i.uid)));
  const idx = new Map(items.map((i, n) => [i.uid, n]));
  const key = (i) => (pos && i.status === 'completed' && pos.has(i.uid) ? pos.get(i.uid) - 0.5 : idx.get(i.uid));
  const open = items.filter(inPlace).sort((a, b) => key(a) - key(b));
  const done = items.filter((i) => !inPlace(i));
  const groups = new Map(list.categories.map((c) => [c.id, []]));
  const pending = [];
  open.forEach((i) => { const cid = list.map[i.summary]; if (cid && groups.has(cid)) groups.get(cid).push(i); else if (i.status === 'needs_action') pending.push(i); else (groups.get('other') || pending).push(i); });
  const sections = list.categories.filter((c) => groups.get(c.id).length).map((c) => ({ id: c.id, name: c.name, icon: c.icon, items: groups.get(c.id) }));
  const openCount = open.filter((i) => i.status === 'needs_action').length;
  return { pending, sections, open, done, openCount };
}

/** Number of category columns for the available width (px); a fixed card option wins. */
export function columnCount(width, setting = 'auto') {
  if (['1', '2', '3', '4'].includes(String(setting))) return Number(setting);
  const w = Number(width) || 0;
  if (w < 560) return 1;
  if (w < 900) return 2;
  if (w < 1300) return 3;
  return 4;
}

/**
 * Masonry: every card goes into the column that is shortest so far (ties: leftmost). Keeps the reading order
 * left to right / top to bottom, so the store order stays intact, and leaves no gaps under short cards.
 * heights: estimated card heights; returns an array of n arrays of card indexes.
 */
export function masonry(heights, n) {
  const cols = Array.from({ length: Math.max(1, n) }, () => []);
  const h = cols.map(() => 0);
  heights.forEach((ht, i) => {
    let c = 0;
    for (let k = 1; k < cols.length; k += 1) if (h[k] < h[c] - 0.5) c = k;
    cols[c].push(i); h[c] += ht;
  });
  return cols;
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
