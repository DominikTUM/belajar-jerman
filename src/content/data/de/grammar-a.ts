import type { GrammarPoint } from '../../types.ts';
import { gap, mc, ord, tr } from '../../helpers.ts';

const g = (p: Omit<GrammarPoint, 'lang'>): GrammarPoint => ({ lang: 'de', ...p });

export const GRAMMAR_A: GrammarPoint[] = [
  g({
    id: 'a1-artikel',
    level: 'A1',
    title: 'Kata sandang: der, die, das',
    summary: 'Setiap kata benda Jerman punya jenis kelamin: maskulin, feminin, atau netral.',
    body: `Bahasa Indonesia tidak punya kata sandang, tetapi bahasa Jerman punya. Setiap kata benda punya **jenis (Genus)**:

- **der** = maskulin (der Tisch, der Mann)
- **die** = feminin (die Lampe, die Frau)
- **das** = netral (das Buch, das Kind)
- **die** = jamak untuk semua jenis (die Tische)

**Tips penting:** Selalu hafalkan kata benda *bersama kata sandangnya*. Jenis tidak bisa ditebak dari artinya.

Kata sandang tak tentu: **ein** (der/das), **eine** (die). Bentuk negatif: **kein / keine** = "tidak ada".

Semua kata benda **ditulis dengan huruf kapital** di awal.`,
    examples: [
      ['Der Tisch ist groß.', 'Mejanya besar.'],
      ['Die Lampe ist neu.', 'Lampunya baru.'],
      ['Das Kind spielt.', 'Anak itu bermain.'],
      ['Ich habe einen Bruder.', 'Saya punya seorang saudara laki-laki.'],
    ],
    exercises: [
      mc('___ Buch ist interessant.', 'Das', 'Der', 'Die'),
      mc('___ Frau kommt aus Indonesien.', 'Die', 'Der', 'Das'),
      gap('___ Mann trinkt Tee. (der)', 'Der'),
      gap('Ich habe ___ Schwester. (ein/eine)', 'eine'),
      tr('Saya tidak punya anak.', 'Ich habe kein Kind.'),
    ],
  }),
  g({
    id: 'a1-praesens',
    level: 'A1',
    title: 'Kata kerja di Präsens',
    summary: 'Akhiran kata kerja berubah mengikuti subjek: ich -e, du -st, er -t.',
    body: `Kata kerja Jerman berubah bentuk sesuai subjek. Ambil **bentuk dasar (Infinitiv)** dan buang **-en**, lalu tambahkan akhiran:

| Subjek | Akhiran | lernen |
|---|---|---|
| ich | -e | lerne |
| du | -st | lernst |
| er/sie/es | -t | lernt |
| wir | -en | lernen |
| ihr | -t | lernt |
| sie/Sie | -en | lernen |

**Kata kerja tak beraturan penting:**
- sein: ich bin, du bist, er ist, wir sind, ihr seid, sie sind
- haben: ich habe, du hast, er hat, wir haben

Kata kerja berakhiran -t/-d menambah **-e-**: du arbeitest, er arbeitet.`,
    examples: [
      ['Ich lerne Deutsch.', 'Saya belajar bahasa Jerman.'],
      ['Du wohnst in Bremen.', 'Kamu tinggal di Bremen.'],
      ['Er arbeitet bei einer Firma.', 'Dia bekerja di sebuah perusahaan.'],
      ['Wir sind müde.', 'Kami lelah.'],
    ],
    exercises: [
      gap('Ich ___ (kommen) aus Indonesien.', 'komme'),
      gap('Du ___ (wohnen) in Berlin.', 'wohnst'),
      gap('Er ___ (arbeiten) viel.', 'arbeitet'),
      gap('Wir ___ (sein) Freunde.', 'sind'),
      mc('Sie ___ ein Auto. (haben)', 'hat', 'habt', 'haben'),
      tr('Saya belajar bahasa Jerman.', 'Ich lerne Deutsch.'),
    ],
  }),
  g({
    id: 'a1-wortstellung',
    level: 'A1',
    title: 'Urutan kata dalam kalimat',
    summary: 'Kata kerja selalu di posisi kedua dalam kalimat pernyataan.',
    body: `**Aturan emas:** Dalam kalimat pernyataan, kata kerja yang sudah dikonjugasi berada di **posisi 2**.

- Ich **lerne** heute Deutsch.
- Heute **lerne** ich Deutsch. (waktu di depan → subjek pindah ke belakang kata kerja)

**Kalimat tanya:**
- Dengan kata tanya: kata tanya + kata kerja + subjek → *Wo **wohnst** du?*
- Ya/tidak: kata kerja di depan → ***Wohnst** du in Bremen?*

**Negasi:**
- **nicht** menegasi kata kerja/kalimat: Ich komme **nicht**.
- **kein** menegasi kata benda: Ich habe **kein** Auto.`,
    examples: [
      ['Heute lerne ich Deutsch.', 'Hari ini saya belajar bahasa Jerman.'],
      ['Wo wohnst du?', 'Kamu tinggal di mana?'],
      ['Kommst du aus Jakarta?', 'Apakah kamu berasal dari Jakarta?'],
      ['Ich habe kein Auto.', 'Saya tidak punya mobil.'],
    ],
    exercises: [
      ord('Heute lerne ich Deutsch.', 'Hari ini saya belajar bahasa Jerman.'),
      ord('Wo wohnst du?', 'Kamu tinggal di mana?'),
      ord('Ich habe kein Auto.', 'Saya tidak punya mobil.'),
      mc('Welcher Satz ist richtig?', 'Morgen komme ich.', 'Morgen ich komme.', 'Ich morgen komme.'),
      tr('Apakah kamu bekerja hari ini?', 'Arbeitest du heute?'),
    ],
  }),
  g({
    id: 'a1-akkusativ',
    level: 'A1',
    title: 'Akkusativ (objek langsung)',
    summary: 'Hanya "der" yang berubah: der → den, ein → einen.',
    body: `**Objek langsung** (apa/siapa yang dikenai tindakan) memakai **Akkusativ**. Satu-satunya perubahan ada pada **maskulin**:

| | Nominativ | Akkusativ |
|---|---|---|
| maskulin | der / ein | **den / einen** |
| feminin | die / eine | die / eine |
| netral | das / ein | das / ein |
| jamak | die | die |

Kata kerja yang sering memakai Akkusativ: haben, kaufen, brauchen, sehen, essen, trinken, suchen.

Pronomen: ich → **mich**, du → **dich**, er → **ihn**, sie → sie, es → es, wir → **uns**.`,
    examples: [
      ['Ich kaufe den Tisch.', 'Saya membeli meja itu.'],
      ['Ich brauche einen Stuhl.', 'Saya butuh sebuah kursi.'],
      ['Ich sehe die Katze.', 'Saya melihat kucing itu.'],
      ['Ich liebe dich.', 'Aku mencintaimu.'],
    ],
    exercises: [
      gap('Ich kaufe ___ Tisch. (der)', 'den'),
      gap('Er hat ___ Bruder. (ein)', 'einen'),
      mc('Ich sehe ___ Frau.', 'die', 'den', 'dem'),
      gap('Ich liebe ___. (kamu)', 'dich'),
      tr('Saya butuh sebuah kursi.', 'Ich brauche einen Stuhl.'),
    ],
  }),
  g({
    id: 'a1-modal',
    level: 'A1',
    title: 'Kata kerja modal: können, müssen, wollen',
    summary: 'Kata kerja modal di posisi 2, kata kerja utama (Infinitiv) di akhir.',
    body: `Kata kerja modal menyatakan kemampuan, keharusan, keinginan.

| | können | müssen | wollen | dürfen |
|---|---|---|---|---|
| ich | kann | muss | will | darf |
| du | kannst | musst | willst | darfst |
| er/sie/es | kann | muss | will | darf |
| wir/sie | können | müssen | wollen | dürfen |

**Struktur:** kata modal di posisi 2, **kata kerja utama dalam bentuk dasar di akhir kalimat**.

- Ich **kann** gut **schwimmen**.
- Du **musst** heute **arbeiten**.

Bentuk sopan: **ich möchte** (saya ingin), mis. *Ich möchte einen Kaffee.*`,
    examples: [
      ['Ich kann gut schwimmen.', 'Saya bisa berenang dengan baik.'],
      ['Du musst heute arbeiten.', 'Kamu harus bekerja hari ini.'],
      ['Wir wollen nach Hause gehen.', 'Kami mau pulang.'],
      ['Darf ich hier sitzen?', 'Bolehkah saya duduk di sini?'],
    ],
    exercises: [
      gap('Ich ___ gut kochen. (können)', 'kann'),
      gap('Du ___ heute lernen. (müssen)', 'musst'),
      ord('Ich kann gut schwimmen.', 'Saya bisa berenang dengan baik.'),
      ord('Wir wollen nach Hause gehen.', 'Kami mau pulang.'),
      tr('Saya harus bekerja.', 'Ich muss arbeiten.'),
    ],
  }),
  g({
    id: 'a1-trennbar',
    level: 'A1',
    title: 'Kata kerja terpisah (trennbare Verben)',
    summary: 'Awalan terpisah dan pindah ke akhir kalimat: Ich stehe um sechs auf.',
    body: `Banyak kata kerja punya **awalan yang terpisah** (an-, auf-, ein-, mit-, aus-, zu-, fern-).

*aufstehen* (bangun): **Ich stehe um sechs Uhr auf.**

- Kata kerja utama di posisi 2.
- **Awalan pindah ke akhir kalimat.**

Dengan kata modal, kata kerja tetap utuh di akhir: *Ich muss um sechs **aufstehen**.*

Contoh: einkaufen, anrufen, mitkommen, anfangen, fernsehen.`,
    examples: [
      ['Ich stehe um sechs Uhr auf.', 'Saya bangun pukul enam.'],
      ['Wir kaufen im Supermarkt ein.', 'Kami berbelanja di supermarket.'],
      ['Kommst du mit?', 'Kamu ikut?'],
      ['Ich muss früh aufstehen.', 'Saya harus bangun pagi.'],
    ],
    exercises: [
      ord('Ich stehe um sechs Uhr auf.', 'Saya bangun pukul enam.'),
      ord('Ich rufe dich später an.', 'Nanti saya telepon kamu.'),
      gap('Wir kaufen heute ___. (einkaufen)', 'ein'),
      mc('Der Kurs ___ um neun ___.', 'fängt ... an', 'anfängt ... –', 'fängt an ... an'),
    ],
  }),
  g({
    id: 'a2-perfekt',
    level: 'A2',
    title: 'Perfekt (bentuk lampau lisan)',
    summary: 'haben/sein + Partizip II di akhir: Ich habe gegessen.',
    body: `Untuk berbicara tentang masa lalu, bahasa Jerman lisan memakai **Perfekt**:

**haben/sein (posisi 2) + Partizip II (di akhir)**

**Partizip II:**
- beraturan: **ge-** + akar + **-t** → *gemacht, gelernt, gekauft*
- tak beraturan: **ge-** + ... + **-en** → *gegessen, getrunken, gesehen*
- awalan terpisah: ge- di tengah → *aufgestanden, eingekauft*
- awalan be-/ver-/ent- tanpa ge- → *besucht, verstanden*

**haben atau sein?**
- **sein** untuk gerakan/perubahan keadaan: *gehen, kommen, fahren, bleiben, aufstehen* → *ich **bin** gegangen*
- **haben** untuk sisanya: *ich **habe** gegessen*

Hafalkan bentuk ini bersama kata kerjanya (kolom catatan di Kosakata).`,
    examples: [
      ['Ich habe Deutsch gelernt.', 'Saya sudah belajar bahasa Jerman.'],
      ['Er hat Pizza gegessen.', 'Dia sudah makan pizza.'],
      ['Wir sind nach Berlin gefahren.', 'Kami pergi ke Berlin.'],
      ['Ich bin um sechs aufgestanden.', 'Saya bangun pukul enam.'],
    ],
    exercises: [
      gap('Ich ___ Reis gekocht.', 'habe'),
      gap('Wir ___ nach Hause gegangen.', 'sind'),
      gap('Er hat Wasser ___. (trinken)', 'getrunken'),
      mc('Sie ___ gestern nach Jakarta geflogen.', 'ist', 'hat', 'haben'),
      ord('Ich habe gestern Deutsch gelernt.', 'Kemarin saya belajar bahasa Jerman.'),
      tr('Saya sudah makan.', 'Ich habe gegessen.'),
    ],
  }),
  g({
    id: 'a2-dativ',
    level: 'A2',
    title: 'Dativ (objek tak langsung)',
    summary: 'Dativ: dem, der, dem, den + -n. Setelah mit, bei, zu, von, aus, nach, seit.',
    body: `**Dativ** dipakai untuk penerima ("kepada siapa") dan setelah preposisi tertentu.

| | Nominativ | Dativ |
|---|---|---|
| maskulin | der / ein | **dem / einem** |
| feminin | die / eine | **der / einer** |
| netral | das / ein | **dem / einem** |
| jamak | die | **den** + -n |

**Preposisi selalu + Dativ:** mit, bei, zu, von, aus, nach, seit.

**Kata kerja + Dativ:** helfen, gehören, gefallen, schmecken.

Pronomen: mir, dir, ihm, ihr, ihm, uns, euch, ihnen.`,
    examples: [
      ['Ich fahre mit dem Bus.', 'Saya naik bus.'],
      ['Ich gebe der Frau das Buch.', 'Saya memberikan buku itu kepada wanita itu.'],
      ['Das Buch gehört mir.', 'Buku itu milikku.'],
      ['Kannst du mir helfen?', 'Bisakah kamu membantuku?'],
    ],
    exercises: [
      gap('Ich fahre mit ___ Bus. (der)', 'dem'),
      gap('Er wohnt bei ___ Eltern. (die)', 'den'),
      gap('Das gefällt ___. (saya)', 'mir'),
      mc('Ich gehe zu ___ Arzt.', 'dem', 'den', 'der'),
      tr('Bisakah kamu membantuku?', 'Kannst du mir helfen?'),
    ],
  }),
  g({
    id: 'a2-wechsel',
    level: 'A2',
    title: 'Preposisi dua arah (Wechselpräpositionen)',
    summary: 'Wo? → Dativ (posisi). Wohin? → Akkusativ (arah).',
    body: `Preposisi **an, auf, in, über, unter, vor, hinter, neben, zwischen** bisa memakai Akkusativ atau Dativ:

- **Wo?** (di mana, diam) → **Dativ**: *Das Buch liegt **auf dem** Tisch.*
- **Wohin?** (ke mana, bergerak) → **Akkusativ**: *Ich lege das Buch **auf den** Tisch.*

Pasangan kata kerja:
- **liegen** (terletak) ↔ **legen** (meletakkan)
- **stehen** (berdiri) ↔ **stellen** (menaruh)
- **sitzen** (duduk) ↔ **setzen** (mendudukkan)

Singkatan: in dem → **im**, in das → **ins**, an dem → **am**, zu dem → **zum**, zu der → **zur**.`,
    examples: [
      ['Ich bin im Park.', 'Saya ada di taman.'],
      ['Ich gehe in den Park.', 'Saya pergi ke taman.'],
      ['Die Flasche steht auf dem Tisch.', 'Botolnya ada di atas meja.'],
      ['Ich stelle die Flasche auf den Tisch.', 'Saya menaruh botol di atas meja.'],
    ],
    exercises: [
      gap('Ich bin in ___ Küche. (die, Dativ)', 'der'),
      gap('Ich gehe in ___ Küche. (die, Akkusativ)', 'die'),
      mc('Das Buch liegt auf ___ Tisch.', 'dem', 'den', 'der'),
      mc('Ich lege das Buch auf ___ Tisch.', 'den', 'dem', 'der'),
    ],
  }),
  g({
    id: 'a2-nebensatz',
    level: 'A2',
    title: 'Anak kalimat: weil, dass, wenn',
    summary: 'Setelah weil/dass/wenn, kata kerja dikonjugasi pindah ke akhir.',
    body: `Konjungsi seperti **weil** (karena), **dass** (bahwa), **wenn** (jika), **ob** (apakah) membuka **anak kalimat**. Di sana **kata kerja yang dikonjugasi pindah ke akhir**.

- Ich bleibe zu Hause, **weil** ich krank **bin**.
- Ich glaube, **dass** er heute **kommt**.
- **Wenn** es regnet, **bleibe** ich zu Hause. (anak kalimat di depan → kata kerja induk langsung setelah koma)

Konjungsi **und, aber, oder, denn, sondern** tidak mengubah urutan kata.`,
    examples: [
      ['Ich bleibe zu Hause, weil ich krank bin.', 'Saya di rumah karena sakit.'],
      ['Ich glaube, dass er kommt.', 'Saya kira dia datang.'],
      ['Wenn es regnet, bleibe ich zu Hause.', 'Jika hujan, saya tinggal di rumah.'],
    ],
    exercises: [
      ord('Ich bleibe zu Hause, weil ich krank bin.', 'Saya di rumah karena sakit.'),
      ord('Ich weiß, dass er morgen kommt.', 'Saya tahu bahwa dia datang besok.'),
      mc('Ich lerne Deutsch, weil ich in Deutschland ___.', 'wohne', 'wohnen ich', 'ich wohne'),
      tr('Jika hujan, saya tinggal di rumah.', 'Wenn es regnet, bleibe ich zu Hause.'),
    ],
  }),
];
