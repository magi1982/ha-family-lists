<p align="center">
  <img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/banner.png" width="100%" alt="Family Lists – lists that sort themselves">
</p>

<h1 align="center">Lists that sort themselves – like the aisles in your shop.</h1>

<p align="center">
  <a href="https://github.com/magi1982/ha-family-lists/releases"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fmagi1982%2Fha-family-lists%2Fmain%2Fcustom_components%2Ffamily_lists%2Fmanifest.json&amp;query=%24.version&amp;label=version&amp;color=1E63E9&amp;style=for-the-badge" alt="Version"></a>
  <a href="https://www.home-assistant.io/"><img src="https://img.shields.io/badge/Home%20Assistant-2026.3%2B-18A0D8?style=for-the-badge" alt="Home Assistant"></a>
  <a href="https://github.com/magi1982/ha-family-lists/actions/workflows/validate.yml"><img src="https://img.shields.io/github/actions/workflow/status/magi1982/ha-family-lists/validate.yml?branch=main&amp;label=CI&amp;style=for-the-badge" alt="CI"></a>
  <a href="https://github.com/magi1982/ha-family-lists/actions/workflows/security.yml"><img src="https://img.shields.io/github/actions/workflow/status/magi1982/ha-family-lists/security.yml?branch=main&amp;label=Security&amp;style=for-the-badge" alt="Security"></a>
  <a href="https://github.com/magi1982/ha-family-lists/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-2DA44E?style=for-the-badge" alt="License: MIT"></a>
</p>

<p align="center">
  <a href="README.md"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/pill-en-on.png" height="32" alt="English"></a>
  <a href="README.de.md"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/pill-de-off.png" height="32" alt="Deutsch"></a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/stats-en-dark.png">
  <img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/stats-en-light.png" width="100%" alt="Key figures">
</picture>

Smart lists for Home Assistant: **every to-do list** (shopping, DIY store, to-dos …) in one sidebar panel, with items
that **sort themselves into categories** – like the aisles in a shop. Optionally, the lists appear on **your own,
secure web page** (Cloudflare), where family members without Home Assistant access can tick items off on their phone.

