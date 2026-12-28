# NEXT – Ideen und offene Punkte

Neue Ideen zuerst hier sammeln; gebaut wird erst nach „mach es“.

## Gemeinsames Design (Entscheid 14.12.2026)
**Status:** Panel gebaut in 0.6.0 (gleicher App-Kopf, ⋮-Menü, pro Zeile nur Abhaken, Text antippen = ändern). Offen: Akzent-Wahl Normal/Neon/Aurora, „Bewegung“, Designs Regenbogen/Weltall/Glas → neue Akzente (wie Family Planer 0.26), Karte auf gleiche Zeilen-Regel? Details: magi1982/claude-agents → `wissen/UX/design-entscheide-2026-12.md`.
- Gemeinsamer App-Kopf (Logo, Name, 1 Statuszeile, max. 2 Icon-Knöpfe) mit 3-px-Akzent-Linie darunter.
- Akzente: Normal (HA-Blau) · Neon (Standard: Violett, Magenta, Orange, Türkis) · Aurora. Akzent nur für Linie, Daten und Feiern, nie für Knöpfe, Text oder Flächen.
- Basis = HA-Variablen (`--ds-*`), ohne HA-Theme Dark als Standard.
- Animation: Rückmeldung 150 ms, Übergang 250 ms, Feier max. 1,5 s. Einstellung „Bewegung: Voll · Ruhig · Aus“.
- Tabs oben ab 871 px, unten bis 870 px, keine eigene Seitenleiste.
- Dichte „Normal“. Gleicher App-Kopf statt blauer Leiste. Listen bleiben Tabs. Kategorien und Optimieren ins ⋮-Menü. Pro Zeile nur Abhaken, Ändern durch Tippen auf den Text.

## #1 Grundstein 0.1.0 (04.12.; „mach es“ 04.12.)
- Modul „Smarte Listen“ aus dem Family Planer übernommen (Kategorien-Logik 1:1, Tests übernommen).
- Alle To-do-Listen, auslassbar; Panel in der Seitenleiste.
- Web-Sync zu Cloudflare (nur Abhaken), Worker + mobile Seite im Ordner `worker/`.

## #2 Update 0.2.0 (04.12.; „mach es“ 04.12.)
- Einstellungsseite im Panel: pro Liste Aus / HA / HA + Web, Reihenfolge, Suche, Kategorien-Limit, Web-Status.
- Family-Planer-Listen (Ämtli, Erinnerungen) starten mit Aus; Einkaufslisten zuerst.
- Neues Panel-Design (HA-Farben, Bausteine wie Bifrost): Chips umbrechen statt abschneiden; neues Logo.

## #3 Dashboard-Karte `custom:family-lists-card` (Konzept 04.12.; „mach es“ 04.12.; ✅ 0.3.0 mit allen vorgeschlagenen Optionen, ohne ⚙ in der Karte)
Ziel: dieselben Listen wie im Panel als Karte für das Küchen-Tablet (Panel-Ansicht mit layout-card, Hintergrund #141414,
Kiosk, keine Kopfzeile). Das Panel bleibt optisch wie es ist.

**Aufbau – ein Code für Panel und Karte**
- `frontend/family-lists-view.js`: eine Komponente `<family-lists-view>` mit der ganzen Logik (Abo, Tabs, Hinzufügen,
  Abhaken, Verschieben, Kategorien, Optimieren, Erledigt, Sync-Status, Einstellungsseite).
- `family-lists-panel.js` = Kopfzeile (Menü, Titel, ⚙) + `<family-lists-view>`.
- `family-lists-card.js` = Karte ohne Kopfzeile + `<family-lists-view>` mit den Kartenoptionen.
- Reine Hilfsfunktionen (Optionen prüfen, Einträge nach Kategorie gruppieren, Zählen) in `family-lists-logic.js` → Node-Tests.

**Laden**
- Die Integration registriert die Karte selbst: `frontend.add_extra_js_url(hass, "/family_lists_static/family-lists-card.js?v=<Version>")`.
  Keine manuelle Ressource; die Version in der URL verhindert alte Dateien im Browser-Cache.
- `window.customCards` mit Name, Beschreibung und Vorschau → erscheint in der Kartenauswahl.

