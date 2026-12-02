# Belajar Jerman – Dokumentasi

[Bahasa Indonesia](README.md) · [Deutsch](../de/README.md) · [← kembali ke proyek](../../README.md)

Belajar Jerman adalah aplikasi belajar **bahasa Jerman (A1–B1) untuk penutur bahasa Indonesia**. Tampilan dan penjelasan dalam bahasa Indonesia, materinya bahasa Jerman. Gambar di bawah memperlihatkan tampilan bahasa Indonesia (versi Jerman ada di [dokumentasi Deutsch](../de/README.md)).

| Halaman | Isi |
|---|---|
| [Tur fitur](#tur-fitur) | Keliling semua bagian aplikasi (halaman ini) |
| [Pemasangan & operasional](penyiapan.md) | Instalasi, Docker, variabel lingkungan, registrasi, passkey, tutor AI |
| [Konten](konten.md) | Menambah dan mengubah kosakata, tata bahasa, dan bacaan |
| [Arsitektur](arsitektur.md) | Struktur, alur data, mode offline, tes |

## Tur fitur

### Daftar & masuk: passkey atau kata sandi

Siapa pun bisa **membuat akun sendiri** (registrasi terbuka). Masuk memakai **passkey** (sidik jari, Face ID, atau PIN), atau kata sandi. Di kanan atas kamu bisa beralih antara **Bahasa Indonesia** dan **Deutsch**.

<table><tr><td align="center" valign="top"><img src="../screenshots/id/login.png" width="210" alt="Halaman daftar dan masuk"><br><sub>Halaman daftar dan masuk</sub></td><td align="center" valign="top"><img src="../screenshots/id/dashboard.png" width="210" alt="Beranda dengan target harian"><br><sub>Beranda dengan target harian</sub></td><td align="center" valign="top"><img src="../screenshots/id/settings.png" width="210" alt="Pengaturan, termasuk bahasa"><br><sub>Pengaturan, termasuk bahasa</sub></td></tr></table>

### Ulangan harian (FSRS)

Satu sesi mencampur kartu yang jatuh tempo dan kartu baru. Jadwal diatur algoritma **FSRS**: setiap kartu muncul kembali sebelum kamu lupa. Di bawah tombol penilaian tertera kapan kartu muncul lagi.

<table><tr><td align="center" valign="top"><img src="../screenshots/id/review-front.png" width="210" alt="Kartu: Jerman → Indonesia"><br><sub>Kartu: Jerman → Indonesia</sub></td><td align="center" valign="top"><img src="../screenshots/id/review-back.png" width="210" alt="Terbuka, dengan contoh kalimat"><br><sub>Terbuka, dengan contoh kalimat</sub></td></tr></table>

Kartu produktif ("tulis dalam bahasa Jerman") baru dibuka setelah kamu mengenali kata tersebut.

### Bahasa Jerman

Bagian **Deutsch** memuat kosakata, tata bahasa, dan teks bacaan.

<table><tr><td align="center" valign="top"><img src="../screenshots/id/de-hub.png" width="210" alt="Beranda Deutsch"><br><sub>Beranda Deutsch</sub></td><td align="center" valign="top"><img src="../screenshots/id/de-vocab.png" width="210" alt="Kosakata A1–B1"><br><sub>Kosakata A1–B1</sub></td><td align="center" valign="top"><img src="../screenshots/id/de-grammar.png" width="210" alt="Pelajaran tata bahasa"><br><sub>Pelajaran tata bahasa</sub></td><td align="center" valign="top"><img src="../screenshots/id/de-readings.png" width="210" alt="Teks bacaan"><br><sub>Teks bacaan</sub></td></tr></table>

- **Kosakata**: sekitar 680 kata dengan artikel (der/die/das), bentuk jamak atau bentuk kata kerja, contoh kalimat, dan audio.
- **Tata bahasa**: 15 pelajaran dalam bahasa Indonesia dengan tabel, contoh, dan latihan (isian, pilihan ganda, susun kalimat, terjemahan).
- **Bacaan**: teks bertingkat dengan terjemahan dan pertanyaan pemahaman.

<p align="center"><img src="../screenshots/id/de-grammar-lesson-desktop.png" width="720" alt="Pelajaran tata bahasa di desktop"><br><sub>Pelajaran tata bahasa di desktop</sub></p>

<table><tr><td align="center" valign="top"><img src="../screenshots/id/de-grammar-lesson.png" width="210" alt="Pelajaran di ponsel"><br><sub>Pelajaran di ponsel</sub></td><td align="center" valign="top"><img src="../screenshots/id/de-reading.png" width="210" alt="Teks bacaan dengan terjemahan"><br><sub>Teks bacaan dengan terjemahan</sub></td></tr></table>

### Latihan dan tes

Mode latihan melatih keterampilan tertentu: arti kata, terbalik, mengetik, **der/die/das**, **bentuk jamak**, mendengar, dikte, tata bahasa, dan susun kalimat. Untuk tiap level A1–B1 ada **tes** campuran (batas lulus 70 %). Daftar "Can-do" menunjukkan apa yang sudah kamu kuasai.

<table><tr><td align="center" valign="top"><img src="../screenshots/id/practice.png" width="210" alt="Mode latihan"><br><sub>Mode latihan</sub></td><td align="center" valign="top"><img src="../screenshots/id/tests.png" width="210" alt="Tes level"><br><sub>Tes level</sub></td></tr></table>

### Jelajahi, kemajuan, dan menulis

- **Jelajahi**: kata acak dari Wiktionary untuk membuka wawasan.
- **Kemajuan**: rentetan hari, ulangan, aktivitas, dan jadwal 14 hari ke depan.
- **Menulis**: catatan sesi dengan tutor AI (penilaian, koreksi, kata baru) dan topik belajar dari kesalahan yang berulang.

<table><tr><td align="center" valign="top"><img src="../screenshots/id/discover.png" width="210" alt="Jelajahi"><br><sub>Jelajahi</sub></td><td align="center" valign="top"><img src="../screenshots/id/progress.png" width="210" alt="Kemajuan"><br><sub>Kemajuan</sub></td><td align="center" valign="top"><img src="../screenshots/id/journal.png" width="210" alt="Menulis & topik belajar"><br><sub>Menulis & topik belajar</sub></td></tr></table>

### Di desktop

Aplikasi menyesuaikan diri dengan layar besar.

<p align="center"><img src="../screenshots/id/dashboard-desktop.png" width="640" alt="Beranda di desktop"><br><sub>Beranda di desktop</sub></p>

<p align="center"><img src="../screenshots/id/progress-desktop.png" width="640" alt="Kemajuan di desktop"><br><sub>Kemajuan di desktop</sub></p>

### Tutor AI lewat MCP

Di **Akun → Tutor AI (MCP)** kamu membuat token dan menghubungkan Claude atau klien MCP lain. Tutor mengenal kemajuanmu, berlatih menulis dengan kata yang sudah kamu kenal, mengoreksi, dan mencatat kesalahan. Panduan ada di [Pemasangan](penyiapan.md#tutor-ai-lewat-mcp).

---

Gambar dibuat otomatis oleh `scripts/screenshots.mjs` (lihat [Arsitektur](arsitektur.md#membuat-ulang-tangkapan-layar)).
