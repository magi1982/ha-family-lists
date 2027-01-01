# Changelog

## 0.6.3 – 2027-01-01
- **Web page is emptied:** when you switch the web sync off, change its address or delete the integration, Family Lists removes the lists from the web page and signs out every phone.
- **Ticks are not lost:** when a shared list does not answer, for example after a restart, ticks made on the phone stay until the list is back (up to 15 minutes).
- **Long texts with emoji** no longer stop the web sync.
- **Rights of Home Assistant:** a user who may not see or change a to-do list cannot do so in Family Lists.
- **Web page limits:** the limit for wrong codes counts per IPv6 network, not per address. *Publish the worker again to use this.*
- **Less data:** the sensor *Web sync* no longer stores its time stamps in the history. The log no longer contains the entity id of a list.
- Updated the development tools with known gaps (wrangler, ESLint).

## 0.6.2 – 2026-12-14
- **Privacy: diagnostics without user ids.** The option *Pairing allowed for* stores Home Assistant user ids. The diagnostics file now shows only how many users are allowed, not their ids.
- **Clean removal:** when you delete the integration, it also deletes its stored data (`.storage/family_lists.<entry_id>`: lists, categories, paired devices).
- **No access to Family Planer internals:** the design "Like Family Planer" now comes from the public websocket command `family_planer/design` (Family Planer 0.26.1 or later). Lists no longer reads the `runtime_data` of the Family Planer. With an older Family Planer, "Standard" is used.
- Tests for these changes.

## 0.6.1 – 2026-12-14
- **New option "Pairing allowed for"** (*Configure → Pairing allowed for*): choose Home Assistant users that may pair phones besides admins, e.g. the family tablet. Default: empty, so only admins pair phones as before. Only active people are listed; they are stored by user id (at most 20).
- The server checks the right for every pairing code. The panel and the card show the 📱 button only to admins and allowed users (new snapshot field `can_pair`). Removing devices stays admin-only.

## 0.6.0 – 2026-12-14
- **Panel in the shared design of all apps:** the same app header instead of the blue bar – name, sync state, ⋮ menu and ⚙ settings, with a 3 px accent line (violet, magenta, orange, teal).
- **⋮ menu:** *Categories*, *Optimise*, *Pair phone* and *Design* moved from the list card and the header into the menu.
- **One control per row:** tap the circle to tick an item off. Tap the text to edit it; the edit dialog has *Other category* to move it. The pencil and move buttons in the panel rows are gone.
- The dashboard card keeps its options (`show_tools`, `item_button`) and looks the same as before.

## 0.5.3 – 2026-12-14
- **Security: only admins pair phones.** A paired phone can read every shared list for a long time, so only Home Assistant admins can make a pairing code now. Other users do not see the 📱 button.
- **Security: cooldown for "Optimise" and "Sync now".** Every user can still use them, but at most once in 30 seconds (per list for "Optimise"). Too soon, the page says "Please wait a moment".
- **Worker 0.5.1:** a pairing code allows 3 tries per address and 20 in total. A stranger with wrong codes can no longer use up the code of your family. Requests for data are rate-limited per address before the device key is checked. Paste the new `worker/dist/worker.js` into Cloudflare to get this.
- CI: exact versions for bandit, eslint and the eslint plugin. Bandit now also checks low findings; the vendored QR code file is skipped.
- Code: no `assert` in the integration code any more.

## 0.5.2 – 2026-12-06
- **Release zip for HACS:** every release now has the file `family_lists.zip`. HACS downloads this file (`hacs.json`: `zip_release`). GitHub counts the downloads per release. Install and update stay the same.
- Tests: `hacs.json` and the release workflow are checked for the zip.

## 0.5.1 – 2026-12-06
- **Marketplace ready:** README (English and German) with "At a glance" (what it does, who it is for, what it replaces), quick start, compatibility and FAQ.
- **`llms.txt`:** a short summary for AI assistants. A documentation website on GitHub Pages (English and German) is built from the README.
- Issue templates for bugs and ideas, `CONTRIBUTING.md`.
- Tests: version, changelog and the new findability files are checked.

## 0.5.0
- **Renew the Cloudflare Access token in Home Assistant:** when Cloudflare Access refuses the service token (401, 403 or a login redirect), Home Assistant shows a notice under *Settings → Devices & services* and asks for a new token. The web page works again without opening the options.
- The log says once when the web sync works again after errors.
- Icons of the sensor *Web sync* follow its state (off, waiting, ok, error).
- README: data updates, supported lists, use cases with an example automation, troubleshooting, known limitations and removal (English and German).
- `quality_scale.yaml`: the integration meets every rule of the Home Assistant quality scale up to **Platinum** (self-assessed; rules that do not apply are marked exempt with a reason).
- Tests: new tests that run inside Home Assistant (setup, options, reauthentication, sorting, panel API, web sync, sensor, diagnostics); the setup dialog is fully covered and total coverage ≥ 95 % is checked in CI. The whole integration passes `mypy --strict`.

