# Family Lists

**Deutsch:** [README.de.md](README.de.md)

Smart lists for Home Assistant: **every to-do list** (shopping, DIY store, to-dos …) in one sidebar panel, with items
that **sort themselves into categories** – like the aisles in a shop. Optionally, the lists appear on **your own,
secure web page** (Cloudflare), where family members without Home Assistant access can tick items off on their phone.

> Family Lists is the successor of the *Smart lists* module of [Family Planer](https://github.com/magi1982/family-planer).

| | |
|---|---|
| **Lists** | All `todo.*` entities (Microsoft To Do, Google Tasks, Bring!, AnyList, Todoist, HA shopping list …). New lists are added automatically; private lists can be left out. |
| **Categories** | Built-in knowledge (German/English: groceries, drugstore, household, tools, screws, paint, garden …), learns from every move, at most 5–20 categories per list, optional AI for unknown items. |
| **Panel** | Sidebar entry *Family Lists*: tabs per list, add, tick off, move, edit categories, optimise. Follows the HA theme (light/dark), works on phones. |
| **Dashboard card** | `custom:family-lists-card` – the same lists for dashboards and kiosk tablets. |
| **Web page** | Optional. Cloudflare Worker behind Cloudflare Access. Mobile first, light/dark, installable on the home screen. Only ticking off – no adding. |
| **Requirements** | Home Assistant 2026.3 or newer. No Python packages. Web page: a domain on Cloudflare (free plan is enough). |

## Contents
- [Installation](#installation)
- [Panel](#panel)
- [Dashboard card](#dashboard-card)
- [Settings](#settings)
- [Web page](#web-page)
- [How the web sync is secured](#how-the-web-sync-is-secured)
- [Privacy](#privacy)
- [Development](#development)

## Installation
1. HACS → ⋮ → *Custom repositories* → `https://github.com/magi1982/ha-family-lists`, type *Integration*.
2. Install **Family Lists**, restart Home Assistant.
3. *Settings → Devices & services → Add integration → Family Lists*.

The sidebar now shows **Family Lists** (in German: **Family Listen**).

## Panel
- **Tabs** for every list with the number of open items; the last chosen list is remembered.
- **Add** an item at the top; it is sorted at once.
- **Tap** an item to tick it off; *Done* shows ticked items, *Clear done* removes them.
- **⇄ Move** an item to another category – the list remembers it for next time.
- **Categories**: rename, reorder, add, delete. *Other* always stays last.
- **Optimise**: sorts everything again and (if an AI task is set) asks the AI about unknown items. Runs in the background.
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

The card never shows the settings page; lists are chosen in the panel (⚙).

## Settings
**In the panel** (⚙ top right, admins only):

| Setting | Meaning |
|---|---|
| **Lists** | For every list: *Off* (nowhere), *HA* (panel only) or *HA + Web* (also on the web page). Arrows set the order; a search field helps with many lists. Lists of Family Planer (chores, reminders) start *Off*, other new lists *HA + Web*. |
| **Maximum categories per list** | 5, 10, 15 or 20. Rarely used categories are merged into *Other*. |
| **Web page** | State of the web sync, *Sync now*, and a link to the connection settings. |

**In the integration** (*Settings → Devices & services → Family Lists → Configure*):

| Setting | Meaning |
|---|---|
| **AI task** (optional) | Only for *Optimise*. The AI may only suggest category *names*; it can never trigger an action. |
| **Web sync on** | Emergency switch: off stops every connection at once. |
| **Address of the page** | Only `https://` with a domain name (no IP, port, path or login). |
| **Access service token** | Client ID and secret from Cloudflare Zero Trust. The secret is never shown again. |
| **Sync interval** | 30–900 s for fetching ticks. Changes in Home Assistant are sent within seconds. |
| **Create new signing keys** | Creates two new keys (shown once). The old ones stop working immediately. |

A diagnostic sensor **Web sync** shows `off`, `waiting`, `ok` or `error` (with the last error code, never content).

## Web page
The page runs as a Cloudflare Worker on your own subdomain (e.g. `lists.example.org`). You only need a domain on
Cloudflare. **Way A** works entirely in the browser (Cloudflare dashboard), **way B** uses the command line.

### Way A – in the Cloudflare dashboard (recommended, no Node.js)
1. **Database:** *Storage & Databases → D1 → Create*, name `family-lists`. Open its *Console*, paste the content of
   [`worker/schema.sql`](worker/schema.sql) and run it.
2. **Worker:** *Workers & Pages → Create → Worker → "Hello World"*, name `family-lists`, *Deploy*. Then *Edit code*:
   paste the whole content of [`worker/dist/worker.js`](worker/dist/worker.js) (replace everything) and *Deploy*.
3. **Connect the database:** Worker → *Settings → Bindings → Add → D1 database*, variable name `DB`, database `family-lists`.
4. **Address:** Worker → *Settings → Domains & Routes → Add → Custom domain* → `lists.example.org`.
   Set `workers.dev` and *Preview URLs* to **Disable** – the page should only run on your subdomain (behind Access).
5. **Logs off:** Worker → *Settings → Observability* → logs off (they could contain list texts).
6. **Cloudflare Access** as in step 2 below (service token, application, two policies).
7. **Variables:** Worker → *Settings → Variables and Secrets → Add*:
   | Name | Type | Value |
   |---|---|---|
   | `ACCESS_TEAM_DOMAIN` | Text | `<team>.cloudflareaccess.com` |
   | `ACCESS_AUD` | Text | AUD tag of the Access application |
   | `SERVICE_TOKEN_CLIENT_ID` | Text | Client ID of the service token |
   | `ALLOWED_EMAILS` | Secret | e.g. `anna@example.org,ben@example.org` |
   | `KEY_REQUEST` | Secret | first key from Home Assistant (step 3 below) |
   | `KEY_RESPONSE` | Secret | second key from Home Assistant |
   Then *Deploy*. Updates: paste the new `worker/dist/worker.js` and *Deploy* – the variables stay.

### Way B – with the command line (wrangler)
#### 1. Worker and database
```bash
cd worker
npm install
cp wrangler.toml wrangler.local.toml          # wrangler.local.toml is git-ignored – real values only go there
npx wrangler login
npx wrangler d1 create family-lists           # copy the database_id into wrangler.local.toml
```
In `wrangler.local.toml` set your subdomain under `routes` and the `database_id`, then create the tables:
```bash
npx wrangler d1 execute family-lists --remote --file=schema.sql -c wrangler.local.toml
```

### 2. Cloudflare Access (Zero Trust) – both ways
1. *Zero Trust → Access → Service auth → Create service token* (e.g. "Home Assistant"). Note **Client ID** and **Client Secret**.
2. *Zero Trust → Access → Applications → Add → Self-hosted*, domain = your subdomain (whole site).
   - Policy 1 **Allow**: *Emails* = the address(es) of the people who may see the lists. Login method: one-time PIN or Google/Apple. Session e.g. 30 days.
   - Policy 2 **Service Auth**: *Service token* = the token from step 1.
3. Copy the application's **Application Audience (AUD) tag** and your team domain (`<team>.cloudflareaccess.com`) into
   `wrangler.local.toml` (`ACCESS_AUD`, `ACCESS_TEAM_DOMAIN`), the service token's Client ID into `SERVICE_TOKEN_CLIENT_ID`.

### 3. Keys and secrets – both ways
In Home Assistant: *Family Lists → Configure → Web page*: switch on, enter the address and the service token, submit.
Home Assistant now shows two keys **once**. Store them as secrets, together with the allowed e-mail addresses:
```bash
npx wrangler secret put KEY_REQUEST  -c wrangler.local.toml   # first key shown in Home Assistant
npx wrangler secret put KEY_RESPONSE -c wrangler.local.toml   # second key
npx wrangler secret put ALLOWED_EMAILS -c wrangler.local.toml # e.g. anna@example.org,ben@example.org
npm run deploy
```
Then click *Submit* in Home Assistant. Within a minute the sensor shows `ok` and the page shows the lists.

### 4. On the phone
Open the address, sign in once (code by e-mail), then *Share → Add to Home Screen*.

## How the web sync is secured
- **The house stays closed.** Home Assistant only makes outgoing HTTPS requests. No open port, no webhook, no VPN; the Worker has no address of and no key for your home.
- **Two locks in front of the page.** Cloudflare Access lets only the allowed e-mail addresses and the service token through. The Worker checks the Access token again itself (RS256 signature, issuer, audience, expiry) and separates both: the browser can never use the sync endpoints, the service token never the page.
- **Signed in both directions.** Requests are signed with key A, answers with key B (HMAC-SHA256, ±60 s). Every answer is bound to the nonce of its request; nonces are stored, so nothing can be replayed. Home Assistant drops every unsigned or wrongly signed answer and never follows redirects.
- **Almost nothing comes in.** From the web Home Assistant accepts exactly `{"v":1,"done":[ids],"undone":[ids]}` (max. 64 KB). Ids are random UUIDs that Home Assistant created itself; unknown ids, ids of left-out lists, text and extra fields are ignored. The only possible effect is *item done / not done* – reversible, nothing is deleted.
- **Internal names stay at home.** Entity ids and to-do uids never leave Home Assistant; e-mail addresses are removed from list names.
- **Hardened page.** Strict CSP without inline code, no third-party scripts, fonts or trackers, `textContent` only, CSRF protection (Origin, custom header, JSON only), rate limit, HSTS, `no-store`, no request logs.
- **Worst case:** someone takes over your Cloudflare account or the phone/e-mail of an allowed person. Then they can read the shared lists and tick items off – they cannot reach your home.

Details and the review table: [SECURITY.md](SECURITY.md).

## Privacy
- The web page stores only list names, item texts, categories and done flags – no names of people, no other data from your home.
- Lists set to *Off* or *HA* never leave Home Assistant.
- Diagnostics contain only counts and settings without keys, tokens, address or list contents.

## Development
```bash
pip install pytest && pytest -q tests           # protocol, categories, Python <-> Worker signatures
cd worker && node --test test/*.test.js         # Access JWT, HMAC, replay, CSRF, schema, rate limit
```
CI: hassfest, HACS validation, tests, Bandit, ESLint (unsafe DOM sinks), CodeQL (GitHub default setup), Dependabot.

## License
MIT
