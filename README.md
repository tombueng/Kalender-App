# Kalender-App

Jahreskalender mit eigenen Fotos, bayerischen Feiertagen und Geburtstagen gestalten, drucken und als PDF speichern.

**App öffnen: https://tombueng.github.io/Kalender-App/**

Die App läuft vollständig im Browser. Es gibt keinen Server und kein Konto. Bilder, Geburtstage und Kalender bleiben auf dem eigenen Gerät. Online abgerufen werden nur die Feiertage; dabei wird ausschließlich das Jahr übertragen.

## Funktionen

- **Blätter:** Deckblatt und 12 Monate in DIN A4, entweder hoch (Bilder oben, Tabelle unten) oder quer (Bildseite und Tabellenseite). 18 Designs mit Vorschau, für den ganzen Kalender oder einzelne Blätter. Die Tage stehen als Tabelle (Wochentage links oder oben) oder als Tagesliste neben den Bildern.
- **Bilder:** 1 bis 4 pro Blatt, einzeln, per Ziehen und Ablegen oder über „Fotos verteilen“ für das ganze Jahr. Zuschneiden, drehen, skalieren, spiegeln, einpassen. Das Original bleibt erhalten.
- **Collagen:** Bilder frei verschieben, skalieren, drehen und überlappen, mit Hilfslinien, Rahmen, Formen und Schatten. „Passgenau“ berechnet Anordnungen ohne Beschnitt, „Streuen“ wirft die Fotos locker auf das Blatt.
- **Templates:** 77 Vorlagen für 1, 2, 3 und 4 Bilder. Eigene Templates erstellen, bearbeiten, exportieren und importieren.
- **Feiertage Bayern:** von [feiertage-api.de](https://feiertage-api.de), ersatzweise [date.nager.at](https://date.nager.at). Ohne Netz werden die Termine berechnet. Muttertag, Advent, Fasching und andere Tage sind zuschaltbar.
- **Ereignisse:** Geburtstag, Todestag, Hochzeitstag, Jahrestag, Jubiläum, Namenstag, Tauftag, einmaliger Termin und Sonstiges. Import aus Word-Kalenderblättern (.docx), CSV/Text, Kontakten (.vcf) oder JSON, mit Jahrgang oder Alter.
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
| `js/store.js`, `js/exporter.js`, `js/zip.js` | Speicher, Druck, PDF, Sicherung |
