# Changelog

## 0.3.0
- **Dashboard card `custom:family-lists-card`** – the same lists as the panel, without a header, for dashboards and
  kiosk tablets. Fills the full height in a panel view and scrolls inside; touch targets ≥ 48 px; follows the theme.
  Options with a visual editor: `list`, `start_list`, `show_tabs`, `show_sync_status`, `compact`, `show_add`,
  `show_tools`, `show_done`, `columns`, `background`, `height`.
- The integration loads the card itself (no manual resource) with the version in the URL.
- Panel and card share one component (`family-lists-view`); the DOM is built with `textContent` only – no HTML sinks.
  ESLint `no-unsanitized` is now an error.
- Sidebar entry and title: **Family Listen** (German) / **Family Lists** (English).
- `worker/dist/worker.js`: the whole Worker as one file to paste into the Cloudflare dashboard (no Node.js needed);
  a test runs it against a D1-like SQLite database.
- README: setup in the Cloudflare dashboard (way A) next to wrangler (way B).
## 0.2.0
- **Settings page in the panel** (⚙, admins only): choose for every list *Off*, *HA* (panel only) or *HA + Web*
  (also on the web page), set the order with arrows, search, category limit (5/10/15/20), web sync state and a link
  to the connection settings.
- Lists managed by Family Planer (chores, reminders) start switched off; other new lists start with *HA + Web*.
  Lists left out in 0.1.0 stay off. Shopping lists come first by default.
- **New panel look** (Home Assistant colours, light and dark): list chips wrap instead of being cut off, cards with
  title, list groups with 54 px rows, long items wrap, dialogs as bottom sheets on phones. Checked at 390 px and desktop.
- New logo (icon, logo, dark logo); the web page uses the same icon.
- The options flow keeps only the AI task and the web connection; list choice moved to the panel.

## 0.1.0
First release – the *Smart lists* module of Family Planer as its own integration, plus a secure web page.

- **All to-do lists** in a new sidebar panel *Lists*; new lists are added automatically, private lists can be left out.
- **Self-sorting categories** (built-in German/English knowledge, learned moves, 5–20 categories per list, optional AI).
- Panel: tabs, add, tick off, move, edit categories, optimise; follows the Home Assistant theme and works on phones.
- **Web page (optional)**: Cloudflare Worker behind Cloudflare Access, mobile first, light/dark, home-screen app; tick off items.
- **Security**: outgoing connections only, HMAC signatures in both directions with replay protection, strict schemas,
  only own random ids accepted, CSP without inline code, CSRF protection, rate limit, no logs.
- Diagnostic sensor *Web sync*, diagnostics without secrets.