**Grösse und Touch**
- Füllt in einer Panel-Ansicht die volle Höhe und Breite, scrollt intern (eigener Scroll-Bereich, Kopf mit Tabs bleibt stehen).
- Trefferflächen ≥ 48 px (normal: Zeilen 60 px, Tabs 48 px; kompakt: Zeilen 48 px).
- HA-Theme hell/dunkel; Hintergrund wahlweise transparent (passt auf #141414) oder Kartenfarbe.

**Optionen (visueller Editor, Beschreibung pro Option)**
| Option | Standard | Bedeutung |
|---|---|---|
| `list` | – | Nur diese Liste zeigen (todo-Entität). Leer = alle Listen mit „HA“ oder „HA + Web“. |
| `show_tabs` | true | Tabs pro Liste mit Anzahl offener Einträge. |
| `show_sync_status` | true | Web-Sync-Status oben rechts. |
| `compact` | false | Kleinere Abstände, Zeilen 48 px. |
| Vorschlag `show_add` | true | Feld „Was fehlt?“ zum Hinzufügen. |
| Vorschlag `show_tools` | true | Knöpfe „Kategorien“ und „Optimieren“ (auf dem Tablet evtl. aus). |
| Vorschlag `show_done` | true | Bereich „Erledigt“ mit „Erledigte löschen“. |
| Vorschlag `columns` | auto | Kategorien in auto / 1 / 2 / 3 Spalten. |
| Vorschlag `background` | transparent | transparent oder Kartenfarbe. |
| Vorschlag `start_list` | – | Liste, die beim Öffnen gewählt ist (Tabs bleiben). |

**Security**
- Umstellung der gemeinsamen Komponente auf sicheren DOM-Aufbau: alle Texte nur über `textContent`, kein `innerHTML` mit Daten.
  ESLint-Regel `no-unsanitized` von Warnung auf Fehler.
- Nur die eigenen Websocket-Befehle (`family_lists/*`) und die To-do-Dienste von HA. Einstellungen bleiben Admin-only
  (Server prüft); die Karte zeigt keine Einstellungsseite.
- Keine neuen Abhängigkeiten, keine Geheimnisse; Optionen werden geprüft (unbekannte Werte → Standard).

**Tests**
- Node-Tests für `family-lists-logic.js` (Optionen, Gruppieren, Zählen, kompakte Masse).
- Python-Test: Karten-Datei vorhanden, URL enthält die Version.
- Browser-Check: hell/dunkel, Tablet quer 1280×800, 390 px, Hintergrund #141414; kein Überlauf, alle Knöpfe.

**Doku**: README EN/DE Abschnitt „Dashboard-Karte“ mit YAML-Beispiel; CHANGELOG (EN).


## #4 Laden-Reihenfolge für Lebensmittel-Listen (Konzept 04.12.; „mach es“ 04.12.; ✅ 0.4.0)
Ziel: Listen mit Lebensmitteln zeigen ihre Kategorien in der Reihenfolge eines typischen Migros-/Coop-Ladens
(frisch zuerst, schwer in der Mitte, kalt spät). Panel, Karte und Webseite zeigen dieselbe Reihenfolge.

**Die 16 Laden-Kategorien** (Schlüssel · Deutsch · Englisch)
| # | Schlüssel | Deutsch | Englisch | heute im Wissen |
|---|---|---|---|---|
| 1 | flowers | Blumen & Pflanzen | Flowers & plants | neu |
| 2 | produce | Früchte & Gemüse | Fruit & vegetables | produce (umbenannt) |
| 3 | bakery | Brot & Backwaren | Bread & bakery | bakery |
| 4 | meat | Fleisch, Fisch & Wurst | Meat, fish & cold cuts | meat (+ Wurst-Wörter) |
| 5 | dairy | Käse, Milch & Eier | Cheese, milk & eggs | dairy |
| 6 | chilled | Frisch & Fertig (Kühlregal) | Fresh & ready (chilled) | neu (Fertigsalat, Tofu, Pasta frisch, Hummus …) |
| 7 | pasta | Teigwaren, Reis & Backen | Pasta, rice & baking | neu (aus pantry geteilt) |
| 8 | pantry | Konserven, Saucen & Gewürze | Tins, sauces & spices | pantry + spices zusammengelegt |
| 9 | breakfast | Frühstück | Breakfast | neu (Müesli, Konfitüre, Kaffee, Tee …) |
| 10 | sweets | Süsses & Snacks | Sweets & snacks | sweets |
| 11 | drinks | Getränke | Drinks | drinks |
| 12 | frozen | Tiefkühl | Frozen | frozen |
| 13 | drugstore | Drogerie & Hygiene | Toiletries | drugstore |
| 14 | household | Haushalt & Putzen | Household & cleaning | household |
| 15 | pets | Tierbedarf | Pets | pets |
| 16 | other | Sonstiges | Other | bleibt immer zuletzt |
Das Wissen (`categories.py`) bekommt die neuen Wörter; bestehende Zuordnungen bleiben gültig (spices → pantry, Teile von pantry → pasta/breakfast per Stichwort).

**Erkennung „Lebensmittel-Liste“**
- Eine Liste gilt als Lebensmittel-Liste, wenn mindestens 3 offene Einträge **und** mindestens 40 % der erkannten
  Einträge in den Lebensmittel-Kategorien 1–12 liegen. Hysterese: wieder „keine“ erst unter 20 %, damit nichts hin- und herspringt.
- Baumarkt-Listen (Werkzeug, Schrauben, Farbe …) bleiben unberührt.

**Meine Änderungen nicht überschreiben – Vorschlag**
- Jede Liste merkt sich, ob die Kategorien von Hand geändert wurden (umbenannt, neu angelegt, verschoben → Merker `custom`).
- **Neue Lebensmittel-Liste ohne Handänderung:** Laden-Reihenfolge automatisch.
- **Liste mit Handänderung:** nichts automatisch. Im Dialog „Kategorien“ erscheint der Knopf **„Laden-Reihenfolge anwenden“**
  mit einer Vorschau (vorher → nachher). Dabei gilt:
  - Eigene Namen bleiben (nur die Position ändert sich); Häkchen „Namen auf Standard zurücksetzen“, Standard: aus.
  - Eigene Kategorien ohne Laden-Gegenstück kommen vor „Sonstiges“ (Häkchen „ans Ende“) oder bleiben an ihrer Stelle.
  - „Gelernte“ Zuordnungen (einmal verschoben) bleiben immer erhalten.
  - Erst „Anwenden“ speichert; „Abbrechen“ ändert nichts.
- Leere Kategorien werden nicht angezeigt, die Reihenfolge bleibt trotzdem gespeichert (wie heute).

**Zusammenfassen bei der Grenze 5–20** – feste Reihenfolge der Zusammenlegungen, immer nur Nachbarn:
| Grenze | zusätzlich zusammengefasst |
|---|---|
| ≥ 16 | nichts |
| 15 | 7 + 8 → „Vorrat“ |
| 14 | + 13 + 14 → „Drogerie & Haushalt“ |
| 13 | + 9 + 10 → „Frühstück & Süsses“ |
| 12 | + 5 + 6 → „Kühlregal“ (Käse, Milch, Eier, Fertig) |
| 11 | + 1 + 2 → „Früchte, Gemüse & Blumen“ |
| 10 | + 15 → in „Drogerie & Haushalt“ |
| 5–9 | weitere Nachbarn: 3 + 4 „Brot, Fleisch & Wurst“, dann 11 → „Vorrat“, 12 bleibt immer eigene Kategorie (kalt) |
Die Reihenfolge bleibt dabei logisch; Tests prüfen jede Grenze von 5 bis 20.

**Einstellung** (Panel → ⚙ → Kategorien): „Laden-Reihenfolge für Lebensmittel“ an/aus, Standard an,
Beschreibung: „Lebensmittel-Listen zeigen die Kategorien wie im Laden: frisch zuerst, Tiefkühl am Schluss.“
**Webseite:** übernimmt die Reihenfolge automatisch (die Kategorien werden schon heute geordnet gesendet).
**Idee für später:** Ladenprofile (z. B. „Filiale A“, „Filiale B“) mit eigener Reihenfolge pro Laden, wählbar pro Liste.

**Tests:** Erkennung (Lebensmittel / Baumarkt / gemischt, Hysterese), Reihenfolge, Zusammenfassen für jede Grenze,
Schutz eigener Änderungen, Vorschau, Migration alter Kategorien (pantry/spices), Webseite bekommt die Reihenfolge.

## #5 Designs wie im Family Planer – Wähler oben rechts (Konzept 04.12.; „mach es“ 04.12.; ✅ 0.4.0)
Ziel: dieselben Designs wie im Family Planer im Panel, in der Karte und auf der Webseite, oben rechts wählbar.

**Designs und Stile** (übernommen aus Family Planer `bridge.js`: THEMES, surfaces(), Miniaturen)
- Designs: **Standard** (folgt dem HA-Theme; auf der Webseite: hell/dunkel nach System), **Hell**, **Dunkel**, **Regenbogen**, **Weltall**
  – gleiche Farben, Radien, Verläufe, Seitenhintergründe, Glow und Regenbogen-Band.
- Stile: **Standard**, **Transparent**, **Glas** (durchscheinend + Unschärfe + helle Kante).

**Ein Code für alle drei** – neue Datei `shared/themes.js` (nur Daten + reine Funktionen, kein DOM):
- `THEMES`, `STYLES`, `surfaces(theme, style)`, `themeVars(name, style)` → Liste von CSS-Variablen `--fl-*`, `themeName()` (prüft Eingaben).
- Panel und Karte laden sie wie die übrigen Dateien (mit Versionsparameter) und setzen die Variablen per `style.setProperty`.
- Die Webseite bekommt sie beim Bauen (`tools/bundle.mjs`): daraus entsteht **CSS in der eigenen CSS-Datei**
  (`html.t-light.s-glass{--fl-…}` usw.). Keine Inline-Styles, keine Inline-Skripte, keine fremden Schriften → CSP bleibt unverändert streng.
- Alle Oberflächen lesen nur noch `--fl-*` (heute HA-Variablen bzw. eigene Farben der Webseite).

**Wähler oben rechts** (Symbol Palette): Klappfenster mit kleinen Miniaturen je Design (wie im Family Planer) und Stil-Wahl.
- **HA:** Standard kommt aus den Einstellungen (Panel → ⚙ → „Design“, inkl. Option **„wie Family Planer“**, wenn der
  Family Planer installiert ist – dann wird dessen Design/Stil übernommen). Die Wahl oben rechts gilt **pro Gerät/Browser**
  (localStorage), „Zurücksetzen“ nimmt wieder den Standard.
- **Karte:** neue Optionen `theme` (ha/light/dark/rainbow/space/planer), `style` (standard/transparent/glass),
  `theme_picker` (true/false) – im visuellen Editor mit Beschreibung. Fest eingestelltes `theme` gewinnt über die Gerätewahl.
- **Webseite:** Wahl pro Gerät im Browser (localStorage), Standard = hell/dunkel nach Systemeinstellung. Umschalten nur
  über CSS-Klassen am `<html>`.

**Security:** Design- und Stilnamen werden gegen feste Listen geprüft (unbekannt → Standard); nur `textContent`;
Miniaturen aus Elementen mit Variablen (HA) bzw. CSS-Klassen (Web); CSP der Webseite unverändert; keine neuen Abhängigkeiten.

**Tests:** alle Designs haben dieselben Variablen; Stile (Transparent/Glas) korrekt; ungültige Namen → Standard;
Auswahl-Logik (Karte > Gerät > Einstellung > Family Planer > Standard); erzeugtes Web-CSS enthält alle Design×Stil-Klassen,
keine `style=`/Inline-Skripte; Browser-Check aller Designs hell/dunkel, 390 px, Tablet, Panel/Karte/Webseite.

**Offene Fragen**
1. Seitenhintergrund (Sterne, Verläufe) auch in der Karte zeigen, oder dort nur die Karten-Flächen (Hintergrund der Ansicht bleibt dein #141414)?
2. Soll die Gerätewahl in HA pro Gerät **und** pro Benutzer gelten, oder nur pro Gerät?

## #6 Icons und Farben pro Kategorie (Konzept 04.12.; „mach es“ 04.12.; ✅ 0.4.0)
Ziel: jede Kategorie hat ein eigenes, gut erkennbares Icon und eine eigene Farbe; auf Wunsch ist auch der
Hintergrund der Kategorie-Karte in ihrer Farbe gestaltet. Gilt für Panel, Karte und Webseite.

**Icon und Farbe je Kategorie** (Material Design Icons, wie in HA)
| Kategorie | Icon | Farbe |
|---|---|---|
| Blumen & Pflanzen | mdi:flower-tulip | Rosa |
| Früchte & Gemüse | mdi:fruit-watermelon | Grün |
| Brot & Backwaren | mdi:baguette | Weizen-Gold |
| Fleisch, Fisch & Wurst | mdi:food-steak | Rot |
| Käse, Milch & Eier | mdi:cheese | Butter-Gelb |
| Frisch & Fertig | mdi:fridge-outline | Mint |
| Teigwaren, Reis & Backen | mdi:pasta | Orange |
| Konserven, Saucen & Gewürze | mdi:shaker-outline | Paprika |
| Frühstück | mdi:coffee | Kaffee-Braun |
| Süsses & Snacks | mdi:candy | Magenta |
| Getränke | mdi:bottle-soda-classic | Blau |
| Tiefkühl | mdi:snowflake | Eis-Cyan |
| Drogerie & Hygiene | mdi:lotion-plus | Violett |
| Haushalt & Putzen | mdi:spray-bottle | Petrol |
| Tierbedarf | mdi:paw | Braun |
| Sonstiges | mdi:dots-horizontal-circle | Grau |
Baumarkt-Kategorien (Werkzeug, Schrauben, Farbe, Garten, Elektro, Holz, Sanitär, Büro) bekommen ebenfalls Icon + Farbe.
Die Farben sind pro Design abgestimmt (hell: gesättigt, dunkel/Weltall: mit leichtem Leuchten, wie die Bifrost-Palette).

**Einstellung „Kategorie-Farben“** (Panel → ⚙ → Design, Karten-Option `category_colors`):
- **Aus** – alles in der Design-Farbe.
- **Icon** – Icon-Kreis in der Kategorie-Farbe (Standard).
- **Karte** – zusätzlich ist der Hintergrund der Kategorie-Karte in ihrer Farbe getönt: farbiger Verlauf, farbige
  obere Kante und das Icon gross und blass als Wasserzeichen in der Ecke. Text bleibt immer gut lesbar (Kontrast geprüft).
- Funktioniert mit allen Designs und Stilen (bei Glas: getöntes Glas).

**Technik:** Icon und Farbe pro Kategorie stehen in `shared/categories-style.js` (eine Quelle für alle drei).
Eigene Kategorien bekommen automatisch ein passendes Icon (Wissen) oder ein neutrales; im Dialog „Kategorien“ kann man
Icon und Farbe pro Kategorie ändern (Auswahl aus einer festen Liste).
Webseite: die Icons kommen als kleine SVG-Pfade in die eigene JS-Datei und werden per DOM gebaut (kein Inline-Code);
die Farben als CSS-Klassen `cat-<schlüssel>` in der eigenen CSS-Datei → CSP bleibt streng.

**Tests:** jede Laden- und Baumarkt-Kategorie hat Icon + Farbe; Kontrast Text/Hintergrund ≥ 4.5:1 in jedem Design für „Karte“;
ungültige Icons/Farben → Standard; Web-CSS enthält alle `cat-*`-Klassen.

## #7 Abhaken ohne Häkchen-Kreis, Ausblenden nach Verzögerung (Konzept 04.12.; „mach es“ 04.12.; ✅ 0.4.0)
Ziel: ruhigere Listen. Ein Eintrag ist eine einfache Zeile ohne Kreis/Häkchen; Antippen erledigt ihn.

**Ablauf beim Antippen**
1. Die Zeile wird sofort als erledigt gezeigt: durchgestrichen, blasser, kurz in der Kategorie-Farbe aufleuchtend
   (bei „Bewegung reduzieren“ ohne Animation).
2. Ein schmaler Fortschrittsbalken unten in der Zeile läuft die Verzögerung herunter (Standard 5 s).
3. Erst danach gleitet die Zeile weg und landet unter „Erledigt“.
4. Nochmals antippen während der Verzögerung = rückgängig, die Zeile bleibt offen.
- In Home Assistant wird der Eintrag **sofort** als erledigt gespeichert (andere Geräte sehen es gleich); nur das
  Ausblenden wartet. Rückgängig setzt ihn wieder auf offen.
- Auf der Webseite genauso (der Haken geht sofort an Home Assistant, die Zeile bleibt bis zum Ablauf sichtbar).
- Bedienung ohne Maus: Enter/Leertaste wie Antippen; Screenreader hören „erledigt“ / „wieder offen“.

**Einstellung „Erledigte ausblenden nach“** – Auswahl: sofort · 3 s · 5 s (Standard) · 10 s · nie (bleibt durchgestrichen
in der Liste stehen, bis „Erledigte löschen“).
- **HA:** Panel → ⚙ → Listen-Anzeige (gilt als Standard für Panel und Karte); Karten-Option `hide_done_after` (0/3/5/10/never),
  im visuellen Editor mit Beschreibung.
- **Webseite:** kleines Einstellungs-Menü oben rechts (beim Design-Wähler), pro Gerät im Browser gespeichert;
  Standard 5 s.
- Option `show_checkbox` (Standard aus) für alle, die den Kreis doch möchten.

**Tests:** Zustände offen → erledigt (wartend) → ausgeblendet; Rückgängig innerhalb der Frist; Frist „nie“/„sofort“;
Wert-Prüfung (nur erlaubte Werte); Web speichert die Wahl pro Gerät; Browser-Check Touch und Tastatur.

## #8 Geräte koppeln mit Einmal-Code statt Cloudflare Access (Konzept 04.12.; „mach es“ 04.12.; ✅ 0.4.0 – zusammen mit #4–#7)
Ziel: Webseite unter eigener Subdomain per CNAME bei einem fremden DNS-Anbieter (z. B. `listen.example.org` → `<projekt>.pages.dev`),
ohne Zero Trust und Service-Token.
- **Hosting:** Cloudflare Pages (Direct Upload, `_worker.js` im Advanced Mode) – derselbe Code wie der Worker, D1-Binding `DB`.
  Workers erlauben keine fremde Domain per CNAME, Pages schon.
- **Koppeln:** In HA *Webseite → Gerät hinzufügen* (Name, z. B. „Handy A“). HA erzeugt einen 6-stelligen Code (secrets),
  gültig **einmal**, **10 Minuten**, **3 Versuche**; HA schickt nur den HMAC des Codes signiert hinaus (ausgehend, wie bisher).
  Auf der Seite: ein Feld *Code eingeben*. Richtig → Gerät bekommt 256-Bit-Zufallsschlüssel als Cookie
  (`__Host-`, HttpOnly, Secure, SameSite=Strict, Path=/); in D1 liegt nur der Hash.
- **QR-Code:** Knopf *Handy koppeln* oben im Panel (für alle HA-Benutzer – Entscheid 04.12.) → Dialog mit QR-Code + Code in Ziffern + Countdown 10 min.
  QR = `https://<seite>/#pair=482913` – der Code steht im **Fragment** (geht nie an den Server, nicht in Referer/Logs);
  die Seite liest ihn, schickt ihn per POST und löscht ihn sofort aus der Adresse (`history.replaceState`). Code danach verbraucht.
  QR wird in HA lokal erzeugt (eigener kleiner Encoder oder kleine MIT-Bibliothek, vendored, mit Lizenz) und als SVG per DOM
  gezeichnet – kein Online-QR-Dienst. Referrer-Policy `no-referrer`.
  iPhone: Home-Bildschirm-Apps haben eigene Cookies. Darum in Safari (nicht als App geöffnet) Code **nicht** verbrauchen, sondern
  zeigen: *Teilen → Zum Home-Bildschirm, dann dort öffnen* – die App übernimmt den Code automatisch? Nein (start_url fest) →
  die App zeigt das Code-Feld, die Ziffern stehen gross in Safari zum Abtippen. Daneben Knopf *Nur hier im Browser verwenden*.
  Android/Desktop: Code sofort verbrauchen (Browser und installierte App teilen Cookies).
- **Gültigkeit:** bis du das Gerät in HA entfernst. Bei jedem Besuch wird das Cookie erneuert (gleitend); nach X Tagen ohne Nutzung
  verfällt es (Einstellung, Vorschlag 90). Hinweis iPhone: Safari kann Cookies hinter CNAME auf 7 Tage kürzen – durch das
  Erneuern bei jedem Besuch bleibt man gekoppelt, solange die Seite mind. 1× pro Woche geöffnet wird; sonst neuer Code.
- **HA:** Liste der gekoppelten Geräte (Name, gekoppelt am, zuletzt gesehen – keine IP), *Entfernen* pro Gerät, *Alle entfernen*.
- **Sync:** bleibt HMAC A/B + Nonce + ±60 s; ohne Service-Token. Sync-Pfade nehmen nie ein Geräte-Cookie an, Seiten-Pfade nie eine Signatur.
- **Schutz:** Rate-Limit pro IP und global auf den Code-Endpunkt; kein dauerhaftes Aussperren (Code verfällt einfach);
  gleiche Antwortzeit bei falschem/abgelaufenem Code; CSRF wie bisher; CSP unverändert.
- **Weg:** Access bleibt als Option für Domains bei Cloudflare (Einstellung *Anmeldung: Access | Gerätecode*).
- Tests: Code einmalig, Ablauf, 3 Versuche, Replay, Cookie-Flags, Entfernen wirkt sofort, Sync ohne Cookie / Seite ohne Signatur.

## #9 Herkunft der Liste anzeigen (Idee 04.12.; „mach es“ 04.12.; ✅ 0.4.1)
- Das Logo der Herkunft **ersetzt das Listen-Icon** im Kopf der Liste und in den Reitern (Entscheid 04.12. – das Listen-Icon
  wiederholte sich nur). Darunter klein der Name der Integration, aus der die Liste kommt,
  z. B. „Alexa Devices“, „CalDAV“, „Google Tasks“, „Microsoft To Do“, „Einkaufsliste (HA)“.
- Logo: das offizielle Integrations-Icon, das auch Home Assistant selbst zeigt (`brands.home-assistant.io/<domain>/icon.png`,
  hell/dunkel); wir liefern keine fremden Logos mit. Fehlt ein Bild → neutrales Listen-Icon.
- Daten: `platform` aus dem Entity-Registry (haben wir schon) + Anzeigename der Integration; nur im HA-Snapshot,
  **nicht** auf die Webseite (dort keine fremden Bilder wegen CSP, und die Herkunft braucht dort niemand).
- Auch in den Einstellungen (Listen-Übersicht) neben jeder Liste – hilft beim Auswählen.
- Karten-Option `show_source` (Standard an).
- Tests: Zuordnung platform → Name/Icon-URL, unbekannte Integration, keine URL aus Fremddaten.

## #10 Kategorien ohne Lücken – Masonry-Layout, responsive (Wunsch 04.12.; „mach es“ 04.12.; ✅ 0.4.2)
Problem: Die Kategorie-Karten liegen in einem Raster mit festen Zeilen; eine hohe Karte (z. B. „Käse, Milch & Eier“)
macht die ganze Zeile hoch → grosse leere Flächen neben kurzen Karten (Screenshot 04.12., Tablet, 3 Spalten).
- **Masonry:** Karten stapeln sich pro Spalte direkt untereinander, ohne Leerraum. Umsetzung mit JS-Verteilung auf N Spalten:
  jede Karte kommt in die gerade kürzeste Spalte (geschätzte Höhe = Kopf + Zeilen × Zeilenhöhe), damit die
  **Laden-Reihenfolge** von links nach rechts / oben nach unten erhalten bleibt. Kein CSS-`columns` (würde die Reihenfolge
  spaltenweise von oben nach unten umsortieren).
- **Responsive nach Platz, nicht nach Bildschirm:** Spaltenzahl aus der Breite der Karte/des Panels
  (ResizeObserver): < 560 px → 1, < 900 px → 2, < 1300 px → 3, sonst 4. Kartenoption `columns: auto|1|2|3|4` bleibt;
  `auto` = so. Gilt für Panel und Dashboard-Karte (Tablet hoch/quer passt sich beim Drehen an).
- Gleicher Abstand (12 px) zwischen allen Karten, keine Mindesthöhe.
- Beim Abhaken/Ausblenden springen Karten nicht in eine andere Spalte, solange der Fortschrittsbalken läuft
  (Verteilung erst nach dem Ausblenden neu).
- Test: Verteilung (Reihenfolge, kürzeste Spalte), Spaltenzahl je Breite; Browser-Check 390 / 768 / 1024 / 1366 px.

## #11 Tarnseite für Fremde (Idee 04.12.; „mach es“ 04.12.; ✅ 0.4.2 – Text „leerer Kühlschrank“)
Wer die Adresse ohne gekoppeltes Gerät öffnet, sieht nicht „Gerät koppeln“, sondern eine harmlose, lustige Seite
(z. B. „Hier gibt’s nichts zu sehen – nur einen leeren Kühlschrank.“ mit kleiner Animation, ohne Hinweis auf
Home Assistant, Listen oder Familie). Seitentitel neutral, `noindex` bleibt.
- **Weg zum Koppeln:** nur mit dem QR-Link (`#pair=…`) – oder versteckt: Logo/Kühlschrank **5× antippen** öffnet das
  Code-Feld. Nötig fürs iPhone: die App auf dem Home-Bildschirm startet ohne Code im Link und braucht die Eingabe.
- Gekoppelte Geräte sehen wie bisher direkt die Listen.
- Ehrlich: Das ist Tarnung, kein zusätzlicher Schutz. Der Schutz bleibt der Einmal-Code + Geräte-Schlüssel; ohne
  Kopplung liefert die Seite schon heute keine Daten. Der App-Code ist öffentlich (Open Source).
- Antworten der API bleiben gleich (401 ohne Gerät), damit HA und gekoppelte Geräte unverändert funktionieren.
- Einstellung in HA: *Fremden zeigen*: „Tarnseite“ (Standard) oder „Code-Eingabe“.
- Tests: ohne Gerät → Tarnseite, kein Wort „Liste/Home Assistant“ im HTML-Text der Tarnseite; QR-Link → Koppeln;
  5× tippen → Code-Feld; gekoppelt → Listen.

## Offen
- Family Planer: Modul „Smarte Listen“ entfernen, sobald diese Integration läuft (Family Planer NEXT.md #78).
- Übernommene Ideen aus dem Family Planer (#74.5, #74.6): Grundwort zuerst (Apfelsaft → Getränke, Butterkekse → Süsses);
  Schweizer Sortiment (Sbrinz, Wienerli, Ovomaltine, Rivella, Gnocchi …) + Abteilung „Kühlregal“.
- Idee: Hinzufügen auf der Webseite (bewusst noch nicht): bräuchte freien Text ins Haus → nur reiner Text, Längenlimit,
  eigene Bestätigung in HA.
- Idee: Reihenfolge der Kategorien pro Laden (Weg durch den Laden).
- Idee: Automatische Klick-Tests des Panels im CI (Playwright, Beispieldaten).

## #12 Downloads zählen über Release-zip (Idee 06.12.; „mach es“ 06.12.; ✅ 0.5.2)
- **Was:** Bei jedem Release hängt ein Workflow automatisch ein zip an (`family_lists.zip` mit dem Inhalt von `custom_components/family_lists`). In `hacs.json` kommen `"zip_release": true` und `"filename": "family_lists.zip"`. HACS lädt dann genau dieses zip.
- **Warum:** Heute zählt GitHub keine Installationen (keine Release-Dateien → 0 Downloads; HACS lädt das Repo-Archiv, das wird nicht gezählt). Mit dem zip zählt GitHub jeden Download pro Release (`download_count` über die API).
- **Grenzen:** zählt Downloads, nicht Nutzer – jedes Update zählt neu; manuelle Installationen fehlen. Für aktive Installationen zusätzlich die Home-Assistant-Analytics anschauen (nur Nutzer mit eingeschalteten Analytics, also eine Untergrenze).
- **Prüfen bei der Umsetzung:** Release-Workflow erweitern (zip bauen + anhängen), Version im zip = Tag; HACS-Validierung und hassfest grün; Test, der `hacs.json` und den Dateinamen prüft; README EN/DE: Installation unverändert.
- **Optional:** kleines Skript `tools/download_stats.py` (Downloads pro Release, nur lesend, ohne Token) oder Anzeige im Diagnose-Download.
- **Einstellung nötig?** Nein – betrifft nur die Auslieferung, nicht die Nutzer.
