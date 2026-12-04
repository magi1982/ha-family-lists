// Family Lists – sidebar panel. The whole UI lives in <family-lists-view> (shared with the dashboard card).
const V = new URL(import.meta.url).search;
await import(`./family-lists-view.js${V}`);

class FamilyListsPanel extends HTMLElement {
  constructor() {
    super();
    this._view = document.createElement('family-lists-view');
    this._view.setConfig({}, true);
  }
  connectedCallback() { if (!this._view.isConnected) { this.style.display = 'block'; this.style.minHeight = '100%'; this.style.background = 'var(--primary-background-color)'; this.append(this._view); } }
  set hass(h) { this._view.hass = h; }
  set narrow(n) { this._view.narrow = n; }
  set panel(_p) { /* nothing to configure */ }
}
if (!customElements.get('family-lists-panel')) customElements.define('family-lists-panel', FamilyListsPanel);
