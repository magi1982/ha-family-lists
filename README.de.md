<p align="center">
  <img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/banner.de.png" width="100%" alt="Family Lists – Listen, die sich selbst sortieren">
</p>

<h1 align="center">Listen, die sich selbst sortieren – wie die Abteilungen im Laden.</h1>

<p align="center">
  <a href="https://github.com/magi1982/ha-family-lists/releases"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fmagi1982%2Fha-family-lists%2Fmain%2Fcustom_components%2Ffamily_lists%2Fmanifest.json&amp;query=%24.version&amp;label=version&amp;color=1E63E9&amp;style=for-the-badge" alt="Version"></a>
  <a href="https://www.home-assistant.io/"><img src="https://img.shields.io/badge/Home%20Assistant-2026.3%2B-18A0D8?style=for-the-badge" alt="Home Assistant"></a>
  <a href="https://github.com/magi1982/ha-family-lists/actions/workflows/validate.yml"><img src="https://img.shields.io/github/actions/workflow/status/magi1982/ha-family-lists/validate.yml?branch=main&amp;label=CI&amp;style=for-the-badge" alt="CI"></a>
  <a href="https://github.com/magi1982/ha-family-lists/actions/workflows/security.yml"><img src="https://img.shields.io/github/actions/workflow/status/magi1982/ha-family-lists/security.yml?branch=main&amp;label=Security&amp;style=for-the-badge" alt="Security"></a>
  <a href="https://github.com/magi1982/ha-family-lists/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-2DA44E?style=for-the-badge" alt="License: MIT"></a>
</p>

<p align="center">
  <a href="README.md"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/pill-en-off.png" height="32" alt="English"></a>
  <a href="README.de.md"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/pill-de-on.png" height="32" alt="Deutsch"></a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/stats-de-dark.png">
  <img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/stats-de-light.png" width="100%" alt="Zahlen">
</picture>

Smarte Listen für Home Assistant: **jede To-do-Liste** (Einkauf, Baumarkt, To-dos …) in einem Panel in der
Seitenleiste, mit Einträgen, die sich **selbst in Kategorien sortieren** – wie die Abteilungen im Laden. Auf Wunsch
erscheinen die Listen auf **deiner eigenen, gesicherten Webseite** (Cloudflare). Dort können Familienmitglieder ohne
Home-Assistant-Zugang auf dem Handy abhaken.

