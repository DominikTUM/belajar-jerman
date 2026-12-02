# Belajar Jerman · Deutsch lernen

Aplikasi web (PWA) untuk **orang Indonesia yang belajar bahasa Jerman**, level A1 sampai B1.
Antarmuka dalam bahasa Indonesia, materi dalam bahasa Jerman.

*Deutsch: Lern-App für Indonesier, die Deutsch lernen (A1–B1). Oberfläche auf Indonesisch, Deutsch umschaltbar.*

## Dukung proyek ini

[![Donate](https://img.shields.io/badge/Donate-PayPal-green.svg)](https://www.paypal.com/donate/?hosted_button_id=TNSYA2FQA3RP8)

Belajar Jerman gratis digunakan. Jika aplikasi ini membantu belajarmu, donasi sangat berarti: dana ini membiayai konten baru, latihan, dan layanan hosting.

*Unterstützen: Wenn dir die App hilft, freue ich mich über eine Spende per PayPal (Button oben).*

## Fitur

- **Kosakata** A1–B1 (~680 kata) dengan artikel (der/die/das), bentuk jamak, contoh kalimat, dan terjemahan
- **Kartu ulang** dengan penjadwalan FSRS (spaced repetition)
- **Tata bahasa**: 15 pelajaran dalam bahasa Indonesia dengan latihan interaktif
- **Latihan**: arti, terbalik, mengetik, der/die/das, jamak, mendengar, dikte, susun kalimat
- **Teks bacaan** dengan terjemahan dan pertanyaan, **tes level** A1–B1
- **Multi-pengguna (SaaS)**: registrasi terbuka, login dengan passkey atau kata sandi, data tersimpan di server
- Tutor AI lewat **MCP**, kamus (Wiktionary), PWA yang bisa dipasang di ponsel

## Menjalankan

```bash
docker compose up -d        # MongoDB, Redis, Elasticsearch, app
docker compose exec app npm run seed   # isi konten
```

Buka http://localhost:3000. Variabel penting: `ORIGIN`, `RP_ID` (domain untuk passkey), `ALLOW_REGISTRATION` (`true` = registrasi terbuka, default), `MONGO_URL`, `REDIS_URL`, `ELASTICSEARCH_URL`.

## Pengembangan

```bash
npm install
npm run dev          # frontend + server
npm run typecheck && npm test
node scripts/smoke.mjs http://localhost:3999 /usr/bin/google-chrome   # tes E2E
```

Stack: React/Vite, Express, Node 24 (TypeScript native), MongoDB, Redis, Elasticsearch (opsional), `ts-fsrs`, WebAuthn.

## Konten

Konten ada di `src/content/data/de/` (kosakata `kata|arti|pos|contoh|terjemahan|catatan`, tata bahasa, bacaan).

## Dokumentasi

- [Bahasa Indonesia](docs/id/README.md): tur fitur dengan tangkapan layar
- [Deutsch](docs/de/README.md): Feature-Tour mit Screenshots

## Lisensi

MIT
