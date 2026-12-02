# Einrichtung & Betrieb

[← Dokumentation](README.md)

## Voraussetzungen

- Node.js 24
- Docker (für MongoDB, Redis und Elasticsearch)
- Etwa 2,5 GB RAM für den gesamten Stack

## Lokal entwickeln

```bash
npm install
npm run infra:up     # MongoDB, Redis, Elasticsearch (docker-compose.dev.yml)
npm run seed         # Inhalte laden
npm run dev          # API :3000, Frontend http://localhost:5173
npm test             # Unit-Tests
```

Ohne Elasticsearch startet die App trotzdem; nur die Volltextsuche im Wortschatz ist dann abgeschaltet.

## Betrieb mit Docker Compose

```bash
docker compose up -d --build      # App + MongoDB + Redis + Elasticsearch (Auto-Seed)
```

Die Registrierung ist standardmäßig **offen** (Mehrbenutzerbetrieb). Mit `ALLOW_REGISTRATION=false` wird sie geschlossen. Registrierungen sind auf 10 pro Stunde und IP begrenzt.

### Umgebungsvariablen

| Variable | Standard | Bedeutung |
|---|---|---|
| `MONGO_URL` / `MONGO_DB` | `mongodb://localhost:27017` / `belajar-jerman` | MongoDB |
| `REDIS_URL` | `redis://localhost:6379` | Redis |
| `ELASTICSEARCH_URL` | `http://localhost:9200` | Elasticsearch |
| `ELASTICSEARCH_ENABLED` | `true` | `false` schaltet Elasticsearch komplett ab (Suche läuft dann lokal im Browser) |
| `AUTO_SEED` | `false` | beim Start seeden, wenn die Datenbank leer ist |
| `ALLOW_REGISTRATION` | `true` | neue Accounts erlauben |
| `PUBLIC_URL` | – | öffentliche URL (für die MCP-Anleitung) |
| `RP_ID` / `ORIGIN` | aus der Anfrage | WebAuthn-Domain und -Origin (hinter einem Proxy setzen) |
| `COOKIE_SECURE` / `TRUST_PROXY` | `false` / – | hinter einem HTTPS-Reverse-Proxy auf `true` |

### Hinweise

- **Passkeys** brauchen HTTPS (oder `localhost`). Hinter einem Reverse-Proxy `RP_ID`, `ORIGIN`, `COOKIE_SECURE=true` und `TRUST_PROXY` setzen.
- **ARM64**: MongoDB 8 braucht ARMv8.2 (z. B. Raspberry Pi 5, nicht Pi 4).

## Inhalte laden

```bash
npm run seed
```

Das Seeding ist idempotent; Einträge mit `source: "admin"` bleiben erhalten. Nach Änderungen an `src/content/data/` erneut ausführen.

## KI-Tutor per MCP

1. In der App unter **Konto → KI-Tutor (MCP)** ein Token erstellen.
2. Verbinden:
   - **Claude Code**: `claude mcp add --transport http belajar-jerman https://<host>/mcp --header "Authorization: Bearer <token>"`
   - **claude.ai / Claude Desktop** (eigener Connector): URL `https://<host>/mcp/<token>`
3. Prompts: `tutor`, `writing_practice`, `conversation_practice`.

## Browser-Test

```bash
npm run test:e2e -- http://localhost:3000 "<Pfad zu Chrome>"
```

Der Test registriert sich mit einem virtuellen Passkey, besucht alle Seiten, wiederholt Karten, meldet sich ab und wieder an.
