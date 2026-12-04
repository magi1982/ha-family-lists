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

## Offen
- Family Planer: Modul „Smarte Listen“ entfernen, sobald diese Integration läuft (Family Planer NEXT.md #78).
- Übernommene Ideen aus dem Family Planer (#74.5, #74.6): Grundwort zuerst (Apfelsaft → Getränke, Butterkekse → Süsses);
  Schweizer Sortiment (Sbrinz, Wienerli, Ovomaltine, Rivella, Gnocchi …) + Abteilung „Kühlregal“.
- Idee: Hinzufügen auf der Webseite (bewusst noch nicht): bräuchte freien Text ins Haus → nur reiner Text, Längenlimit,
  eigene Bestätigung in HA.
- Idee: Reihenfolge der Kategorien pro Laden (Weg durch den Laden).
- Idee: Automatische Klick-Tests des Panels im CI (Playwright, Beispieldaten).
- Idee: Dashboard-Karte für das Küchen-Tablet (gleiche Ansicht wie das Panel, als Lovelace-Karte).
