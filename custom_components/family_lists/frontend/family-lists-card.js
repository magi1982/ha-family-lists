// Family Lists – dashboard card "custom:family-lists-card". Same UI as the panel (<family-lists-view>), no header.
// Loaded automatically by the integration (frontend extra module with a version query) – no manual resource needed.
const V = (/^\?v=\d{1,3}\.\d{1,3}\.\d{1,3}$/.exec(new URL(import.meta.url).search) || [''])[0]; // only ?v=x.y.z, nothing else
// eslint-disable-next-line no-unsanitized/method -- fixed relative path + validated version query (V)
const { CARD_DEFAULTS, cardConfig } = await import(`./family-lists-logic.js${V}`);
// eslint-disable-next-line no-unsanitized/method -- fixed relative path + validated version query (V)
await import(`./family-lists-view.js${V}`);

const de = () => String((document.documentElement && document.documentElement.lang) || navigator.language || 'de').toLowerCase().startsWith('de');
const LABELS = {
  de: {
    list: ['Nur diese Liste', 'Leer = alle Listen, die in Family Listen auf „HA“ oder „HA + Web“ stehen.'],
    start_list: ['Liste beim Öffnen', 'Diese Liste ist beim Öffnen gewählt; die Tabs bleiben.'],
    show_tabs: ['Tabs zeigen', 'Ein Knopf pro Liste mit der Zahl offener Einträge.'],
    show_sync_status: ['Web-Sync-Status zeigen', 'Oben rechts: ist die Webseite synchron?'],
    compact: ['Kompakt', 'Kleinere Abstände, Zeilen 48 statt 60 px.'],
    show_add: ['Feld „Was fehlt?“', 'Einträge direkt auf der Karte hinzufügen.'],
    show_tools: ['Knöpfe „Kategorien“ und „Optimieren“', 'Auf einem Küchen-Tablet oft nicht nötig.'],
    show_done: ['Bereich „Erledigt“', 'Abgehakte Einträge mit „Erledigte löschen“.'],
    columns: ['Spalten', 'Automatisch nach Platz (Handy 1, Tablet 2–3, breit 4) oder fest 1–4. Karten rücken ohne Lücken nach.'],
    background: ['Hintergrund', 'Transparent passt auf einen dunklen Ansichts-Hintergrund.'],
    height: ['Höhe', 'z. B. 100% (Panel-Ansicht), 100vh (Kiosk) oder 600px.'],
    theme: ['Design', 'Fest für diese Karte. Leer = Wahl der Person (Palette oben rechts) bzw. Standard aus den Einstellungen.'],
    style: ['Stil', 'Standard, Transparent oder Glas (durchscheinend mit Unschärfe). Leer = wie gewählt.'],
    theme_picker: ['Design-Wähler zeigen', 'Palette oben rechts; die Wahl gilt pro Benutzer.'],
    category_colors: ['Kategorie-Farben', 'Leer = wie in den Einstellungen. Icon = farbiger Kreis, Karte = auch der Hintergrund.'],
    hide_done_after: ['Erledigte ausblenden nach', 'Leer = wie in den Einstellungen. So lange bleibt ein abgehakter Eintrag sichtbar.'],
    show_checkbox: ['Kreis zum Abhaken zeigen', 'Standard aus: die ganze Zeile antippen.'],
    show_pair: ['„Handy koppeln“ zeigen', 'Knopf 📱 oben, damit man auch am Tablet ein Handy für die Webseite koppeln kann. Nur Admins und freigegebene Benutzer sehen ihn.'],
    show_source: ['Herkunft zeigen', 'Logo und Name der Integration (z. B. Alexa) statt des Listen-Icons.'],
    item_button: ['Knopf pro Eintrag', 'Bearbeiten = Text korrigieren (z. B. nach Alexa), Verschieben = andere Kategorie.'],
    page_background: ['Seitenhintergrund des Designs', 'Zeigt Sterne/Verläufe des Designs hinter der Karte. Aus = Hintergrund der Ansicht bleibt sichtbar.'],
    o: { edit: 'Bearbeiten', move: 'Verschieben', both: 'Beide', none: 'Keiner', auto: 'Automatisch', transparent: 'Transparent', card: 'Kartenfarbe', '': 'Wie Einstellungen', ha: 'Standard', light: 'Hell', dark: 'Dunkel', rainbow: 'Regenbogen', space: 'Weltall', planer: 'Wie Family Planer', standard: 'Standard', glass: 'Glas', off: 'Aus', icon: 'Icon', cardc: 'Karte', 0: 'Sofort', 3: '3 s', 5: '5 s', 10: '10 s', '-1': 'Nie' },
  },
  en: {
    list: ['Only this list', 'Empty = all lists set to “HA” or “HA + Web” in Family Lists.'],
    start_list: ['List on open', 'This list is selected when the card opens; the tabs stay.'],
    show_tabs: ['Show tabs', 'One button per list with the number of open items.'],
    show_sync_status: ['Show web sync status', 'Top right: is the web page in sync?'],
    compact: ['Compact', 'Less spacing, rows 48 instead of 60 px.'],
    show_add: ['“What do you need?” field', 'Add items directly on the card.'],
    show_tools: ['“Categories” and “Optimise” buttons', 'Often not needed on a kitchen tablet.'],
    show_done: ['“Done” section', 'Ticked items with “Clear done”.'],
    columns: ['Columns', 'Automatic by space (phone 1, tablet 2–3, wide 4) or fixed 1–4. Cards move up without gaps.'],
    background: ['Background', 'Transparent suits a dark view background.'],
    height: ['Height', 'e.g. 100% (panel view), 100vh (kiosk) or 600px.'],
    theme: ['Design', 'Fixed for this card. Empty = the person\'s choice (palette top right) or the default of the settings.'],
    style: ['Style', 'Standard, Transparent or Glass (see-through with blur). Empty = as chosen.'],
    theme_picker: ['Show design picker', 'Palette top right; the choice is saved per user.'],
    category_colors: ['Category colours', 'Empty = as in the settings. Icon = coloured circle, Card = the background too.'],
    hide_done_after: ['Hide done items after', 'Empty = as in the settings. How long a ticked item stays visible.'],
    show_checkbox: ['Show tick circle', 'Default off: tap the whole row.'],
    show_pair: ['Show “Pair phone”', 'Button 📱 at the top, so a phone can be paired for the web page from the tablet too. Only admins and allowed users see it.'],
    show_source: ['Show source', 'Logo and name of the integration (e.g. Alexa) instead of the list icon.'],
    item_button: ['Button per item', 'Edit = fix the text (e.g. after a voice assistant), Move = other category.'],
    page_background: ['Page background of the design', 'Shows stars/gradients of the design behind the card. Off = the view background stays visible.'],
    o: { edit: 'Edit', move: 'Move', both: 'Both', none: 'None', auto: 'Automatic', transparent: 'Transparent', card: 'Card colour', '': 'As in settings', ha: 'Standard', light: 'Light', dark: 'Dark', rainbow: 'Rainbow', space: 'Space', planer: 'Like Family Planer', standard: 'Standard', glass: 'Glass', off: 'Off', icon: 'Icon', cardc: 'Card', 0: 'At once', 3: '3 s', 5: '5 s', 10: '10 s', '-1': 'Never' },
  },
};

class FamilyListsCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._view = document.createElement('family-lists-view');
    this._card = document.createElement('ha-card');
    this._card.append(this._view);
    const style = document.createElement('style');
    style.textContent = `:host{display:block;height:var(--fl-height,100%)}
      ha-card{height:100%;overflow:hidden;display:flex;flex-direction:column}
      ha-card.transparent{background:none;border:none;box-shadow:none;--ha-card-background:transparent}
      family-lists-view{flex:1;min-height:0}`;
    this.shadowRoot.append(style, this._card);
  }
  setConfig(config) {
    if (config && typeof config !== 'object') throw new Error('Invalid configuration');
    const raw = { ...(config || {}) };
    if (typeof raw.hide_done_after === 'string' && /^-?\d+$/.test(raw.hide_done_after)) raw.hide_done_after = Number(raw.hide_done_after);
    this._config = cardConfig(raw);
    this.style.setProperty('--fl-height', this._config.height === 'auto' ? 'auto' : this._config.height);
    this._card.classList.toggle('transparent', this._config.background === 'transparent');
    this._view.setConfig(this._config, false);
  }
  set hass(h) { this._view.hass = h; }
  getCardSize() { return 8; }
  getGridOptions() { return { columns: 'full', rows: 8, min_rows: 4 }; }
  static getStubConfig() { return { show_tabs: true, show_sync_status: true, theme_picker: true }; }
  static getConfigForm() {
    const L = LABELS[de() ? 'de' : 'en'];
    const bool = (name) => ({ name, selector: { boolean: {} } });
    return {
      schema: [
        { name: 'list', selector: { entity: { domain: 'todo' } } },
        { name: 'start_list', selector: { entity: { domain: 'todo' } } },
        { type: 'grid', name: '', schema: [bool('show_tabs'), bool('show_sync_status'), bool('show_add'), bool('show_tools'), bool('show_done'), bool('compact'), bool('theme_picker'), bool('show_checkbox'), bool('page_background'), bool('show_source'), bool('show_pair')] },
        { name: 'theme', selector: { select: { mode: 'dropdown', options: ['', 'ha', 'light', 'dark', 'rainbow', 'space', 'planer'].map((v) => ({ value: v, label: L.o[v] })) } } },
        { name: 'style', selector: { select: { mode: 'dropdown', options: ['', 'standard', 'transparent', 'glass'].map((v) => ({ value: v, label: L.o[v] })) } } },
        { name: 'category_colors', selector: { select: { mode: 'dropdown', options: [['', ''], ['off', 'off'], ['icon', 'icon'], ['card', 'cardc']].map(([v, k]) => ({ value: v, label: L.o[k] })) } } },
        { name: 'hide_done_after', selector: { select: { mode: 'dropdown', options: [['', ''], [0, 0], [3, 3], [5, 5], [10, 10], [-1, '-1']].map(([v, k]) => ({ value: v === '' ? '' : String(v), label: L.o[k] })) } } },
        { name: 'item_button', selector: { select: { mode: 'dropdown', options: ['edit', 'move', 'both', 'none'].map((v) => ({ value: v, label: L.o[v] })) } } },
        { name: 'columns', selector: { select: { mode: 'dropdown', options: ['auto', '1', '2', '3', '4'].map((v) => ({ value: v, label: L.o[v] || v })) } } },
        { name: 'background', selector: { select: { mode: 'dropdown', options: ['transparent', 'card'].map((v) => ({ value: v, label: L.o[v] })) } } },
        { name: 'height', selector: { text: {} } },
      ],
      computeLabel: (s) => (L[s.name] ? L[s.name][0] : undefined),
      computeHelper: (s) => (L[s.name] ? L[s.name][1] : undefined),
      assertConfig: (c) => { if (c && typeof c !== 'object') throw new Error('Invalid configuration'); },
    };
  }
}
if (!customElements.get('family-lists-card')) customElements.define('family-lists-card', FamilyListsCard);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'family-lists-card')) {
  window.customCards.push({
    type: 'family-lists-card',
    name: de() ? 'Family Listen' : 'Family Lists',
    description: de() ? 'Alle Listen mit Kategorien: abhaken, hinzufügen, verschieben – wie das Panel, als Karte.'
      : 'All lists with categories: tick off, add, move – like the panel, as a card.',
    preview: true,
    documentationURL: 'https://github.com/magi1982/ha-family-lists#dashboard-card',
  });
}
export { CARD_DEFAULTS };
