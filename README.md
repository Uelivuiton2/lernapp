# Meine Lern-App

Eine kostenlose, lokal-first Lern-App für deine eigenen Schulunterlagen in vier Fächern.
Läuft als Progressive Web App (PWA) im Browser — kein Abo, kein eigener Server, keine Cloud-Pflicht.

## Voraussetzungen

- Ein aktueller Browser (Chrome, Edge oder Firefox) auf PC, Tablet oder Smartphone.
- Für den ersten Start: eine Internetverbindung (lädt einmalig ein paar kostenlose Bibliotheken für PDF-/Word-/PowerPoint-Lesen und Texterkennung). Danach funktioniert die App auch offline.
- Kein Node.js, kein npm, kein Build-Schritt nötig — reines HTML/CSS/JavaScript.

## Installation & Start

**Lokal auf dem PC — am einfachsten:**
1. Doppelklick auf `start.bat` in diesem Ordner.
2. Startet einen kleinen lokalen Server über PowerShell (bereits in jedem Windows enthalten, keine Installation nötig) und öffnet danach automatisch den Browser mit der App.
3. Meldet der Browser „keine Verbindung möglich“: Seite neu laden (F5) — der Server braucht manchmal 1–2 Sekunden länger zum Starten.
4. Im Browser über das Menü „App installieren“ wählen — die App erscheint dann wie ein eigenes Programm. Zum Beenden das Fenster „LernApp-Server“ einfach schließen.

*(Hinweis: `index.html` funktioniert nicht per direktem Doppelklick, weil Service Worker eine `http://`-Adresse brauchen, kein `file://` — deshalb der kleine Server über `start.bat`.)*

**Über GitHub Pages (kostenlos, für PC und Smartphone gleichzeitig):**
1. Kostenlosen Account auf github.com anlegen (falls noch nicht vorhanden).
2. Ein neues, leeres Repository erstellen (z. B. `lernapp`).
3. Den Inhalt dieses Ordners in das Repository hochladen.
4. Unter „Settings → Pages“ die Veröffentlichung aus dem Hauptzweig (`main`) aktivieren.
5. Die von GitHub angezeigte Adresse (`https://DEINNAME.github.io/lernapp/`) auf PC und Smartphone öffnen und dort „Zum Startbildschirm hinzufügen“ bzw. „App installieren“ wählen.

**Wichtig:** Die App speichert alle Daten **pro Gerät und Browser** lokal (IndexedDB). PC und Smartphone haben also jeweils einen eigenen Datenbestand. Um sie abzugleichen, nutze die Export-/Import-Funktion in den Einstellungen (siehe unten).

## Material-Ordner automatisch einbinden

Statt jede Datei einzeln über „Unterlagen hochladen“ auszuwählen, kann in den **Einstellungen** ein Ordner auf dem Computer (z. B. dein Ordner „Schule“) direkt mit der App verknüpft werden:

1. Lege darin **einen Unterordner pro Fach** an, mit genau dem Namen, den das Fach in der App trägt (siehe Fachnamen in den Einstellungen).
2. In den Einstellungen → „Material-Ordner verknüpfen“ → „Ordner verknüpfen“ → den Ordner „Schule“ auswählen.
3. Ab sofort prüft die App bei jedem Öffnen automatisch, ob neue oder geänderte Dateien in den Fach-Unterordnern liegen, und importiert sie selbständig — ein zusätzlicher Klick auf „Jetzt synchronisieren“ in den Einstellungen funktioniert jederzeit auch manuell.
4. Legst du einen neuen Unterordner an, dessen Name noch keinem Fach entspricht, fragt die App beim nächsten Sync einmalig nach, welchem Fach er zugeordnet werden soll (oder ob er ignoriert werden soll) — danach merkt sie sich das.

**Einschränkungen:** Funktioniert nur in **Chrome oder Edge** auf dem Computer (File System Access API), nicht in Firefox, Safari oder auf dem Smartphone-Browser — dort weiterhin über den normalen Datei-Upload im jeweiligen Fach. Der Zugriff gilt nur lesend; es wird im Ordner selbst nichts verändert oder gelöscht. Nach einem Browser-Neustart kann der Zugriff zurückgesetzt werden — die App zeigt das dann an und fragt per Klick erneut danach. Jede automatisch importierte Datei durchläuft genau denselben Ablauf wie ein manueller Upload (inkl. „Kartenvorschläge erzeugen“ und OCR bei Scans) — nichts wird ungeprüft übernommen.

## Startpaket mit echten Lernkarten

Beim allerersten Öffnen der App (egal auf welchem Gerät — PC, Handy oder Tablet) benennt sie die vier Fächer automatisch auf **Bau, Buchhaltung, Immobilien Managment, Recht** und legt pro Kapitel des Kursmaterials ein Dokument mit bereits bestätigten Lernkarten an (direkt aus den Original-Präsentationen/PDFs erstellt). So kann sofort mit dem Lernen begonnen werden, ohne zuerst Dateien hochzuladen.

- **Bau:** 5 Kapitel (Gebäudebewirtschaftung, Energieeffizienz, Renovationsablauf, Planungsstufen, Baukostenplan BKP)
- **Immobilien Managment:** 8 Kapitel (Grundlagen, Bewirtschaftungsvertrag/Stammakten, Marketing, STWEG, Hauswartung, Mietvertrag, Beendigung Mietverhältnis, Objektübergabe)
- **Recht:** 6 Blöcke (Rechtsgrundlagen, Obligationenrecht, Vertragsrecht, Mietrecht, Werkvertrag/Auftrag, Arbeitsrecht)
- **Buchhaltung:** noch kein Rohmaterial im Ordner „Schule“ vorhanden — hier bleibt das Fach vorerst leer

