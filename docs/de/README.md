# Belajar Jerman – Dokumentation

[Deutsch](README.md) · [Bahasa Indonesia](../id/README.md) · [← zurück zum Projekt](../../README.md)

Belajar Jerman ist eine Lern-App für **Deutsch (A1–B1) für Indonesisch-Sprechende**. Oberfläche und Erklärungen sind auf Indonesisch, die Lerninhalte auf Deutsch; die Oberfläche lässt sich auf Deutsch umschalten. Die Bilder zeigen die deutsche Oberfläche (die indonesische Fassung steht in der [indonesischen Dokumentation](../id/README.md)).

| Seite | Inhalt |
|---|---|
| [Feature-Tour](#feature-tour) | Rundgang durch alle Bereiche (diese Seite) |
| [Einrichtung & Betrieb](einrichtung.md) | Installation, Docker, Umgebungsvariablen, Registrierung, Passkeys, KI-Tutor |
| [Inhalte](inhalte.md) | Wortschatz, Grammatik und Lesetexte erweitern |
| [Architektur](architektur.md) | Aufbau, Datenfluss, Offline-Betrieb, Tests |

## Feature-Tour

### Registrieren und anmelden: Passkey oder Passwort

Jede Person kann sich **selbst registrieren** (offene Registrierung, für den Mehrbenutzerbetrieb). Die Anmeldung läuft über **Passkeys** (Fingerabdruck, Face ID oder PIN), alternativ per Passwort. Oben rechts wechselst du zwischen **Bahasa Indonesia** und **Deutsch**; Standard ist Indonesisch, außer der Browser ist deutsch.

<table><tr><td align="center" valign="top"><img src="../screenshots/de/login.png" width="210" alt="Registrierung und Anmeldung"><br><sub>Registrierung und Anmeldung</sub></td><td align="center" valign="top"><img src="../screenshots/de/dashboard.png" width="210" alt="Startseite mit Tagesziel"><br><sub>Startseite mit Tagesziel</sub></td><td align="center" valign="top"><img src="../screenshots/de/settings.png" width="210" alt="Einstellungen, u. a. Sprache"><br><sub>Einstellungen, u. a. Sprache</sub></td></tr></table>

### Tägliche Wiederholung (FSRS)

Eine Sitzung mischt fällige und neue Karten. Die Abstände richtet der Lernalgorithmus **FSRS**: Jede Karte kommt kurz vor dem Vergessen wieder. Unter den Bewertungsknöpfen steht, wann sie wiederkehrt.

<table><tr><td align="center" valign="top"><img src="../screenshots/de/review-front.png" width="210" alt="Karte: Deutsch → Indonesisch"><br><sub>Karte: Deutsch → Indonesisch</sub></td><td align="center" valign="top"><img src="../screenshots/de/review-back.png" width="210" alt="Aufgedeckt, mit Beispielsatz"><br><sub>Aufgedeckt, mit Beispielsatz</sub></td></tr></table>

Produktive Karten („Schreibe auf Deutsch“) werden erst freigeschaltet, wenn die Wiedererkennung sitzt.

### Deutsch

Der Bereich **Deutsch** bündelt Wortschatz, Grammatik und Lesetexte.

<table><tr><td align="center" valign="top"><img src="../screenshots/de/de-hub.png" width="210" alt="Hub"><br><sub>Hub</sub></td><td align="center" valign="top"><img src="../screenshots/de/de-vocab.png" width="210" alt="Wortschatz A1–B1"><br><sub>Wortschatz A1–B1</sub></td><td align="center" valign="top"><img src="../screenshots/de/de-grammar.png" width="210" alt="Grammatiklektionen"><br><sub>Grammatiklektionen</sub></td><td align="center" valign="top"><img src="../screenshots/de/de-readings.png" width="210" alt="Lesetexte"><br><sub>Lesetexte</sub></td></tr></table>

- **Wortschatz**: rund 680 Wörter mit Artikel, Plural bzw. Verbformen, Beispielsatz und Audio.
- **Grammatik**: 15 Lektionen auf Indonesisch mit Tabellen, Beispielen und Übungen (Lückentext, Multiple Choice, Satzbau, Übersetzung).
- **Lesetexte**: gestufte Texte mit Übersetzung und Verständnisfragen.

<p align="center"><img src="../screenshots/de/de-grammar-lesson-desktop.png" width="720" alt="Grammatiklektion am Desktop"><br><sub>Grammatiklektion am Desktop</sub></p>

<table><tr><td align="center" valign="top"><img src="../screenshots/de/de-grammar-lesson.png" width="210" alt="Lektion am Handy"><br><sub>Lektion am Handy</sub></td><td align="center" valign="top"><img src="../screenshots/de/de-reading.png" width="210" alt="Lesetext mit Übersetzung"><br><sub>Lesetext mit Übersetzung</sub></td></tr></table>

### Üben und Tests

Die Übungsmodi trainieren einzelne Fähigkeiten: Bedeutung, umgekehrt, Tippen, **der/die/das**, **Plural**, Hören, Diktat, Grammatik und Satzbau. Für A1–B1 gibt es je einen gemischten **Test** (Bestehensgrenze 70 %); die Can-do-Listen zeigen, was du schon kannst.

<table><tr><td align="center" valign="top"><img src="../screenshots/de/practice.png" width="210" alt="Übungsmodi"><br><sub>Übungsmodi</sub></td><td align="center" valign="top"><img src="../screenshots/de/tests.png" width="210" alt="Niveautests"><br><sub>Niveautests</sub></td></tr></table>

### Entdecken, Fortschritt und Schreiben

- **Entdecken**: zufällige Wörter aus dem Wiktionary zum Stöbern.
- **Fortschritt**: Serie, Wiederholungen, Aktivität und Fälligkeiten der nächsten 14 Tage.
- **Schreiben**: Sitzungen mit dem KI-Tutor (Bewertung, Korrekturen, neue Wörter) und wiederkehrende Fehler als Lernthemen.

<table><tr><td align="center" valign="top"><img src="../screenshots/de/discover.png" width="210" alt="Entdecken"><br><sub>Entdecken</sub></td><td align="center" valign="top"><img src="../screenshots/de/progress.png" width="210" alt="Fortschritt"><br><sub>Fortschritt</sub></td><td align="center" valign="top"><img src="../screenshots/de/journal.png" width="210" alt="Schreiben & Lernthemen"><br><sub>Schreiben & Lernthemen</sub></td></tr></table>

### Am Desktop

<p align="center"><img src="../screenshots/de/dashboard-desktop.png" width="640" alt="Startseite am Desktop"><br><sub>Startseite am Desktop</sub></p>

<p align="center"><img src="../screenshots/de/progress-desktop.png" width="640" alt="Fortschritt am Desktop"><br><sub>Fortschritt am Desktop</sub></p>

### KI-Tutor per MCP

Unter **Konto → KI-Tutor (MCP)** erzeugst du ein Token und verbindest Claude oder einen anderen MCP-Client. Der Tutor kennt den Lernstand, übt Schreiben mit bekannten Wörtern, korrigiert und trägt Fehler als Lernthemen ein. Siehe [Einrichtung](einrichtung.md#ki-tutor-per-mcp).

---

Die Screenshots entstehen automatisch mit `scripts/screenshots.mjs` (siehe [Architektur](architektur.md#screenshots-neu-erzeugen)).
