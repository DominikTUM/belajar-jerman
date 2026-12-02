# Architektur

[← Dokumentation](README.md)

```
Browser (React, PWA)
  ├─ IndexedDB-Cache: Inhaltsbündel (ETag), Lernstand, Wörterbuchtreffer
  └─ Service Worker: App-Shell & Assets
        │  HTTPS
Node 24 / Express (TypeScript)
  ├─ REST-API  /api/*
  ├─ MCP-Server  /mcp  (Streamable HTTP, token)
  ├─ MongoDB        Nutzer, Karten, Wiederholungen, Ergebnisse, Inhalte
  ├─ Redis          Sessions, Rate-Limits, WebAuthn-Challenges, Cache
  └─ Elasticsearch  Volltextsuche (Deutsch/Indonesisch)
```

## Mehrbenutzerbetrieb

Jede Person hat ein eigenes Konto (Passkey oder Passwort); der Lernstand ist pro Nutzer getrennt. Die Registrierung ist offen, begrenzt auf 10 pro Stunde und IP (`ALLOW_REGISTRATION`). Abrechnung gibt es noch nicht.

## Inhalte

Die Inhalte werden als versioniertes Bündel (`/api/content`, ETag) ausgeliefert; Clients laden nur bei Versionswechsel neu.

## Zweisprachige Oberfläche

Der Übersetzungsschlüssel ist der deutsche Text: `t("…")` mit dem Wörterbuch `src/i18n/id.ts` (Indonesisch). Die Sprache liegt unter `belajar-jerman.lang`; Standard ist Indonesisch, außer der Browser ist deutsch.

## Lernalgorithmus

Wiederholungen plant `ts-fsrs` (FSRS). Produktive Karten schalten sich frei, sobald die Wiedererkennung stabil ist.

## Offline

Die App startet aus dem lokalen Snapshot (IndexedDB); Bewertungen werden in eine Warteschlange gelegt und synchronisiert.

## Tests

```bash
npm run typecheck
npm test
npm run test:e2e -- http://localhost:3000 "<Pfad zu Chrome>"
```

## Screenshots neu erzeugen

```bash
ORIGIN=http://localhost:3999 RP_ID=localhost PORT=3999 node server/index.ts &
node scripts/screenshots.mjs http://localhost:3999 "<Pfad zu Chrome>" docs/screenshots
```