Das ist ein **Startpaket mit den wichtigsten Fakten je Kapitel**, keine vollständige Abdeckung des gesamten Stoffs (inkl. aller Übungsaufgaben und Prüfungsarchive). Weiteres Material kann jederzeit manuell hochgeladen oder — auf dem PC in Chrome/Edge — über den verknüpften Material-Ordner automatisch nachgezogen werden (siehe oben). Die Installation läuft nur einmal pro Gerät/Browser; sie überschreibt keine bereits vorhandenen eigenen Karten.

## Backup & Wiederherstellung

- Einstellungen → „Vollständigen Export herunterladen (JSON)“ erstellt eine Datei mit allen Original-Unterlagen, Karten, Quellenangaben, Lernverlauf und Einstellungen.
- Diese Datei regelmäßig sichern (z. B. auf einem USB-Stick oder in einer Cloud deiner Wahl).
- Einstellungen → „Export importieren“ stellt einen früheren Stand wieder her oder überträgt die Daten auf ein anderes Gerät.
- Zusätzlich gibt es einen CSV-Export als lesbare Karten-Übersicht (ohne Originaldateien).

## Datenhaltung & Synchronisierung

- Alle Daten liegen standardmäßig **nur lokal** im Browser-Speicher (IndexedDB) des jeweiligen Geräts.
- Es gibt **keine automatische Cloud-Synchronisierung**, weil kostenlose, dauerhaft zuverlässige Sync-Dienste nicht garantiert werden können. Stattdessen: manueller Export/Import.
- Nichts wird an externe Dienste gesendet, solange die KI-Funktion in den Einstellungen deaktiviert ist (Standard).

## Laufende Kosten

- **Keine**, solange du die App lokal oder über GitHub Pages (kostenlose Stufe) nutzt.
- Die genutzten externen Bibliotheken (pdf.js, Tesseract.js, Mammoth.js, JSZip) sind kostenlose Open-Source-Projekte, geladen über ein kostenloses CDN.
- Falls du später eine echte KI-Funktion aktivierst (lokales Modell oder externer Dienst), können dort je nach Anbieter Kosten entstehen — die App weist das vorher deutlich aus und sendet nie automatisch Daten.

## Wiederholungsalgorithmus (Spaced Repetition)

Vereinfachte SM-2-Variante (siehe `js/srs.js`):
- Jede Karte hat einen Leichtigkeitsfaktor (`ease`, Start 2,5) und ein Intervall in Tagen.
- **Falsch** → Intervall zurück auf 1 Tag, `ease` sinkt leicht.
- **Teilweise richtig / unsicher** → Intervall wächst nur langsam (×1,3), `ease` sinkt leicht.
- **Richtig** → Intervall wächst normal (× `ease`).
- **Sicher gewusst** → Intervall wächst stärker (× `ease` × 1,3), `ease` steigt leicht.
- Ein Maximalintervall (60 Tage) sorgt dafür, dass auch sicher beherrschte Inhalte nie ganz aus der Wiederholung verschwinden.
- „Sicher beherrscht“ (Fortschrittsanzeige) erfordert mehrere richtige Antworten mit zeitlichem Abstand (Intervall ≥ 14 Tage) — nicht nur eine einmalig richtige Antwort.

## Welche Funktionen laufen lokal, welche optional extern?

| Funktion | Läuft... |
|---|---|
| Material verwalten, Karten, Wiederholung, Lernplan, Export/Import | **Lokal**, ohne Internet (nach erstem Laden) |
| PDF-/Word-/PowerPoint-Text lesen | **Lokal im Browser** (Bibliotheken werden einmalig geladen und dann zwischengespeichert) |
| Texterkennung (OCR) für Scans/Bilder | **Lokal im Browser** über Tesseract.js, keine Cloud-API |
| Regelbasierte Erklärfunktion | **Lokal**, ohne KI |
| Optionale KI-Erklärungen | **Nur wenn in den Einstellungen aktiviert** — erst dann wird mit einem lokalen Modell oder einem separat gewählten Dienst kommuniziert |

## Bekannte Einschränkungen (Version 1)

- Die automatische Kartenerzeugung ist **regelbasiert** (einfache Muster wie „X ist Y“ sowie Lückentexte) — kein Sprachverständnis. Jede Karte muss vom Nutzer bestätigt oder bearbeitet werden, bevor sie in die Wiederholung einfließt.
- PowerPoint-Extraktion liest reinen Folientext, keine Bilder/Diagramme innerhalb der Folien.
- OCR-Genauigkeit hängt von der Scan-Qualität ab; Ergebnis sollte geprüft werden.
- Cross-Device-Sync ist manuell (Export/Import), keine automatische Cloud-Synchronisierung.
- Die „Realistisch bis Zieltermin“-Schätzung ist eine grobe Richtwert-Rechnung, keine garantierte Prognose.
- Demo-Daten sind klar mit „Demo“ gekennzeichnet und können in den Einstellungen jederzeit entfernt werden, ohne echte Unterlagen zu beeinflussen.

## Datenschutz

- Originaldateien werden beim Import nicht verändert.
- Es werden keine externen Fakten ergänzt — bei unklaren Quellen markiert die App den Inhalt als „unklar“, statt zu raten.
- Löschen ist immer mit einer Bestätigung versehen.
