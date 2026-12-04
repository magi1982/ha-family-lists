# Family Lists

**English:** [README.md](README.md)

Smarte Listen für Home Assistant: **jede To-do-Liste** (Einkauf, Baumarkt, To-dos …) in einem Panel in der
Seitenleiste, mit Einträgen, die sich **selbst in Kategorien sortieren** – wie die Abteilungen im Laden. Auf Wunsch
erscheinen die Listen auf **deiner eigenen, gesicherten Webseite** (Cloudflare). Dort können Familienmitglieder ohne
Home-Assistant-Zugang auf dem Handy abhaken.

> Family Lists ist der Nachfolger des Moduls *Smarte Listen* aus dem [Family Planer](https://github.com/magi1982/family-planer).

| | |
|---|---|
| **Listen** | Alle `todo.*`-Entitäten (Microsoft To Do, Google Tasks, Bring!, AnyList, Todoist, HA-Einkaufsliste …). Neue Listen kommen automatisch dazu; private Listen lassen sich auslassen. |
| **Kategorien** | Eingebautes Wissen (Deutsch/Englisch: Lebensmittel, Drogerie, Haushalt, Werkzeug, Schrauben, Farbe, Garten …), lernt aus jedem Verschieben, höchstens 5–20 Kategorien pro Liste, optional KI für unbekannte Einträge. |
| **Panel** | Eintrag *Family Listen* in der Seitenleiste: Reiter pro Liste, hinzufügen, abhaken, verschieben, Kategorien bearbeiten, optimieren. Folgt dem HA-Design (hell/dunkel), funktioniert auf dem Handy. |
| **Dashboard-Karte** | `custom:family-lists-card` – dieselben Listen für Dashboards und Kiosk-Tablets. |
| **Webseite** | Optional. Cloudflare Worker hinter Cloudflare Access. Mobile first, hell/dunkel, als App auf den Home-Bildschirm. Nur abhaken – kein Hinzufügen. |
| **Voraussetzungen** | Home Assistant 2026.3 oder neuer. Keine Python-Pakete. Webseite: eine Domain bei Cloudflare (Gratis-Plan reicht). |

## Inhalt
- [Installation](#installation)
- [Panel](#panel)
- [Dashboard-Karte](#dashboard-karte)
- [Einstellungen](#einstellungen)
- [Webseite](#webseite)
- [So ist der Web-Sync gesichert](#so-ist-der-web-sync-gesichert)
- [Datenschutz](#datenschutz)
- [Entwicklung](#entwicklung)

## Installation
1. HACS → ⋮ → *Benutzerdefinierte Repositories* → `https://github.com/magi1982/ha-family-lists`, Typ *Integration*.
2. **Family Lists** installieren, Home Assistant neu starten.
3. *Einstellungen → Geräte & Dienste → Integration hinzufügen → Family Lists*.

In der Seitenleiste erscheint **Family Listen**.

## Panel
- **Reiter** für jede Liste mit der Zahl offener Einträge; die zuletzt gewählte Liste bleibt gemerkt.
- Oben **hinzufügen**; der Eintrag wird sofort einsortiert.
- Eintrag **antippen** hakt ab; *Erledigt* zeigt abgehakte Einträge, *Erledigte löschen* entfernt sie.
- **⇄ Verschieben** in eine andere Kategorie – die Liste merkt es sich fürs nächste Mal.
- **Kategorien**: umbenennen, sortieren, hinzufügen, löschen. *Sonstiges* bleibt immer zuletzt.
- **Optimieren**: sortiert alles neu und fragt (wenn eine KI-Aufgabe gewählt ist) die KI nach unbekannten Einträgen. Läuft im Hintergrund.
- Oben rechts: Zustand der Webseite (*synchron* / *Fehler*); antippen synchronisiert sofort. ⚙ öffnet die Einstellungen (nur Admins).

## Dashboard-Karte
`custom:family-lists-card` zeigt dieselben Listen wie das Panel, ohne Kopfzeile – für Dashboards und Kiosk-Tablets.
Die Integration lädt sie selbst; in der Kartenauswahl heisst sie **Family Listen**.

```yaml
type: custom:family-lists-card
show_tabs: true
show_sync_status: true
show_tools: false     # „Kategorien“ und „Optimieren“ auf dem Küchen-Tablet ausblenden
height: 100vh         # in einer Kiosk-Panel-Ansicht den Bildschirm füllen
```

| Option | Standard | Bedeutung |
|---|---|---|
| `list` | – | Nur diese Liste zeigen (`todo.…`). Leer = alle Listen auf *HA* oder *HA + Web*. |
| `start_list` | – | Liste, die beim Öffnen gewählt ist; die Tabs bleiben. |
| `show_tabs` | `true` | Ein Knopf pro Liste mit der Zahl offener Einträge. |
| `show_sync_status` | `true` | Web-Sync-Status oben rechts. |
| `compact` | `false` | Kleinere Abstände, Zeilen 48 statt 60 px. |
| `show_add` | `true` | Feld „Was fehlt?“. |
| `show_tools` | `true` | Knöpfe „Kategorien“ und „Optimieren“. |
| `show_done` | `true` | Bereich „Erledigt“ mit „Erledigte löschen“. |
| `columns` | `auto` | Kategorien in `auto`, `1`, `2` oder `3` Spalten. |
| `background` | `transparent` | `transparent` (passt auf dunklen Ansichts-Hintergrund) oder `card`. |
| `height` | `100%` | `100%` in einer Panel-Ansicht, `100vh` im Kiosk oder z. B. `600px`. |

Die Karte zeigt nie die Einstellungsseite; die Listen wählst du im Panel (⚙).

## Einstellungen
**Im Panel** (⚙ oben rechts, nur Admins):

| Einstellung | Bedeutung |
|---|---|
| **Listen** | Pro Liste: *Aus* (nirgends), *HA* (nur im Panel) oder *HA + Web* (auch auf der Webseite). Pfeile legen die Reihenfolge fest; bei vielen Listen hilft das Suchfeld. Listen des Family Planers (Ämtli, Erinnerungen) starten mit *Aus*, andere neue Listen mit *HA + Web*. |
| **Höchstens Kategorien pro Liste** | 5, 10, 15 oder 20. Selten gebrauchte Kategorien werden in *Sonstiges* zusammengefasst. |
| **Webseite** | Zustand des Web-Syncs, *Jetzt synchronisieren* und ein Link zu den Verbindungseinstellungen. |

**In der Integration** (*Einstellungen → Geräte & Dienste → Family Lists → Konfigurieren*):

| Einstellung | Bedeutung |
|---|---|
| **KI-Aufgabe** (optional) | Nur für *Optimieren*. Die KI darf nur Kategorie*namen* vorschlagen; sie kann nie eine Aktion auslösen. |
| **Web-Sync an** | Notschalter: Aus stoppt sofort jede Verbindung. |
| **Adresse der Seite** | Nur `https://` mit Domainnamen (keine IP, kein Port, Pfad oder Login). |
| **Access-Service-Token** | Client ID und Secret aus Cloudflare Zero Trust. Das Secret wird nie wieder angezeigt. |
| **Sync-Intervall** | 30–900 s fürs Abholen der Häkchen. Änderungen in Home Assistant gehen innert Sekunden raus. |
| **Neue Signatur-Schlüssel erzeugen** | Erzeugt zwei neue Schlüssel (einmal angezeigt). Die alten gelten sofort nicht mehr. |

Ein Diagnose-Sensor **Web-Sync** zeigt `Aus`, `Wartet`, `OK` oder `Fehler` (mit dem letzten Fehlercode, nie Inhalte).

## Webseite
Die Seite läuft als Cloudflare Worker auf deiner eigenen Subdomain (z. B. `listen.example.org`). Du brauchst nur eine
Domain bei Cloudflare. **Weg A** geht ganz im Browser (Cloudflare-Dashboard), **Weg B** mit der Kommandozeile.

### Weg A – im Cloudflare-Dashboard (empfohlen, ohne Node.js)
1. **Datenbank:** *Storage & Databases → D1 → Create*, Name `family-lists`. In der Datenbank *Console* öffnen,
   den Inhalt von [`worker/schema.sql`](worker/schema.sql) einfügen und ausführen.
2. **Worker:** *Workers & Pages → Create → Worker → „Hello World“*, Name `family-lists`, *Deploy*. Dann *Edit code*:
   den ganzen Inhalt von [`worker/dist/worker.js`](worker/dist/worker.js) einfügen (alles ersetzen) und *Deploy*.
3. **Datenbank verbinden:** Worker → *Settings → Bindings → Add → D1 database*, Variablenname `DB`, Datenbank `family-lists`.
4. **Adresse:** Worker → *Settings → Domains & Routes → Add → Custom domain* → `listen.example.org`.
   Bei `workers.dev` und *Preview URLs* auf **Disable** – die Seite soll nur unter deiner Subdomain (hinter Access) laufen.
5. **Logs aus:** Worker → *Settings → Observability* → Logs aus (sie könnten Listentexte enthalten).
6. **Cloudflare Access** wie unten in Schritt 2 (Service-Token, Anwendung, zwei Regeln).
7. **Variablen:** Worker → *Settings → Variables and Secrets → Add*:
   | Name | Typ | Wert |
   |---|---|---|
   | `ACCESS_TEAM_DOMAIN` | Text | `<team>.cloudflareaccess.com` |
   | `ACCESS_AUD` | Text | AUD-Tag der Access-Anwendung |
   | `SERVICE_TOKEN_CLIENT_ID` | Text | Client ID des Service-Tokens |
   | `ALLOWED_EMAILS` | Secret | z. B. `anna@example.org,ben@example.org` |
   | `KEY_REQUEST` | Secret | erster Schlüssel aus Home Assistant (Schritt 3 unten) |
   | `KEY_RESPONSE` | Secret | zweiter Schlüssel aus Home Assistant |
   Danach *Deploy*. Updates: neue `worker/dist/worker.js` einfügen und *Deploy* – Variablen bleiben.

### Weg B – mit der Kommandozeile (wrangler)
#### 1. Worker und Datenbank
```bash
cd worker
npm install
cp wrangler.toml wrangler.local.toml          # wrangler.local.toml ist git-ignoriert – echte Werte nur dort
npx wrangler login
npx wrangler d1 create family-lists           # database_id in wrangler.local.toml übernehmen
```
In `wrangler.local.toml` unter `routes` deine Subdomain und die `database_id` eintragen, dann die Tabellen anlegen:
```bash
npx wrangler d1 execute family-lists --remote --file=schema.sql -c wrangler.local.toml
```

### 2. Cloudflare Access (Zero Trust) – für beide Wege
1. *Zero Trust → Access → Service auth → Create service token* (z. B. „Home Assistant“). **Client ID** und **Client Secret** notieren.
2. *Zero Trust → Access → Applications → Add → Self-hosted*, Domain = deine Subdomain (ganze Seite).
   - Policy 1 **Allow**: *Emails* = die Adresse(n) der Personen, die die Listen sehen dürfen. Login per Einmal-Code oder Google/Apple. Sitzung z. B. 30 Tage.
   - Policy 2 **Service Auth**: *Service token* = das Token aus Schritt 1.
3. Den **Application Audience (AUD) Tag** der Anwendung und deine Team-Domain (`<team>.cloudflareaccess.com`) in
   `wrangler.local.toml` eintragen (`ACCESS_AUD`, `ACCESS_TEAM_DOMAIN`), die Client ID des Service-Tokens bei `SERVICE_TOKEN_CLIENT_ID`.

### 3. Schlüssel und Secrets – für beide Wege
In Home Assistant: *Family Lists → Konfigurieren → Webseite*: einschalten, Adresse und Service-Token eintragen, senden.
Home Assistant zeigt jetzt **einmal** zwei Schlüssel. Hinterlege sie als Secrets, zusammen mit den erlaubten E-Mail-Adressen:
```bash
npx wrangler secret put KEY_REQUEST  -c wrangler.local.toml   # erster Schlüssel aus Home Assistant
npx wrangler secret put KEY_RESPONSE -c wrangler.local.toml   # zweiter Schlüssel
npx wrangler secret put ALLOWED_EMAILS -c wrangler.local.toml # z. B. anna@example.org,ben@example.org
npm run deploy
```
Danach in Home Assistant auf *Senden* klicken. Innert einer Minute zeigt der Sensor `OK` und die Seite die Listen.

### 4. Auf dem Handy
Adresse öffnen, einmal anmelden (Code per E-Mail), dann *Teilen → Zum Home-Bildschirm*.

## So ist der Web-Sync gesichert
- **Das Haus bleibt zu.** Home Assistant macht nur ausgehende HTTPS-Anfragen. Kein offener Port, kein Webhook, kein VPN; der Worker kennt weder die Adresse deines Hauses noch einen Schlüssel dafür.
- **Zwei Schlösser vor der Seite.** Cloudflare Access lässt nur die erlaubten E-Mail-Adressen und das Service-Token durch. Der Worker prüft das Access-Token zusätzlich selbst (RS256-Signatur, Aussteller, Audience, Ablauf) und trennt beides: Der Browser kann die Sync-Endpunkte nie benutzen, das Service-Token nie die Seite.
- **Signiert in beide Richtungen.** Anfragen sind mit Schlüssel A signiert, Antworten mit Schlüssel B (HMAC-SHA256, ±60 s). Jede Antwort ist an die Nonce ihrer Anfrage gebunden; Nonces werden gespeichert, nichts lässt sich wiederholen. Home Assistant verwirft jede unsignierte oder falsch signierte Antwort und folgt nie Weiterleitungen.
- **Fast nichts kommt rein.** Vom Web nimmt Home Assistant genau `{"v":1,"done":[IDs],"undone":[IDs]}` an (max. 64 KB). Die IDs sind zufällige UUIDs, die Home Assistant selbst erzeugt hat; unbekannte IDs, IDs ausgelassener Listen, Text und Zusatzfelder werden ignoriert. Die einzige mögliche Wirkung ist *Eintrag erledigt / nicht erledigt* – umkehrbar, nichts wird gelöscht.
- **Interne Namen bleiben zu Hause.** Entity-IDs und To-do-UIDs verlassen Home Assistant nie; E-Mail-Adressen werden aus Listennamen entfernt.
- **Gehärtete Seite.** Strenge CSP ohne Inline-Code, keine fremden Skripte, Schriften oder Tracker, nur `textContent`, CSRF-Schutz (Origin, eigener Header, nur JSON), Rate-Limit, HSTS, `no-store`, keine Request-Logs.
- **Schlimmster Fall:** Jemand übernimmt dein Cloudflare-Konto oder Handy/E-Mail einer erlaubten Person. Dann kann er die freigegebenen Listen lesen und Einträge abhaken – in dein Haus kommt er nicht.

Details und die Prüftabelle: [SECURITY.md](SECURITY.md).

## Datenschutz
- Auf der Webseite liegen nur Listennamen, Einträge, Kategorien und Erledigt-Status – keine Personennamen, keine anderen Daten aus deinem Haus.
- Listen auf *Aus* oder *HA* verlassen Home Assistant nie.
- Die Diagnose enthält nur Zahlen und Einstellungen ohne Schlüssel, Token, Adresse oder Listeninhalte.

## Entwicklung
```bash
pip install pytest && pytest -q tests           # Protokoll, Kategorien, Signaturen Python <-> Worker
cd worker && node --test test/*.test.js         # Access-JWT, HMAC, Replay, CSRF, Schema, Rate-Limit
```
CI: hassfest, HACS-Prüfung, Tests, Bandit, ESLint (unsichere DOM-Stellen), CodeQL (GitHub-Standard-Setup), Dependabot.

## Lizenz
MIT
