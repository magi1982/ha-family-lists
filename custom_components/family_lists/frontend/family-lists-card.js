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
    columns: ['Spalten', 'Kategorien in automatisch, 1, 2 oder 3 Spalten.'],
    background: ['Hintergrund', 'Transparent passt auf einen dunklen Ansichts-Hintergrund.'],
    height: ['Höhe', 'z. B. 100% (Panel-Ansicht), 100vh (Kiosk) oder 600px.'],
    o: { auto: 'Automatisch', transparent: 'Transparent', card: 'Kartenfarbe' },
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
    columns: ['Columns', 'Categories in automatic, 1, 2 or 3 columns.'],
    background: ['Background', 'Transparent suits a dark view background.'],
    height: ['Height', 'e.g. 100% (panel view), 100vh (kiosk) or 600px.'],
    o: { auto: 'Automatic', transparent: 'Transparent', card: 'Card colour' },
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
    this._config = cardConfig(config);
    this.style.setProperty('--fl-height', this._config.height === 'auto' ? 'auto' : this._config.height);
    this._card.classList.toggle('transparent', this._config.background === 'transparent');
    this._view.setConfig(this._config, false);
  }
  set hass(h) { this._view.hass = h; }
  getCardSize() { return 8; }
  getGridOptions() { return { columns: 'full', rows: 8, min_rows: 4 }; }
  static getStubConfig() { return { show_tabs: true, show_sync_status: true }; }
  static getConfigForm() {
    const L = LABELS[de() ? 'de' : 'en'];
    const bool = (name) => ({ name, selector: { boolean: {} } });
    return {
      schema: [
        { name: 'list', selector: { entity: { domain: 'todo' } } },
        { name: 'start_list', selector: { entity: { domain: 'todo' } } },
        { type: 'grid', name: '', schema: [bool('show_tabs'), bool('show_sync_status'), bool('show_add'), bool('show_tools'), bool('show_done'), bool('compact')] },
        { name: 'columns', selector: { select: { mode: 'dropdown', options: ['auto', '1', '2', '3'].map((v) => ({ value: v, label: L.o[v] || v })) } } },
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
