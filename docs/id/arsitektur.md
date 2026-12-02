# Arsitektur

[← Dokumentasi](README.md)

```
Browser (React, PWA)
  ├─ IndexedDB-Cache: bundel konten (ETag), kemajuan, hasil kamus
  └─ Service Worker: app shell & aset
        │  HTTPS
Node 24 / Express (TypeScript)
  ├─ REST-API  /api/*
  ├─ MCP-Server  /mcp  (Streamable HTTP, token)
  ├─ MongoDB        pengguna, kartu, ulangan, hasil, konten
  ├─ Redis          sesi, rate limit, tantangan WebAuthn, cache
  └─ Elasticsearch  pencarian teks lengkap (Jerman/Indonesia)
```

## Multi-pengguna

Setiap pengguna punya akun sendiri (passkey atau kata sandi); data kemajuan terpisah per pengguna. Registrasi terbuka dengan batas 10 per jam per IP (`ALLOW_REGISTRATION`). Penagihan belum ada.

## Konten

Konten dikirim sebagai bundel berversi (`/api/content`, ETag); klien hanya mengunduh ulang jika versi berubah.

## Dua bahasa antarmuka

Kunci terjemahan adalah teks Jerman: `t("…")` dengan kamus `src/i18n/id.ts` (Indonesia). Bahasa disimpan di `belajar-jerman.lang`; bawaan Indonesia kecuali browser berbahasa Jerman.

## Algoritma belajar

Ulangan dijadwalkan oleh `ts-fsrs` (FSRS). Kartu produktif terbuka setelah pengenalan stabil.

## Offline

Aplikasi dimulai dari snapshot lokal (IndexedDB); penilaian diantrekan dan disinkronkan saat server tersedia.

## Tes

```bash
npm run typecheck
npm test
npm run test:e2e -- http://localhost:3000 "<jalur ke Chrome>"
```

## Membuat ulang tangkapan layar

```bash
ORIGIN=http://localhost:3999 RP_ID=localhost PORT=3999 node server/index.ts &
node scripts/screenshots.mjs http://localhost:3999 "<jalur ke Chrome>" docs/screenshots
```