## 0.4.3
- *Clear done* on lists that keep completed items (e.g. Alexa reports success but the items come back): whatever is
  still there after the refresh is **hidden** in the panel, the card and on the web page. An item that is ticked open
  again shows again.
- The dashboard no longer jumps to the top while the list updates (e.g. during *Clear done*), so scrolling keeps working.
- **Pair phone** 📱 is now also in the dashboard card (option `show_pair`, default on) – e.g. on a kitchen tablet.

## 0.4.2
- **Categories without gaps (masonry):** every category card moves up into the shortest column, so short cards no
  longer leave empty space next to long ones. The store order stays (left to right). The number of columns follows the
  available width – phone 1, tablet 2–3, wide 4 – and changes when a tablet is turned. Card option `columns` now also
  accepts `4`.
- **Decoy page for visitors:** who opens the web page without a paired device sees a harmless page
  (“Nothing to see here – just an empty fridge.”) without any hint of lists or Home Assistant. The QR link pairs as
  before; tapping the fridge 5× opens the code field (needed for the iPhone Home Screen app). Setting in the panel
  under ⚙ → *Paired devices* → *Show visitors*: decoy page or code field. This hides the purpose of the page; the
  protection itself stays the pairing code and the device key.
- Fix: *Sign out when unused* was not saved from the settings page.

## 0.4.1
- **List source:** tabs, list header and settings show the official logo of the integration the list comes from
  (e.g. Alexa, CalDAV, Google Tasks) with its name, instead of the repeated list icon. Card option `show_source`.
- Home Screen icon on iPhone and Android: the Family Lists logo as PNG (was a plain letter), app name *Family Listen* / *Family Lists*.
- Keys pasted with a space or line break are accepted.
- *Clear done* removes done items in small batches and reports how many were removed. With some lists (e.g. Alexa) the
  single `remove_completed_items` call failed for many items, so nothing was removed and the items came back.
- A ticked item stays in its place while it fades out (some lists move completed items to the end).
- The flash and progress bar no longer start again when the list refreshes during the delay (panel, card and web page).
- **Edit an item's text** (✏️): fix what a voice assistant misheard. In the dashboard card it replaces the move button
  (new option `item_button`: `edit`, `move`, `both`, `none`); the panel shows both.
- *Pair phone* asks for the device name first (required, no suggestion); the name is shown under *Paired devices*.

## 0.4.0
**Web page: sign-in with a one-time pairing code – no Cloudflare Access needed.** ⚠ Update the web page too (see below).
- **Pair phone** (📱 in the panel, every user): QR code + 6-digit code, valid once, 10 minutes, 3 tries. Scanning opens
  the page and pairs the phone; on iPhone it guides through *Add to Home Screen*. Paired devices are listed under
  ⚙ → *Paired devices* (remove one or all, *Sign out when unused*: never … 1 year, default 90 days).
- The page now runs on **Cloudflare Pages** (`worker/dist/_worker.js`) – a custom domain works with a CNAME at any DNS
  provider, updates deploy automatically from GitHub. The Worker way still works; Cloudflare Access stays available
  (set `ACCESS_AUD`), the Access service token in Home Assistant is now optional.
- **Designs like Family Planer:** Standard (follows HA), Light, Dark, Rainbow, Space – each as Standard, Transparent or
  Glass. Picker 🎨 in the panel, card and web page; saved per Home Assistant user (web: per device). Default in the
  settings, including *Like Family Planer*.
- **Category icons and colours:** every category has its own icon and colour (48 icons, 16 colours, editable).
  Setting *Category colours*: off, icon or card (tinted card with a large watermark icon).
- **Store order** for grocery lists: 16 categories in the order of a Swiss supermarket. Automatic for new grocery lists;
  lists changed by hand only via *Apply store order* with a before/after preview. Empty categories are hidden.
- **Tap to tick off:** no checkbox; the item stays struck through with a progress bar and hides after a delay
  (*Hide done items after*: at once, 3, 5, 10 s or never). Tap again to undo. Same on the web page.
- New card options: `theme`, `style`, `theme_picker`, `category_colors`, `hide_done_after`, `show_checkbox`, `page_background`.
- Web page: `robots.txt` and `X-Robots-Tag: noindex` keep search engines and AI crawlers out.
- QR codes are made in Home Assistant (vendored Project Nayuki QR generator, MIT) – no online service.

**Upgrade the web page:** run [`worker/schema.sql`](worker/schema.sql) again in the D1 console (adds three tables).
New setup with Pages: see README → *Web page*. Keeping the Worker: paste the new `worker/dist/worker.js`.
The new page still accepts Home Assistant 0.3.0; the new Home Assistant part needs the new page.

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
