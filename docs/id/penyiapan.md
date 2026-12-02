# Pemasangan & operasional

[← Dokumentasi](README.md)

## Prasyarat

- Node.js 24
- Docker (untuk MongoDB, Redis, dan Elasticsearch)
- Sekitar 2,5 GB RAM untuk seluruh stack

## Pengembangan lokal

```bash
npm install
npm run infra:up     # MongoDB, Redis, Elasticsearch (docker-compose.dev.yml)
npm run seed         # memuat konten
npm run dev          # API :3000, frontend http://localhost:5173
npm test             # tes unit
```

Tanpa Elasticsearch aplikasi tetap berjalan; hanya pencarian teks lengkap di kosakata yang nonaktif.

## Operasional dengan Docker Compose

```bash
docker compose up -d --build      # app + MongoDB + Redis + Elasticsearch (auto-seed)
```

Registrasi **terbuka** secara bawaan: siapa pun bisa membuat akun. Untuk menutupnya setel `ALLOW_REGISTRATION=false`. Pendaftaran dibatasi 10 per jam per alamat IP.

### Variabel lingkungan

| Variabel | Bawaan | Arti |
|---|---|---|
| `MONGO_URL` / `MONGO_DB` | `mongodb://localhost:27017` / `belajar-jerman` | MongoDB |
| `REDIS_URL` | `redis://localhost:6379` | Redis |
| `ELASTICSEARCH_URL` | `http://localhost:9200` | Elasticsearch |
| `ELASTICSEARCH_ENABLED` | `true` | `false` mematikan Elasticsearch sepenuhnya (pencarian berjalan lokal di browser) |
| `AUTO_SEED` | `false` | seed saat start jika database kosong |
| `ALLOW_REGISTRATION` | `true` | mengizinkan akun baru |
| `PUBLIC_URL` | – | URL publik (untuk panduan MCP) |
| `RP_ID` / `ORIGIN` | dari permintaan | domain dan origin WebAuthn (setel di belakang proxy) |
| `COOKIE_SECURE` / `TRUST_PROXY` | `false` / – | `true` di belakang reverse proxy HTTPS |

### Catatan

- **Passkey** memerlukan HTTPS (atau `localhost`). Di belakang reverse proxy setel `RP_ID`, `ORIGIN`, `COOKIE_SECURE=true`, dan `TRUST_PROXY`.
- **ARM64**: MongoDB 8 memerlukan ARMv8.2 (mis. Raspberry Pi 5, bukan Pi 4).

## Memuat konten

```bash
npm run seed
```

Seed bersifat idempoten; entri dengan `source: "admin"` tetap ada. Jalankan ulang setelah mengubah berkas sumber di `src/content/data/`.

## Tutor AI lewat MCP

1. Di aplikasi: **Akun → Tutor AI (MCP)** → buat token.
2. Hubungkan:
   - **Claude Code**: `claude mcp add --transport http belajar-jerman https://<host>/mcp --header "Authorization: Bearer <token>"`
   - **claude.ai / Claude Desktop** (konektor khusus): URL `https://<host>/mcp/<token>`
3. Prompt: `tutor`, `writing_practice`, `conversation_practice`. Kamu juga bisa menulis saja: *"Ayo berlatih menulis dalam bahasa Jerman tentang makanan."*

## Tes browser

```bash
npm run test:e2e -- http://localhost:3000 "<jalur ke Chrome>"
```

Tes mendaftar dengan passkey virtual, mengunjungi semua halaman, mengulang kartu, keluar, lalu masuk lagi.
