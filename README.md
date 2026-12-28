# Kalender-App

Jahreskalender mit eigenen Fotos, Feiertagen, Schulferien und Geburtstagen gestalten, drucken und als PDF speichern.

**App öffnen: https://tombueng.github.io/Kalender-App/**

Die App läuft vollständig im Browser. Es gibt keinen Server und kein Konto. Bilder, Geburtstage und Kalender bleiben auf dem eigenen Gerät. Online abgerufen werden nur Feiertage und Schulferien; dabei werden ausschließlich Jahr und Bundesland übertragen.

## Funktionen

- **Blätter:** Deckblatt und 12 Monate in DIN A4, entweder hoch (Bilder oben, Tabelle unten) oder quer (Bildseite und Tabellenseite). 60 Designs mit Vorschau (davon 42 kindliche wie Dinowelt, Piraten, Feuerwehr oder Feenwald), für den ganzen Kalender oder einzelne Blätter. Die Tage stehen als Tabelle (Wochentage links oder oben) oder als Tagesliste neben den Bildern.
- **Bilder:** 1 bis 4 pro Blatt, einzeln, per Ziehen und Ablegen oder über „Fotos verteilen“ für das ganze Jahr. Zuschneiden, drehen, skalieren, spiegeln, einpassen. Das Original bleibt erhalten.
- **Collagen:** Bilder frei verschieben, skalieren, drehen und überlappen, mit Hilfslinien, Rahmen, Formen und Schatten. „Passgenau“ berechnet Anordnungen ohne Beschnitt, „Streuen“ wirft die Fotos locker auf das Blatt.
- **Templates:** 141 Vorlagen für 1, 2, 3 und 4 Bilder, darunter 64 verspielte mit Sternen, Wolken, Blumen, Bärchen, Kätzchen, Häuschen und Luftballons. Eigene Templates erstellen, bearbeiten, exportieren und importieren.
- **Bundesland:** je Kalender wählbar (voreingestellt Bayern). Mit „Duplizieren“ entstehen Varianten desselben Kalenders für andere Länder.
- **Schulferien:** von [openholidaysapi.org](https://www.openholidaysapi.org), als farbiger Streifen am Tag, abschaltbar.
- **Feiertage:** von [feiertage-api.de](https://feiertage-api.de), ersatzweise [date.nager.at](https://date.nager.at). Ohne Netz werden die Termine berechnet. Muttertag, Advent, Fasching und andere Tage sind zuschaltbar.
- **Direkt bearbeiten:** Überschrift, Bildunterschrift, Polaroid-Text oder einen Tag auf dem Blatt anklicken und lostippen.
- **Ereignisse:** Geburtstag, Todestag, Hochzeitstag, Jahrestag, Jubiläum, Namenstag, Tauftag, einmaliger Termin und Sonstiges. Import aus Word-Kalenderblättern (.docx), CSV/Text, Kontakten (.vcf) oder JSON, mit Jahrgang oder Alter.
- **Austausch:** Ereignisse als CSV oder Kalenderdatei (.ics) exportieren, .ics aus Google, Outlook und Apple importieren.
- **Komfort:** Rückgängig und Wiederholen (Strg+Z, Strg+Y), Monate tauschen, Kalenderwochen, Warnung bei zu grob aufgelösten Fotos, Erinnerung an die Sicherung.
- **Offline:** Nach dem ersten Besuch läuft die App ohne Internet und lässt sich im Browser als App installieren.
- **Ausgabe:** Druck und PDF, einzelnes Blatt oder ganzer Kalender.
- **Mehrere Kalender** und Jahre nebeneinander.

## Daten sichern

Alles liegt im Speicher des Browsers. Wer die Browserdaten löscht, löscht auch den Kalender. Unter „Sichern / Laden“ lässt sich eine ZIP-Datei mit allen Kalendern und Bildern erstellen und auf einem anderen Gerät wieder laden.

## Drucken

Im Druckdialog Papier A4, Skalierung 100 % und Ränder „Keine“ wählen. Die Vorlage „Klassisch“ nutzt die Schriften Kristen ITC, Lucida Handwriting und Arial Rounded, die mit Microsoft Office installiert werden. Fehlen sie, verwendet die App ähnliche Schriften.

## Entwicklung

Reines HTML, CSS und JavaScript (ES-Module), ohne Abhängigkeiten und ohne Build. Zum Entwickeln genügt ein lokaler Webserver im Projektordner. Tests: `tests/index.html` im Browser öffnen.

| Datei | Aufgabe |
| --- | --- |
| `js/app.js` | Oberfläche |
| `js/render.js` | Zeichnet jedes Blatt als SVG, für Bildschirm, Druck und PDF |
| `js/collage.js`, `js/imageEditor.js` | Collagen-Editor und Bildbearbeitung |
| `js/layouts.js`, `js/designs.js` | Templates und Designs |
| `js/holidays.js`, `js/birthdays.js` | Feiertage und Geburtstage |
| `sw.js`, `manifest.webmanifest` | Offline-Betrieb und Installation. Neue Dateien in `sw.js` eintragen |
| `js/store.js`, `js/exporter.js`, `js/zip.js` | Speicher, Druck, PDF, Sicherung |