> Family Lists ist der Nachfolger des Moduls *Smarte Listen* aus dem [Family Planer](https://github.com/magi1982/ha-family-planer).

> Die Bilder zeigen die deutsche Oberfläche mit Beispieldaten.

<!-- magi-glance:start -->
### Auf einen Blick

- **Was es macht:** Family Lists zeigt alle To-do-Listen von Home Assistant in einem Panel und sortiert die Einträge in Kategorien, wie die Gänge im Laden. Eine Dashboard-Karte und eine optionale, sichere Webseite gehören dazu.
- **Für wen:** Haushalte, die Einkaufs- oder To-do-Listen teilen und sie sortiert haben wollen – auch für Familienmitglieder ohne Home-Assistant-Zugang.
- **Was es ersetzt:** Es ist kein neuer Listen-Dienst. Es arbeitet mit den Listen, die du schon hast (zum Beispiel Microsoft To Do, Google Tasks, Bring!, Todoist oder die lokale Einkaufsliste).
<!-- magi-glance:end -->

## Das Wichtigste

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/tiles-de-dark.png">
  <img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/tiles-de-light.png" width="100%" alt="Das Wichtigste">
</picture>

<p align="center">
  <a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=magi1982&repository=ha-family-lists&category=integration"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/btn-install-de.png" height="48" alt="Zu Home Assistant hinzufügen"></a>
  <a href="https://buymeacoffee.com/magibuilds"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/btn-coffee-de.png" height="48" alt="Kaffee spendieren"></a>
</p>

| | |
|---|---|
| **Listen** | Alle `todo.*`-Entitäten (Microsoft To Do, Google Tasks, Bring!, AnyList, Todoist, HA-Einkaufsliste …). Neue Listen kommen automatisch dazu; private Listen lassen sich auslassen. |
| **Kategorien** | Eingebautes Wissen (Deutsch/Englisch: Lebensmittel, Drogerie, Haushalt, Werkzeug, Schrauben, Farbe, Garten …), lernt aus jedem Verschieben, höchstens 5–20 Kategorien pro Liste, optional KI für unbekannte Einträge. |
| **Panel** | Eintrag *Family Listen* in der Seitenleiste: Reiter pro Liste, hinzufügen, abhaken, verschieben, Kategorien bearbeiten, optimieren. Folgt dem HA-Design (hell/dunkel), funktioniert auf dem Handy. |
| **Dashboard-Karte** | `custom:family-lists-card` – dieselben Listen für Dashboards und Kiosk-Tablets. |
| **Webseite** | Optional. Cloudflare Pages auf deiner eigenen Subdomain. Handys werden einmal mit einem QR-Code aus dem Panel gekoppelt – kein Konto, kein Passwort. Mobile first, dieselben Designs, als App auf den Home-Bildschirm. Nur abhaken – kein Hinzufügen. |
| **Voraussetzungen** | Home Assistant 2026.3 oder neuer. Keine Python-Pakete. Webseite: ein kostenloses Cloudflare-Konto und eine (Sub-)Domain bei einem beliebigen DNS-Anbieter. |

## Inhalt
- [Installation](#installation)
- [Panel](#panel)
- [Dashboard-Karte](#dashboard-karte)
- [Einstellungen](#einstellungen)
- [Webseite](#webseite)
- [So ist der Web-Sync gesichert](#so-ist-der-web-sync-gesichert)
- [Datenschutz](#datenschutz)
- [Entwicklung](#entwicklung)
- [Danke](#danke)

## Installation

<p align="center">
  <a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=magi1982&repository=ha-family-lists&category=integration"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/btn-install-de.png" height="48" alt="Zu Home Assistant hinzufügen"></a>
  <a href="https://buymeacoffee.com/magibuilds"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/btn-coffee-de.png" height="48" alt="Kaffee spendieren"></a>
</p>

  <ul>
    <li><b>Home Assistant 2026.11 und neuer:</b> <i>Einstellungen → Marketplace</i> → «Family Lists» suchen → installieren. Noch nicht im Katalog? <i>Marketplace → Über Link hinzufügen</i> → <code>https://github.com/magi1982/ha-family-lists</code></li>
    <li><b>Home Assistant 2026.3 – 2026.10:</b> HACS → ⋮ → <i>Benutzerdefinierte Repositories</i> → <code>https://github.com/magi1982/ha-family-lists</code>, Typ <i>Integration</i> → installieren → Home Assistant neu starten.</li>
  </ul>
  <p><b>Danach:</b> <i>Einstellungen → Geräte &amp; Dienste → Integration hinzufügen → Family Lists</i>.</p>

In der Seitenleiste erscheint **Family Listen**.

## Panel
- **Reiter** für jede Liste mit der Zahl offener Einträge; die zuletzt gewählte Liste bleibt gemerkt.
- Oben **hinzufügen**; der Eintrag wird sofort einsortiert.
- **Kopf:** der gleiche App-Kopf wie in allen Apps (Name, Sync-Zustand, ⋮-Menü, ⚙ Einstellungen) mit 3-px-Akzent-Linie.
  Im ⋮-Menü sind *Kategorien*, *Optimieren*, *Handy koppeln* und *Design*.
- **Kreis antippen** hakt ab. Die Zeile bleibt durchgestrichen mit einem kurzen Fortschrittsbalken
  stehen (Standard 5 s, siehe *Erledigte ausblenden nach*) und wandert dann zu *Erledigt*. Nochmals antippen macht es rückgängig.
- **Text antippen** ändert den Eintrag. Im gleichen Fenster verschiebt *Andere Kategorie* ihn – die Liste merkt es sich fürs nächste Mal.
- **Kategorien** (⋮-Menü): umbenennen, sortieren, hinzufügen, löschen, **Icon und Farbe** wählen (48 Icons). *Sonstiges* bleibt immer zuletzt.
- **Laden-Reihenfolge** für Lebensmittel-Listen: die 16 Kategorien in der Reihenfolge eines Schweizer Supermarkts
  (Blumen, Früchte & Gemüse, Brot … Tiefkühl, Drogerie, Haushalt, Tierbedarf, Sonstiges). Neue Lebensmittel-Listen bekommen
  sie automatisch; von Hand geänderte nur über *Laden-Reihenfolge anwenden* mit Vorher/Nachher-Vorschau. Leere Kategorien
  sind ausgeblendet, die Reihenfolge bleibt.
- **Optimieren** (⋮-Menü): sortiert alles neu und fragt (wenn eine KI-Aufgabe gewählt ist) die KI nach unbekannten Einträgen. Läuft im Hintergrund.
- **Design** (⋮-Menü): *Standard* (folgt Home Assistant), *Hell*, *Dunkel*, *Regenbogen*, *Weltall*, jeweils als
  *Standard*, *Transparent* oder *Glas* – dieselben Designs wie im Family Planer. Die Wahl gilt **pro Home-Assistant-Benutzer**.
- **Handy koppeln** (📱 oben rechts, Admins und freigegebene Benutzer): QR-Code für die Webseite, siehe [Webseite](#webseite). Nur Admins und die Benutzer in *Koppeln erlaubt für* koppeln Handys, denn ein gekoppeltes Handy kann alle freigegebenen Listen lesen.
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
| `theme` | – | Design fest setzen: `ha`, `light`, `dark`, `rainbow`, `space`. Leer = Wahl der Person / Standard. |
| `style` | – | `standard`, `transparent` oder `glass`. |
| `theme_picker` | `true` | 🎨-Knopf in der Karte. |
| `category_colors` | – | `off`, `icon` oder `card` (getönte Karte mit grossem Wasserzeichen-Icon). Leer = Einstellung. |
| `hide_done_after` | – | Sekunden, die ein abgehakter Eintrag sichtbar bleibt: `0`, `3`, `5`, `10` oder `-1` (nie). Leer = Einstellung. |
| `show_checkbox` | `false` | Runden Häkchen-Kreis vor jedem Eintrag zeigen. |
| `page_background` | `false` | Seitenhintergrund des Designs hinter der Karte. |
| `item_button` | `edit` | Knopf pro Eintrag: `edit` (Text korrigieren, z. B. nach Alexa), `move` (andere Kategorie), `both` oder `none`. Im Panel immer beide. |
| `show_source` | `true` | Logo und Name der Integration, aus der die Liste kommt (z. B. Alexa), statt des Listen-Icons. |
| `show_pair` | `true` | Knopf 📱 *Handy koppeln* oben in der Karte. |

Die Karte zeigt nie die Einstellungsseite; die Listen wählst du im Panel (⚙).

## Einstellungen
**Im Panel** (⚙ oben rechts, nur Admins):

| Einstellung | Bedeutung |
|---|---|
| **Listen** | Pro Liste: *Aus* (nirgends), *HA* (nur im Panel) oder *HA + Web* (auch auf der Webseite). Pfeile legen die Reihenfolge fest; bei vielen Listen hilft das Suchfeld. Listen des Family Planers (Ämtli, Erinnerungen) starten mit *Aus*, andere neue Listen mit *HA + Web*. |
| **Standard-Design** | Design und Stil für alle, die selbst keines gewählt haben, oder *Wie Family Planer*. |
| **Kategorie-Farben** | *Aus*, *Icon* (farbiges Icon) oder *Karte* (getönte Karte mit Wasserzeichen-Icon). |
| **Erledigte ausblenden nach** | *Sofort*, 3 s, 5 s, 10 s oder *Nie* (Erledigte bleiben durchgestrichen stehen). |
| **Höchstens Kategorien pro Liste** | 5, 10, 15 oder 20. Selten gebrauchte Kategorien werden sinnvoll zusammengefasst. |
| **Laden-Reihenfolge für Lebensmittel** | An/Aus. |
| **Webseite** | Zustand des Web-Syncs, *Jetzt synchronisieren* und ein Link zu den Verbindungseinstellungen. |
| **Gekoppelte Geräte** | Handys und Computer, die die Webseite öffnen dürfen; einzeln oder alle entfernen (wirkt sofort). *Abmelden nach Nichtbenutzung*: nie, 7, 30, 90 Tage, 6 Monate oder 1 Jahr. |

**In der Integration** (*Einstellungen → Geräte & Dienste → Family Lists → Konfigurieren*):

| Einstellung | Bedeutung |
|---|---|
| **KI-Aufgabe** (optional) | Nur für *Optimieren*. Die KI darf nur Kategorie*namen* vorschlagen; sie kann nie eine Aktion auslösen. |
| **Web-Sync an** | Notschalter: Aus stoppt sofort jede Verbindung. |
| **Adresse der Seite** | Nur `https://` mit Domainnamen (keine IP, kein Port, Pfad oder Login). |
| **Access-Service-Token** (optional) | Nur wenn du statt Kopplungs-Codes Cloudflare Access davor schaltest. |
| **Sync-Intervall** | 30–900 s fürs Abholen der Häkchen. Änderungen in Home Assistant gehen innert Sekunden raus. |
| **Koppeln erlaubt für** | Home-Assistant-Benutzer, die zusätzlich zu Admins Handys koppeln dürfen, z. B. der Benutzer des Familien-Tablets. Standard: leer (nur Admins). Nur aktive Personen stehen in der Liste. Wer koppeln darf, kann jedem Handy dauerhaft Zugriff auf alle Listen geben. Gib nur das Familien-Tablet frei. Geräte entfernen bleibt nur für Admins. |
| **Neue Signatur-Schlüssel erzeugen** | Erzeugt zwei neue Schlüssel (einmal angezeigt). Die alten gelten sofort nicht mehr. |

Ein Diagnose-Sensor **Web-Sync** zeigt `Aus`, `Wartet`, `OK` oder `Fehler` (mit dem letzten Fehlercode, nie Inhalte).

## Webseite
Die Seite läuft auf **Cloudflare Pages** (gratis) unter deiner eigenen Subdomain, z. B. `listen.example.org`. Die Domain
kann bei jedem DNS-Anbieter bleiben – ein CNAME-Eintrag genügt. Handys werden **einmal mit einem Code** aus Home Assistant
gekoppelt; es gibt keine Konten und keine Passwörter. Alles geht im Browser, ohne Node.js.

### 1. Datenbank
*Storage & Databases → D1 → Create*, Name `family-lists`. *Console* öffnen, den Inhalt von
[`worker/schema.sql`](worker/schema.sql) einfügen und ausführen (darf nach einem Update nochmals laufen).

### 2. Pages-Projekt
1. *Workers & Pages → Create → Pages → Import an existing Git repository* → GitHub → dein Fork dieses Repos (oder dieses
   Repo). GitHub fragt einmal nach der Freigabe für Cloudflare – gib **nur dieses Repo** frei.
2. Projektname z. B. `familylists`, Production branch `main`, Framework *None*, Build command **leer**,
   Build output directory **`worker/dist`** → *Save and Deploy*. (Der Ordner enthält `_worker.js`; Pages führt ihn aus.)
3. *Settings → Bindings → Add → D1 database*: Variablenname `DB`, Datenbank `family-lists`.
4. *Custom domains → Set up a custom domain* → `listen.example.org` → *My DNS provider*. Cloudflare zeigt das CNAME-Ziel
   (z. B. `familylists-abc.pages.dev`). Diesen CNAME-Eintrag bei deinem DNS-Anbieter anlegen.

Updates kommen automatisch mit jeder neuen Version dieses Repos auf `main`.

### 3. Schlüssel
In Home Assistant: *Family Lists → Konfigurieren → Webseite*: einschalten, Adresse eintragen (`https://listen.example.org`),
Access-Felder leer lassen, senden. Home Assistant zeigt **einmal** zwei Schlüssel. Im Pages-Projekt:
*Settings → Variables and Secrets → Add* (Typ **Secret**):

| Name | Wert |
|---|---|
| `KEY_REQUEST` | erster Schlüssel aus Home Assistant |
| `KEY_RESPONSE` | zweiter Schlüssel aus Home Assistant |

Danach einmal *Deployments → ⋯ → Retry deployment*, damit die Secrets aktiv sind. Innert einer Minute zeigt der Sensor `OK`.

### 4. Handy koppeln
Im Panel **📱 Handy koppeln** antippen (Admins; andere Benutzer nur, wenn sie unter *Konfigurieren → Koppeln erlaubt für* stehen, z. B. das Familien-Tablet). QR-Code mit der Handy-Kamera scannen – fertig; oder die Seite öffnen und den
6-stelligen Code eintippen. Der Code gilt **einmal**, **10 Minuten** und für **3 Versuche** pro Adresse (20 insgesamt).
- **iPhone:** Eine App auf dem Home-Bildschirm hat eigene Daten. Nach dem Scan zeigt Safari *Teilen → Zum Home-Bildschirm*;
  die neue App öffnen und den angezeigten Code eintippen (oder *Nur hier im Browser verwenden*).
- Android/Computer: Scannen genügt; danach *App installieren* bzw. *Zum Startbildschirm*.

Das Handy bleibt gekoppelt, bis du es unter ⚙ → *Gekoppelte Geräte* entfernst oder es länger als *Abmelden nach
Nichtbenutzung* nicht geöffnet wurde.

**Wer ohne gekoppeltes Gerät kommt,** sieht eine Tarnseite („Hier gibt’s nichts zu sehen – nur ein leerer Kühlschrank.“). Kühlschrank 5× antippen öffnet die Code-Eingabe, z. B. in der iPhone-App auf dem Home-Bildschirm. Einstellung: ⚙ → *Gekoppelte Geräte* → *Fremden zeigen*.

<details><summary>Alternative: Cloudflare Access statt Kopplungs-Codes</summary>

Liegt deine Domain bei Cloudflare, kannst du Cloudflare Access davor schalten (Einmal-Code per E-Mail): Service-Token und
eine Self-hosted-Access-Anwendung mit einer *Allow*- (E-Mails) und einer *Service Auth*-Regel anlegen, die Variablen
`ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `SERVICE_TOKEN_CLIENT_ID` und `ALLOWED_EMAILS` setzen und das Service-Token in
Home Assistant eintragen. Mit `ACCESS_AUD` nutzt die Seite Access, das Koppeln ist dann aus. Der alte Weg mit einem Worker
(`worker/dist/worker.js` im Dashboard einfügen oder `wrangler`) funktioniert weiterhin gleich.
</details>

## So ist der Web-Sync gesichert
- **Das Haus bleibt zu.** Home Assistant macht nur ausgehende HTTPS-Anfragen. Kein offener Port, kein Webhook, kein VPN; die Seite kennt weder die Adresse deines Hauses noch einen Schlüssel dafür.
- **Koppeln statt Passwörter.** Der Code entsteht in Home Assistant aus dem Zufallsgenerator des Systems; nur sein HMAC verlässt das Haus. Nur Admins in Home Assistant und die Benutzer in *Koppeln erlaubt für* (Standard: niemand) können einen Code erstellen; Geräte entfernen nur Admins. Er gilt einmal, 10 Minuten, 3 Versuche pro Adresse und 20 insgesamt (danach ist er weg – ein Fremder kann deinen Code nicht verbrauchen). Versuche und Datenabrufe sind zusätzlich pro Adresse begrenzt. Ein gekoppeltes Gerät bekommt einen zufälligen 256-Bit-Schlüssel (gespeichert nur als Hash), als `__Host-`-Cookie (Secure, HttpOnly, SameSite=Strict) oder Header. Entfernen in Home Assistant wirkt sofort; ungenutzte Geräte verfallen.
- **Getrennte Wege.** Geräte-Schlüssel öffnen nie die Sync-Endpunkte, Sync-Signaturen nie die Listen der Seite.
- **Signiert in beide Richtungen.** Anfragen sind mit Schlüssel A signiert, Antworten mit Schlüssel B (HMAC-SHA256, ±60 s). Jede Antwort ist an die Nonce ihrer Anfrage gebunden; Nonces werden gespeichert, nichts lässt sich wiederholen. Home Assistant verwirft jede unsignierte oder falsch signierte Antwort und folgt nie Weiterleitungen.
- **Fast nichts kommt rein.** Vom Web nimmt Home Assistant genau `{"v":1,"done":[IDs],"undone":[IDs]}` (max. 64 KB) und eine streng geprüfte Liste gekoppelter Geräte (ID, Name, Daten) an. Die IDs sind zufällige UUIDs, die Home Assistant selbst erzeugt hat; unbekannte IDs, IDs ausgelassener Listen, Text und Zusatzfelder werden ignoriert. Die einzige mögliche Wirkung ist *Eintrag erledigt / nicht erledigt* – umkehrbar, nichts wird gelöscht.
- **Interne Namen bleiben zu Hause.** Entity-IDs und To-do-UIDs verlassen Home Assistant nie; E-Mail-Adressen werden aus Listennamen entfernt.
- **Gehärtete Seite.** Strenge CSP ohne Inline-Code, keine fremden Skripte, Schriften oder Tracker, nur `textContent` und per DOM gebautes SVG, CSRF-Schutz (Origin, eigener Header, nur JSON), Rate-Limit, HSTS, `no-store`, keine Request-Logs. Suchmaschinen und KI-Crawler werden ausgesperrt (`robots.txt`, `X-Robots-Tag: noindex`); ohne gekoppeltes Gerät sieht ein Bot nur den leeren App-Code.
- **Schlimmster Fall:** Jemand übernimmt dein Cloudflare-Konto oder ein gekoppeltes Handy. Dann kann er die freigegebenen Listen lesen und Einträge abhaken – in dein Haus kommt er nicht. Entferne das Handy in Home Assistant.

Details und die Prüftabelle: [SECURITY.md](SECURITY.md).

## Datenschutz
- Auf der Webseite liegen nur Listennamen, Einträge, Kategorien, Erledigt-Status und die Namen, die du gekoppelten Geräten gibst – keine Personennamen, keine IP-Adressen, keine anderen Daten aus deinem Haus.
- Listen auf *Aus* oder *HA* verlassen Home Assistant nie.
- Die Diagnose enthält nur Zahlen und Einstellungen ohne Schlüssel, Token, Adresse oder Listeninhalte.

## Aktualisierung der Daten
- Listen: Home Assistant meldet Family Lists jede Änderung einer To-do-Liste. Nach einer kurzen Wartezeit (wenige Sekunden) wird die Liste neu sortiert. Nichts wird abgefragt.
- Webseite (optional): Alle *Intervall* Sekunden (30–900, Standard 60) lädt Home Assistant die geteilten Listen hoch und holt die Einträge, die auf der Webseite abgehakt wurden. Der Sensor *Web-Sync* zeigt den Zustand.

## Unterstützte Listen
Jede To-do-Liste von Home Assistant funktioniert: Einkaufsliste, Lokale To-do-Liste, Alexa, Google Tasks, Todoist, CalDAV und andere. Listen des Family Planers starten ausgeschaltet.

## Anwendungsfälle und Beispiele
- Eine Einkaufsliste für die Familie, sortiert wie die Gänge in deinem Laden.
- Daneben eine Baumarkt- und eine Apothekenliste, jede mit eigenen Kategorien.
- Familienmitglieder ohne Home-Assistant-Konto haken im Laden auf der Webseite ab.
- Beispiel-Automation – die Familie informieren, wenn die Einkaufsliste lang wird:
  ```yaml
  triggers:
    - trigger: numeric_state
      entity_id: todo.shopping_list
      above: 15
  actions:
    - action: notify.notify
      data:
        message: "Die Einkaufsliste hat {{ states('todo.shopping_list') }} Einträge."
  ```

## Fehlerbehebung
- **Eine Liste fehlt:** Öffne im Panel *Listen → Einstellungen* und schalte die Liste ein.
- **Einträge landen bei „Andere“:** Verschiebe sie einmal in die richtige Kategorie; die Liste merkt es sich. Oder drücke *Optimieren* (mit einer KI-Aufgabe in den Optionen).
- **Sensor *Web-Sync* zeigt *Fehler*:** Das Attribut `last_error` nennt den Grund (`timeout`, `network`, `http_401`, `redirect`, …). Prüfe die Adresse der Webseite und ob der Worker läuft.
- **Cloudflare Access lehnt das Token ab:** Home Assistant fragt dich unter *Einstellungen → Geräte & Dienste* nach einem neuen Service-Token.

## Bekannte Grenzen
- Die Webseite zeigt nur Listen, die du mit ihr teilst; sie kann Einträge nur abhaken, nicht hinzufügen oder löschen.
- Jeder Home-Assistant-Benutzer, der eine Liste ändern darf, kann sie auch sortieren: Einträge verschieben, Kategorien ändern und Erledigtes ausblenden. Einstellungen und Geräte entfernen sind nur für Admins.
- Manche Listen behalten erledigte Einträge (zum Beispiel Alexa). Family Lists blendet sie dann im Panel, in der Karte und auf der Webseite aus.

## Integration entfernen
1. *Einstellungen → Geräte & Dienste → Family Lists → ⋮ → Löschen.* Panel, Karte und gespeicherte Kategorien verschwinden. Deine To-do-Listen bleiben.
2. Im Marketplace deinstallieren (oder HACS → Family Lists → ⋮ → *Entfernen*), danach Home Assistant neu starten.
3. Wenn du die Webseite nutzt: Family Lists leert sie und meldet alle Handys ab, wenn du die Integration löschst oder den Web-Sync ausschaltest. Dafür braucht es eine Verbindung. Lösche danach das Cloudflare-Pages-Projekt und die D1-Datenbank.

## Entwicklung
```bash
pip install pytest && pytest -q tests           # Protokoll, Kategorien, Signaturen Python <-> Worker
cd worker && node --test test/*.test.js         # Koppeln, Geräte-Schlüssel, Access-JWT, HMAC, Replay, CSRF, Schema
node --test tests/js/*.test.mjs                 # Designs, Kategorie-Farben (Kontrast), Karten-Optionen
```
CI: hassfest, HACS-Prüfung, Tests, Bandit, ESLint (unsichere DOM-Stellen), CodeQL (GitHub-Standard-Setup), Dependabot.

## Danke
Icons: [Material Design Icons](https://pictogrammers.com/library/mdi/) (Apache-2.0). QR-Codes: [QR Code generator library](https://www.nayuki.io/page/qr-code-generator-library) von Project Nayuki (MIT, `qrcodegen.py`). Designs aus dem [Family Planer](https://github.com/magi1982/ha-family-planer).


<!-- magi-marketplace:start -->
## Schnellstart

1. Installiere **Family Lists** im Marketplace (*Einstellungen → Marketplace*) oder mit dem Knopf oben.
2. Öffne *Einstellungen → Geräte & Dienste → Integration hinzufügen → Family Lists*.
3. Öffne **Family Listen** in der Seitenleiste. Deine Listen sind da und sortieren sich selbst.

## Kompatibilität

| Punkt | Details |
|---|---|
| Home Assistant | 2026.3 oder neuer (Marketplace: ab 2026.11; ältere Versionen: HACS) |
| Installationsarten | Home Assistant OS, Container, Core und Supervised. Keine App (Add-on) nötig. |
| Listen | Jede `todo.*`-Entität von Home Assistant. |
| Webseite (optional) | Ein kostenloses Cloudflare-Konto (Workers, D1, Access). |
| Sprachen | Deutsch und Englisch. |
| Grenzen | Die Webseite kann Einträge nur abhaken. Sie kann keine hinzufügen oder löschen. |

## Häufige Fragen

### Wie teile ich in Home Assistant eine Einkaufsliste mit meiner Familie?

Installiere Family Lists. Jedes Familienmitglied mit Home Assistant sieht die Listen im Panel oder auf einer Dashboard-Karte. Familienmitglieder ohne Home Assistant nutzen die optionale, sichere Webseite.

### Wie sortiere ich meine Einkaufsliste in Home Assistant nach den Gängen im Laden?

Family Lists sortiert Einträge selbst in Kategorien. Verschiebe einen Eintrag einmal, dann merkt sich die Liste das. Eine optionale AI-Task hilft bei unbekannten Einträgen.

### Funktioniert es mit Bring!, Microsoft To Do oder Google Tasks?

Ja, wenn die Liste in Home Assistant eine `todo`-Entität ist. Family Lists liest und schreibt über Home Assistant.

### Ist die Webseite sicher?

Die Webseite ist optional. Sie läuft auf deinem eigenen Cloudflare-Konto hinter Cloudflare Access. Jedes Handy wird einmal gekoppelt. Siehe den Abschnitt zur Sicherheit.

Dokumentation als Webseite: [https://magi1982.github.io/ha-family-lists/](https://magi1982.github.io/ha-family-lists/) · Zusammenfassung für KI-Assistenten: [llms.txt](llms.txt)
<!-- magi-marketplace:end -->

<!-- magi-builds-more:start:de -->
## Mehr von magi builds

<p>
  <a href="https://github.com/magi1982/ha-family-planer"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-fp-de-dark.png"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-fp-de-light.png" width="49%" alt="Family Planer"></picture></a>
  <a href="https://github.com/magi1982/ha-loxone-logger"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-ll-de-dark.png"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-ll-de-light.png" width="49%" alt="Loxone Logger"></picture></a>
  <a href="https://github.com/magi1982/ha-bifrost"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-bf-de-dark.png"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-bf-de-light.png" width="49%" alt="Bifrost"></picture></a>
  <a href="https://github.com/magi1982/ha-worldmap"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-wm-de-dark.png"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-wm-de-light.png" width="49%" alt="Worldmap"></picture></a>
  <a href="https://github.com/magi1982/ha-loxone-light-bridge"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-lb-de-dark.png"><img src="https://raw.githubusercontent.com/magi1982/ha-family-lists/main/docs/images/readme/more-lb-de-light.png" width="49%" alt="Loxone Light Bridge"></picture></a>
</p>
<!-- magi-builds-more:end:de -->

## Lizenz
MIT