> Family Lists is the successor of the *Smart lists* module of [Family Planer](https://github.com/magi1982/ha-family-planer).

> The screenshots show the German interface with sample data. With Home Assistant set to English, everything appears in English.

<!-- magi-glance:start -->
### At a glance

- **What it does:** Family Lists shows every to-do list of Home Assistant in one panel and sorts the items into categories, like the aisles in a shop. A dashboard card and an optional secure web page are included.
- **Who it is for:** Households that share shopping or to-do lists and want them sorted – also for family members without a Home Assistant login.
- **What it replaces:** It is not a new list service. It works on top of the lists you already have (for example Microsoft To Do, Google Tasks, Bring!, Todoist or the local shopping list).
<!-- magi-glance:end -->

## Highlights

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/tiles-en-dark.png">
  <img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/tiles-en-light.png" width="100%" alt="Highlights">
</picture>

<p align="center">
  <a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=magi1982&repository=ha-family-lists&category=integration"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/btn-install-en.png" height="48" alt="Add to Home Assistant"></a>
  <a href="https://buymeacoffee.com/magibuilds"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/btn-coffee-en.png" height="48" alt="Buy me a coffee"></a>
</p>

| | |
|---|---|
| **Lists** | All `todo.*` entities (Microsoft To Do, Google Tasks, Bring!, AnyList, Todoist, HA shopping list …). New lists are added automatically; private lists can be left out. |
| **Categories** | Built-in knowledge (German/English: groceries, drugstore, household, tools, screws, paint, garden …), learns from every move, at most 5–20 categories per list, optional AI for unknown items. |
| **Panel** | Sidebar entry *Family Lists*: tabs per list, add, tick off, move, edit categories, optimise. Follows the HA theme (light/dark), works on phones. |
| **Dashboard card** | `custom:family-lists-card` – the same lists for dashboards and kiosk tablets. |
| **Web page** | Optional. Cloudflare Pages on your own subdomain. Phones are paired once with a QR code from the panel – no account, no password. Mobile first, the same designs, installable on the home screen. Only ticking off – no adding. |
| **Requirements** | Home Assistant 2026.3 or newer. No Python packages. Web page: a free Cloudflare account and a (sub)domain at any DNS provider. |

## Contents
- [Installation](#installation)
- [Panel](#panel)
- [Dashboard card](#dashboard-card)
- [Settings](#settings)
- [Web page](#web-page)
- [How the web sync is secured](#how-the-web-sync-is-secured)
- [Privacy](#privacy)
- [Data updates](#data-updates) · [Supported lists](#supported-lists) · [Use cases](#use-cases-and-examples) · [Troubleshooting](#troubleshooting) · [Limitations](#known-limitations) · [Remove](#remove-the-integration)
- [Development](#development)
- [Credits](#credits)

## Installation

<p align="center">
  <a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=magi1982&repository=ha-family-lists&category=integration"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/btn-install-en.png" height="48" alt="Add to Home Assistant"></a>
  <a href="https://buymeacoffee.com/magibuilds"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/btn-coffee-en.png" height="48" alt="Buy me a coffee"></a>
</p>

  <ul>
    <li><b>Home Assistant 2026.11 and newer:</b> <i>Settings → Marketplace</i> → search “Family Lists” → install. Not in the catalogue yet? <i>Marketplace → Add from link</i> → <code>https://github.com/magi1982/ha-family-lists</code></li>
    <li><b>Home Assistant 2026.3 – 2026.10:</b> HACS → ⋮ → <i>Custom repositories</i> → <code>https://github.com/magi1982/ha-family-lists</code>, type <i>Integration</i> → install → restart Home Assistant.</li>
  </ul>
  <p><b>Then:</b> <i>Settings → Devices &amp; services → Add integration → Family Lists</i>.</p>

The sidebar now shows **Family Lists** (in German: **Family Listen**).

## Panel
- **Tabs** for every list with the number of open items; the last chosen list is remembered.
- **Add** an item at the top; it is sorted at once.
- **Header:** the same app header as all apps (name, sync state, ⋮ menu, ⚙ settings) with a 3 px accent line.
  The ⋮ menu holds *Categories*, *Optimise*, *Pair phone* and *Design*.
- **Tap the circle** to tick an item off. The row stays struck through with a short progress bar
  (default 5 s, see *Hide done items after*), then moves to *Done*. Tap again in that time to undo.
- **Tap the text** to edit an item. In the same dialog, *Other category* moves it – the list remembers it for next time.
- **Categories** (⋮ menu): rename, reorder, add, delete, pick an **icon and colour** (48 icons). *Other* always stays last.
- **Store order** for grocery lists: the 16 categories in the order of a Swiss supermarket (flowers, fruit & veg,
  bread … frozen, drugstore, household, pets, other). New grocery lists get it automatically; lists you changed by hand
  only via *Apply store order*, with a before/after preview. Empty categories are hidden, the order stays.
- **Optimise** (⋮ menu): sorts everything again and (if an AI task is set) asks the AI about unknown items. Runs in the background.
- **Design** (⋮ menu): *Standard* (follows Home Assistant), *Light*, *Dark*, *Rainbow*, *Space*, each as
  *Standard*, *Transparent* or *Glass* – the same designs as Family Planer. The choice is saved **per Home Assistant user**.
- **Pair phone** (📱 top right, admins and allowed users): QR code for the web page, see [Web page](#web-page). Only admins and the users in *Pairing allowed for* pair phones, because a paired phone can read all shared lists.
- Top right: state of the web page (*in sync* / *error*); tap it to sync now. ⚙ opens the settings (admins only).

## Dashboard card
`custom:family-lists-card` shows the same lists as the panel, without a header – for dashboards and kiosk tablets.
The integration loads it by itself; it appears in the card picker as **Family Lists**.

```yaml
type: custom:family-lists-card
show_tabs: true
show_sync_status: true
show_tools: false     # hide "Categories" and "Optimise" on a kitchen tablet
height: 100vh         # fill the screen in a kiosk panel view
```

| Option | Default | Meaning |
|---|---|---|
| `list` | – | Show only this list (`todo.…`). Empty = all lists set to *HA* or *HA + Web*. |
| `start_list` | – | List selected when the card opens; the tabs stay. |
| `show_tabs` | `true` | One button per list with the number of open items. |
| `show_sync_status` | `true` | Web sync state top right. |
| `compact` | `false` | Less spacing, rows 48 instead of 60 px. |
| `show_add` | `true` | "What do you need?" field. |
| `show_tools` | `true` | "Categories" and "Optimise" buttons. |
| `show_done` | `true` | "Done" section with "Clear done". |
| `columns` | `auto` | Categories in `auto`, `1`, `2` or `3` columns. |
| `background` | `transparent` | `transparent` (suits a dark view background) or `card`. |
| `height` | `100%` | `100%` in a panel view, `100vh` in a kiosk, or e.g. `600px`. |
| `theme` | – | Fix the design: `ha`, `light`, `dark`, `rainbow`, `space`. Empty = choice of the user / default. |
| `style` | – | `standard`, `transparent` or `glass`. |
| `theme_picker` | `true` | 🎨 button in the card. |
| `category_colors` | – | `off`, `icon` or `card` (tinted card with a large watermark icon). Empty = setting. |
| `hide_done_after` | – | Seconds a ticked item stays visible: `0`, `3`, `5`, `10` or `-1` (never hide). Empty = setting. |
| `show_checkbox` | `false` | Show a round checkbox in front of every item. |
| `page_background` | `false` | Paint the design's page background behind the card. |
| `item_button` | `edit` | Button on every item: `edit` (fix the text, e.g. after a voice assistant), `move` (other category), `both` or `none`. The panel always shows both. |
| `show_source` | `true` | Logo and name of the integration the list comes from (e.g. Alexa) instead of the list icon. |
| `show_pair` | `true` | 📱 *Pair phone* button at the top of the card. |

The card never shows the settings page; lists are chosen in the panel (⚙).

## Settings
**In the panel** (⚙ top right, admins only):

| Setting | Meaning |
|---|---|
| **Lists** | For every list: *Off* (nowhere), *HA* (panel only) or *HA + Web* (also on the web page). Arrows set the order; a search field helps with many lists. Lists of Family Planer (chores, reminders) start *Off*, other new lists *HA + Web*. |
| **Default design** | Design and style for everyone who has not picked one, or *Like Family Planer*. |
| **Category colours** | *Off*, *Icon* (coloured icon) or *Card* (tinted card with watermark icon). |
| **Hide done items after** | *At once*, 3 s, 5 s, 10 s or *Never* (done items stay in place, struck through). |
| **Maximum categories per list** | 5, 10, 15 or 20. Rarely used categories are merged in a sensible order. |
| **Store order for groceries** | On/off. |
| **Web page** | State of the web sync, *Sync now*, and a link to the connection settings. |
| **Paired devices** | Phones and computers that may open the web page; remove one or all (works at once). *Sign out when unused*: never, 7, 30, 90 days, 6 months or 1 year. |

**In the integration** (*Settings → Devices & services → Family Lists → Configure*):

| Setting | Meaning |
|---|---|
| **AI task** (optional) | Only for *Optimise*. The AI may only suggest category *names*; it can never trigger an action. |
| **Web sync on** | Emergency switch: off stops every connection at once. |
| **Address of the page** | Only `https://` with a domain name (no IP, port, path or login). |
| **Access service token** (optional) | Only if you put Cloudflare Access in front instead of pairing codes. |
| **Sync interval** | 30–900 s for fetching ticks. Changes in Home Assistant are sent within seconds. |
| **Pairing allowed for** | Home Assistant users that may pair phones besides admins, e.g. the user of the family tablet. Default: empty (admins only). Only active people are listed. Whoever may pair can give any phone lasting access to all shared lists. Allow only the family tablet. Removing devices stays admin-only. |
| **Create new signing keys** | Creates two new keys (shown once). The old ones stop working immediately. |

A diagnostic sensor **Web sync** shows `off`, `waiting`, `ok` or `error` (with the last error code, never content).

## Web page
The page runs on **Cloudflare Pages** (free) under your own subdomain, e.g. `lists.example.org`. Your domain can stay at
any DNS provider – one CNAME record is enough. Phones are **paired once with a code** from Home Assistant; there are no
accounts or passwords. Everything happens in the browser; no Node.js needed.

### 1. Database
*Storage & Databases → D1 → Create*, name `family-lists`. Open *Console*, paste the content of
[`worker/schema.sql`](worker/schema.sql) and run it (safe to run again after an update).

### 2. Pages project
1. *Workers & Pages → Create → Pages → Import an existing Git repository* → GitHub → your fork of this repository
   (or this repository). GitHub asks once to allow Cloudflare – give it access to **this repository only**.
2. Project name e.g. `familylists`, production branch `main`, framework *None*, build command **empty**,
   build output directory **`worker/dist`** → *Save and Deploy*. (The folder contains `_worker.js`; Pages runs it.)
3. *Settings → Bindings → Add → D1 database*: variable name `DB`, database `family-lists`.
4. *Custom domains → Set up a custom domain* → `lists.example.org` → *My DNS provider*. Cloudflare shows the CNAME
   target (e.g. `familylists-abc.pages.dev`). Add this CNAME record at your DNS provider.

Updates come automatically with every new version of this repository on `main`.

### 3. Keys
In Home Assistant: *Family Lists → Configure → Web page*: switch on, enter the address (`https://lists.example.org`),
leave the Access fields empty, submit. Home Assistant shows two keys **once**. In the Pages project:
*Settings → Variables and Secrets → Add* (type **Secret**):

| Name | Value |
|---|---|
| `KEY_REQUEST` | first key from Home Assistant |
| `KEY_RESPONSE` | second key from Home Assistant |

Then *Deployments → ⋯ → Retry deployment* once, so the secrets are active. Within a minute the sensor shows `ok`.

### 4. Pair a phone
In the panel tap **📱 Pair phone** (admins; other users only when they are in *Configure → Pairing allowed for*, e.g. the family tablet). Scan the QR code with the phone camera – done; or open the page and type the
6-digit code. The code works **once**, for **10 minutes** and **3 tries** per address (20 in total).
- **iPhone:** a Home Screen app has its own storage. After scanning, Safari shows *Share → Add to Home Screen*;
  open the new app and type the code shown (or choose *Use only here in the browser*).
- Android/desktop: scanning is enough; *Install app* or *Add to Home Screen* afterwards.

The phone stays paired until you remove it under ⚙ → *Paired devices*, or until it was not opened for longer than
*Sign out when unused*.

**Visitors without a paired device** see a decoy page (“Nothing to see here – just an empty fridge.”). Tap the fridge 5× to open the code field, e.g. in the iPhone Home Screen app. Setting: ⚙ → *Paired devices* → *Show visitors*.

<details><summary>Alternative: Cloudflare Access instead of pairing codes</summary>

If your domain is on Cloudflare, you can put Cloudflare Access in front (e-mail one-time PIN): create a service token
and a self-hosted Access application with an *Allow* (e-mails) and a *Service Auth* policy, set the variables
`ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `SERVICE_TOKEN_CLIENT_ID` and `ALLOWED_EMAILS`, and enter the service token in
Home Assistant. With `ACCESS_AUD` set the page uses Access and pairing is off. The old way with a Worker
(`worker/dist/worker.js` pasted into the dashboard, or `wrangler`) still works the same.
</details>

## How the web sync is secured
- **The house stays closed.** Home Assistant only makes outgoing HTTPS requests. No open port, no webhook, no VPN; the page has no address of and no key for your home.
- **Pairing instead of passwords.** A code is made in Home Assistant with the OS random source; only its HMAC leaves the house. Only Home Assistant admins and the users in *Pairing allowed for* (default: nobody) can make a code; only admins remove devices. It works once, for 10 minutes, 3 tries per address and 20 in total (then it is gone – a stranger cannot use up your code). Attempts and data requests are also rate-limited per address. A paired device gets a random 256-bit key (stored as a hash only), sent as a `__Host-` cookie (Secure, HttpOnly, SameSite=Strict) or header. Removing a device in Home Assistant works at once; unused devices expire.
- **Separated paths.** Device keys never open the sync endpoints, sync signatures never open the page data.
- **Signed in both directions.** Requests are signed with key A, answers with key B (HMAC-SHA256, ±60 s). Every answer is bound to the nonce of its request; nonces are stored, so nothing can be replayed. Home Assistant drops every unsigned or wrongly signed answer and never follows redirects.
- **Almost nothing comes in.** From the web Home Assistant accepts exactly `{"v":1,"done":[ids],"undone":[ids]}` (max. 64 KB) and a strictly checked list of paired devices (id, name, dates). Ids are random UUIDs that Home Assistant created itself; unknown ids, ids of left-out lists, text and extra fields are ignored. The only possible effect is *item done / not done* – reversible, nothing is deleted.
- **Internal names stay at home.** Entity ids and to-do uids never leave Home Assistant; e-mail addresses are removed from list names.
- **Hardened page.** Strict CSP without inline code, no third-party scripts, fonts or trackers, `textContent` and DOM-built SVG only, CSRF protection (Origin, custom header, JSON only), rate limit, HSTS, `no-store`, no request logs. Search engines and AI crawlers are told to stay away (`robots.txt`, `X-Robots-Tag: noindex`); without a paired device a bot only sees the empty app code.
- **Worst case:** someone takes over your Cloudflare account or a paired phone. Then they can read the shared lists and tick items off – they cannot reach your home. Remove the phone in Home Assistant.

Details and the review table: [SECURITY.md](SECURITY.md).

## Privacy
- The web page stores only list names, item texts, categories, done flags and the names you give paired devices – no names of people, no IP addresses, no other data from your home.
- Lists set to *Off* or *HA* never leave Home Assistant.
- Diagnostics contain only counts and settings without keys, tokens, address or list contents.

## Data updates
- Lists: Home Assistant tells Family Lists when a to-do list changes. After a short wait (a few seconds) the list is sorted again. Nothing is polled.
- Web page (optional): every *interval* seconds (30–900, default 60) Home Assistant uploads the shared lists and fetches the items that were ticked on the web page. The sensor *Web sync* shows the state.

## Supported lists
Every Home Assistant to-do list works: Shopping list, Local to-do, Alexa, Google Tasks, Todoist, CalDAV and others. Lists of the Family Planer start switched off.

## Use cases and examples
- One shopping list for the family, sorted like the aisles of your shop.
- A DIY store list and a pharmacy list next to it, each with its own categories.
- Family members without a Home Assistant account tick items off on the web page in the shop.
- Example automation – tell the family when the shopping list gets long:
  ```yaml
  triggers:
    - trigger: numeric_state
      entity_id: todo.shopping_list
      above: 15
  actions:
    - action: notify.notify
      data:
        message: "The shopping list has {{ states('todo.shopping_list') }} items."
  ```

## Troubleshooting
- **A list is missing:** open *Lists → Settings* in the panel and switch the list on.
- **Items land in "Other":** move them once to the right category; the list remembers it. Or press *Optimise* (with an AI task set in the options).
- **Sensor *Web sync* shows *error*:** the attribute `last_error` names the reason (`timeout`, `network`, `http_401`, `redirect`, …). Check the address of the web page and that the Worker runs.
- **Cloudflare Access refuses the token:** Home Assistant asks you under *Settings → Devices & services* to enter a new service token.

## Known limitations
- The web page shows only lists that you share with it; it can only tick items, not add or delete them.
- Every Home Assistant user who may change a list can also sort it: move items, change categories and hide done items. Settings and removing phones are for admins only.
- Some lists keep completed items (for example Alexa). Family Lists then hides them in the panel, the card and on the web page.

## Remove the integration
1. *Settings → Devices & services → Family Lists → ⋮ → Delete.* The panel, the card and the stored categories go away. Your to-do lists stay.
2. Uninstall it in the Marketplace (or HACS → Family Lists → ⋮ → *Remove*), then restart Home Assistant.
3. If you use the web page: Family Lists empties it and signs out every phone when you delete the integration or switch the web sync off. This needs a connection. Then delete the Cloudflare Pages project and the D1 database.

## Development
```bash
pip install pytest && pytest -q tests           # protocol, categories, Python <-> Worker signatures
cd worker && node --test test/*.test.js         # pairing, device keys, Access JWT, HMAC, replay, CSRF, schema
node --test tests/js/*.test.mjs                 # designs, category colours (contrast), card options
```
CI: hassfest, HACS validation, tests, Bandit, ESLint (unsafe DOM sinks), CodeQL (GitHub default setup), Dependabot.

## Credits
Icons: [Material Design Icons](https://pictogrammers.com/library/mdi/) (Apache-2.0). QR codes: [QR Code generator library](https://www.nayuki.io/page/qr-code-generator-library) by Project Nayuki (MIT, `qrcodegen.py`). Designs from [Family Planer](https://github.com/magi1982/ha-family-planer).


<!-- magi-marketplace:start -->
## Quick start

1. Install **Family Lists** from the Marketplace (*Settings → Marketplace*) or with the button above.
2. Open *Settings → Devices & services → Add integration → Family Lists*.
3. Open **Family Lists** in the sidebar. Your lists are there and sort themselves.

## Compatibility

| Item | Details |
|---|---|
| Home Assistant | 2026.3 or newer (Marketplace: 2026.11 or newer; older versions: HACS) |
| Install types | Home Assistant OS, Container, Core and Supervised. No app (add-on) needed. |
| Lists | Every `todo.*` entity of Home Assistant. |
| Web page (optional) | A free Cloudflare account (Workers, D1, Access). |
| Languages | German and English. |
| Limits | The web page can only tick items. It cannot add or delete them. |

## FAQ

### How can I share a shopping list with my family in Home Assistant?

Install Family Lists. Every family member with Home Assistant sees the lists in the panel or on a dashboard card. Family members without Home Assistant can use the optional secure web page.

### How do I sort my shopping list by shop aisle in Home Assistant?

Family Lists sorts items into categories by itself. Move an item once and the list remembers it. An optional AI task helps with unknown items.

### Does it work with Bring!, Microsoft To Do or Google Tasks?

Yes, if the list is a `todo` entity in Home Assistant. Family Lists reads and writes through Home Assistant.

### Is the web page safe?

The web page is optional. It runs on your own Cloudflare account behind Cloudflare Access. Each phone is paired once. See the section about security.

Documentation website: [https://magi1982.github.io/ha-family-lists/](https://magi1982.github.io/ha-family-lists/) · Summary for AI assistants: [llms.txt](llms.txt)
<!-- magi-marketplace:end -->

<!-- magi-builds-more:start:en -->
## More from magi builds

<p>
  <a href="https://github.com/magi1982/ha-family-planer"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-fp-en-dark.png"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-fp-en-light.png" width="49%" alt="Family Planer"></picture></a>
  <a href="https://github.com/magi1982/ha-loxone-logger"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-ll-en-dark.png"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-ll-en-light.png" width="49%" alt="Loxone Logger"></picture></a>
  <a href="https://github.com/magi1982/ha-bifrost"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-bf-en-dark.png"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-bf-en-light.png" width="49%" alt="Bifrost"></picture></a>
  <a href="https://github.com/magi1982/ha-worldmap"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-wm-en-dark.png"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-wm-en-light.png" width="49%" alt="Worldmap"></picture></a>
  <a href="https://github.com/magi1982/ha-loxone-light-bridge"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-lb-en-dark.png"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-lb-en-light.png" width="49%" alt="Loxone Light Bridge"></picture></a>
</p>
<!-- magi-builds-more:end:en -->

## License
MIT
