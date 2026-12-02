# Schichtbuch – Schichtplanung & Auswertung

Kleine iPhone-Web-App (PWA) für die Schichtleitung: Schichten mit Beginn, Ende und Position erfassen, das Trinkgeld nach Arbeitszeit verteilen und auswerten, wer wie oft wo gearbeitet hat. Auf dem Home-Bildschirm heißt sie „Schichtbuch“.

- Team-Stammliste: hinzufügen, entfernen, per Ziehen sortieren (Standard-Reihenfolge für neue Schichten)
- Reihenfolge pro Schicht: beim Anlegen („Wer arbeitet?“) und in der Übersicht per Ziehen änderbar; wird mit der Schicht gespeichert und ändert die Team-Reihenfolge nicht
- Optionale Positionen (Standard: Mainfloor 1–5, Boiler 1–4), pflegbar unter Einstellungen → Positionen
- Schicht: Datum frei wählbar, abhaken wer da war, pro Person Beginn und Ende eintragen (auch über Mitternacht, z. B. 22:00–06:00) und optional eine Position wählen
- Gesamttrinkgeld eintragen → Anteile werden live berechnet (nur nach Arbeitszeit in Minuten, auf den Cent gerundet, Summe stimmt immer exakt)
- Auswertung mit Zeitraum: Kennzahlen, Diagramm „Wer wie oft“, Tabelle „Wer wo“ und Details pro Person
- Export pro Schicht als PDF (eine Übersicht für alle) und CSV (für Excel), jeweils mit Position und Zeiten
- Alle Daten bleiben lokal auf dem iPhone, es gibt keinen Server und keine Datenbank

> Hinweis zum Update: Beim Umstieg auf Zeiten und Positionen werden zuvor gespeicherte Schichten verworfen, das Team bleibt erhalten.

## Daten sichern

Alle Daten liegen nur auf dem iPhone. Unter **Einstellungen → Daten** erstellt „Backup sichern“ eine Datei (`schichtbuch-backup-JJJJ-MM-TT.json`) mit Team, Positionen und allen Schichten – am besten in iCloud Drive ablegen. Ist das letzte Backup älter als 14 Tage, erinnert die Schichtliste daran.

„Backup importieren“ spielt eine solche Datei wieder ein (z. B. auf einem neuen iPhone). Vorhandene Daten bleiben erhalten; zugeordnet wird über interne Kennungen, sodass keine Doppelten entstehen. Bei derselben Schicht gewinnt die zuletzt bearbeitete Fassung. Hinweis: Wer lokal gelöscht wurde, aber noch im Backup steht, ist nach dem Import wieder da.

## Auf dem iPhone installieren

1. In **Safari** öffnen: <https://vanderbrandung.github.io/simon-trinkgeld/>
2. Teilen-Symbol → **„Zum Home-Bildschirm“**
3. Ab jetzt über das Symbol starten; die App funktioniert auch offline.

> Wichtig: Die Daten liegen nur in dieser App auf diesem iPhone. Wird die App vom Home-Bildschirm gelöscht, sind auch die gespeicherten Schichten weg. Exportierte PDFs/CSVs bleiben natürlich erhalten.

## Entwicklung

Voraussetzung: Node 22.

```bash
npm install
npm run dev      # lokaler Dev-Server
npm test         # Unit-Tests (Vitest)
npm run build    # Produktions-Build nach dist/
npm run preview  # Build lokal ansehen: http://localhost:4173/simon-trinkgeld/
```

Aufbau:

- `src/domain/` – Verteilung (`allocate`), Zeitrechnung (`time.ts`), Schichten (`shift.ts`), Auswertung (`analytics.ts`), Eingabe-Parsing, Formatierung, Zustandsänderungen
- `src/storage/` – Speichern in `localStorage` (Schlüssel `trinkgeld:v2`)
- `src/export/` – CSV, PDF (jsPDF), Teilen/Download
- `src/screens/`, `src/components/` – Oberfläche (Preact), Diagramme mit Chart.js

Design und Plan: `docs/superpowers/specs/` und `docs/superpowers/plans/`.

## Veröffentlichen (GitHub Pages)

Einmalig im GitHub-Repo:

1. Repo **öffentlich** stellen (GitHub Pages ist für private Repos nur mit bezahltem Plan verfügbar).
2. *Settings → Pages → Build and deployment → Source:* **GitHub Actions**.

Danach baut und veröffentlicht der Workflow `.github/workflows/deploy.yml` die App bei jedem Push auf `main` (oder manuell unter *Actions → Deploy to GitHub Pages → Run workflow*). Entwickelt wird auf `dev`; zum Veröffentlichen `dev` nach `main` mergen. Installierte Apps holen sich Updates beim nächsten Start automatisch.
