# NEXT – Ideen und offene Punkte

Neue Ideen zuerst hier sammeln; gebaut wird erst nach „mach es“.

## #1 Grundstein 0.1.0 (04.12.; „mach es“ 04.12.)
- Modul „Smarte Listen“ aus dem Family Planer übernommen (Kategorien-Logik 1:1, Tests übernommen).
- Alle To-do-Listen, auslassbar; Panel in der Seitenleiste.
- Web-Sync zu Cloudflare (nur Abhaken), Worker + mobile Seite im Ordner `worker/`.

## #2 Update 0.2.0 (04.12.; „mach es“ 04.12.)
- Einstellungsseite im Panel: pro Liste Aus / HA / HA + Web, Reihenfolge, Suche, Kategorien-Limit, Web-Status.
- Family-Planer-Listen (Ämtli, Erinnerungen) starten mit Aus; Einkaufslisten zuerst.
- Neues Panel-Design (HA-Farben, Bausteine wie Bifrost): Chips umbrechen statt abschneiden; neues Logo.

## #3 Dashboard-Karte `custom:family-lists-card` (Konzept 04.12., wartet auf „mach es“)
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

**Offene Fragen**
1. Welche der vorgeschlagenen Optionen sollen rein?
2. Soll die Karte für Admins ein ⚙ zum Panel zeigen?

## Offen
- Family Planer: Modul „Smarte Listen“ entfernen, sobald diese Integration läuft (Family Planer NEXT.md #78).
- Übernommene Ideen aus dem Family Planer (#74.5, #74.6): Grundwort zuerst (Apfelsaft → Getränke, Butterkekse → Süsses);
  Schweizer Sortiment (Sbrinz, Wienerli, Ovomaltine, Rivella, Gnocchi …) + Abteilung „Kühlregal“.
- Idee: Hinzufügen auf der Webseite (bewusst noch nicht): bräuchte freien Text ins Haus → nur reiner Text, Längenlimit,
  eigene Bestätigung in HA.
- Idee: Reihenfolge der Kategorien pro Laden (Weg durch den Laden).
- Idee: Automatische Klick-Tests des Panels im CI (Playwright, Beispieldaten).
