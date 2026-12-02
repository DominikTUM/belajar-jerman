# Konten belajar

[← Dokumentasi](README.md)

Seluruh konten ada di `src/content/data/de/` dan dimuat ke MongoDB dengan `npm run seed`.

| Berkas | Isi |
|---|---|
| `vocab-a.ts` | Kosakata A1 dan A2 |
| `vocab-b.ts` | Kosakata B1 |
| `grammar-a.ts` / `grammar-b.ts` | Pelajaran tata bahasa A1–A2 / B1 |
| `readings.ts` | Teks bacaan dan daftar "Can-do" |

## Format kosakata

Satu baris per kata, dipisah `|`:

```
kata|arti|pos|contoh|terjemahan contoh|catatan
der Tisch|meja|n|Der Tisch ist aus Holz.|Mejanya dari kayu.|die Tische
gehen|pergi|v|Ich gehe nach Hause.|Saya pulang.|er geht, ist gegangen
```

- Kata benda ditulis **dengan artikel**; kolom catatan berisi bentuk jamak ("–" jika tidak ada).
- Untuk kata kerja, catatan berisi bentuk dasar (Präsens, Perfekt); tambahkan "(trennbar)" untuk kata kerja terpisah.
- `pos`: `n`, `v`, `adj`, `adv`, `pron`, `num`, `prep`, `konj`, `part`, `q`, `phr`, `interj`, `propn`.

## Tata bahasa dan bacaan

Pelajaran memakai `gap`, `mc`, `ord`, dan `tr` (lihat `src/content/helpers.ts`): isian, pilihan ganda (opsi pertama benar, diacak saat tampil), susun kalimat, dan terjemahan Indonesia → Jerman. Penjelasan ditulis dalam bahasa Indonesia, contoh dalam bahasa Jerman.

Setelah mengubah berkas jalankan `npm test` (validasi konten) dan `npm run seed`.
