import type { GrammarPoint } from '../../types.ts';
import { gap, mc, ord, tr } from '../../helpers.ts';

const g = (p: Omit<GrammarPoint, 'lang'>): GrammarPoint => ({ lang: 'de', ...p });

export const GRAMMAR_B: GrammarPoint[] = [
  g({
    id: 'b1-praeteritum',
    level: 'B1',
    title: 'Präteritum (bentuk lampau tulis)',
    summary: 'War, hatte, konnte: Präteritum untuk sein, haben, kata modal; juga dalam tulisan.',
    body: `**Präteritum** dipakai dalam teks tulis (cerita, berita). Dalam percakapan, hanya beberapa kata kerja yang sering memakainya:

| | sein | haben | können | müssen | wollen |
|---|---|---|---|---|---|
| ich/er | war | hatte | konnte | musste | wollte |
| du | warst | hattest | konntest | musstest | wolltest |
| wir/sie | waren | hatten | konnten | mussten | wollten |

Kata kerja beraturan: akar + **-te**: *machen → machte*, *lernen → lernte*.
Tak beraturan: ubah vokal, mis. *gehen → ging*, *kommen → kam*.`,
    examples: [
      ['Gestern war ich müde.', 'Kemarin saya lelah.'],
      ['Ich hatte keine Zeit.', 'Saya tidak punya waktu.'],
      ['Er konnte nicht kommen.', 'Dia tidak bisa datang.'],
    ],
    exercises: [
      gap('Gestern ___ ich krank. (sein)', 'war'),
      gap('Wir ___ keine Zeit. (haben)', 'hatten'),
      gap('Er ___ nicht kommen. (können)', 'konnte'),
      tr('Kemarin saya harus bekerja.', 'Gestern musste ich arbeiten.'),
    ],
  }),
  g({
    id: 'b1-adjektivendung',
    level: 'B1',
    title: 'Akhiran kata sifat',
    summary: 'Kata sifat sebelum kata benda mendapat akhiran: -e atau -en setelah der/die/das.',
    body: `Kata sifat **sebelum kata benda** diberi akhiran.

**Setelah kata sandang tentu (der/die/das):**
- Nominativ: **-e** (der gut**e** Mann, die gut**e** Frau, das gut**e** Kind)
- Akkusativ: maskulin **-en**, sisanya **-e**
- Dativ dan jamak: **-en**

**Setelah ein/eine (tak tentu):** maskulin Nom. *ein gut**er** Mann*, netral *ein gut**es** Kind*, feminin *eine gut**e** Frau*.

Setelah kata kerja (sein) kata sifat **tidak** berubah: *Der Mann ist gut.*`,
    examples: [
      ['Der neue Kollege ist nett.', 'Rekan kerja yang baru itu ramah.'],
      ['Ich kaufe einen neuen Tisch.', 'Saya membeli meja baru.'],
      ['Sie trägt ein rotes Kleid.', 'Dia memakai gaun merah.'],
    ],
    exercises: [
      gap('Das ist ein gut___ Film. (maskulin tak tentu)', 'er'),
      gap('Ich kaufe den neu___ Tisch.', 'en'),
      gap('Sie hat eine schön___ Wohnung.', 'e'),
      mc('Wir wohnen in einem ___ Haus.', 'kleinen', 'kleine', 'kleiner'),
    ],
  }),
  g({
    id: 'b1-konjunktiv',
    level: 'B1',
    title: 'Höflichkeit: würde, hätte, könnte',
    summary: 'Permintaan sopan dan pengandaian dengan Konjunktiv II.',
    body: `**Konjunktiv II** dipakai untuk permintaan sopan, saran, dan pengandaian.

- **Könnten Sie mir helfen?** (Bisakah Anda membantu saya?)
- **Ich hätte gern** einen Kaffee. (Saya mau kopi.)
- **Ich würde** gern nach Bali **reisen**. (Saya ingin bepergian ke Bali.) → **würde + Infinitiv di akhir**
- **Wenn ich Zeit hätte, würde ich kommen.** (Seandainya saya punya waktu, saya akan datang.)

Bentuk penting: **hätte** (haben), **wäre** (sein), **könnte** (können), **würde** (werden).`,
    examples: [
      ['Könnten Sie mir bitte helfen?', 'Bisakah Anda membantu saya?'],
      ['Ich hätte gern einen Tee.', 'Saya mau teh.'],
      ['Wenn ich Zeit hätte, würde ich kommen.', 'Seandainya saya punya waktu, saya akan datang.'],
    ],
    exercises: [
      gap('___ Sie mir helfen? (können, sopan)', 'Könnten'),
      gap('Ich ___ gern einen Kaffee. (haben)', 'hätte'),
      ord('Wenn ich Zeit hätte, würde ich kommen.', 'Seandainya saya punya waktu, saya akan datang.'),
      tr('Saya ingin bepergian ke Bali.', 'Ich würde gern nach Bali reisen.'),
    ],
  }),
  g({
    id: 'b1-relativ',
    level: 'B1',
    title: 'Anak kalimat relatif',
    summary: 'der/die/das sebagai "yang": Der Mann, der dort steht, ist mein Chef.',
    body: `**Relativsatz** menjelaskan kata benda ("yang ..."). Pronomen relatif mengikuti **jenis dan jumlah** kata benda sebelumnya; kasusnya mengikuti fungsinya dalam anak kalimat. Kata kerja di **akhir**.

- Der Mann, **der** dort steht, ist mein Chef. (Nom., maskulin)
- Das Buch, **das** ich lese, ist spannend. (Akk., netral)
- Die Frau, **die** hier wohnt, ist nett. (Nom., feminin)
- Der Mann, **den** ich kenne, ... (Akk., maskulin)

Kecuali Genitiv dan Dativ jamak, bentuknya sama dengan kata sandang tentu.`,
    examples: [
      ['Der Mann, der dort steht, ist mein Chef.', 'Pria yang berdiri di sana adalah atasanku.'],
      ['Das Buch, das ich lese, ist spannend.', 'Buku yang saya baca itu seru.'],
    ],
    exercises: [
      gap('Die Frau, ___ hier wohnt, ist nett.', 'die'),
      gap('Das Buch, ___ ich lese, ist spannend.', 'das'),
      gap('Der Mann, ___ ich kenne, ist Arzt.', 'den'),
      tr('Pria yang berdiri di sana adalah atasanku.', 'Der Mann, der dort steht, ist mein Chef.'),
    ],
  }),
  g({
    id: 'b1-passiv',
    level: 'B1',
    title: 'Pasif (Passiv)',
    summary: 'werden + Partizip II: Das Haus wird gebaut.',
    body: `**Passiv** menekankan tindakan, bukan pelaku.

**Präsens:** *werden* + Partizip II (di akhir)
- Das Essen **wird** gekocht. (Makanannya dimasak.)

**Präteritum:** *wurde* + Partizip II
- Das Haus **wurde** 1990 gebaut.

Pelaku, jika disebut, dengan **von + Dativ**: *Das Essen wird **von meiner Frau** gekocht.*`,
    examples: [
      ['Das Essen wird gekocht.', 'Makanannya dimasak.'],
      ['Das Haus wurde 1990 gebaut.', 'Rumah itu dibangun tahun 1990.'],
    ],
    exercises: [
      gap('Das Essen ___ gekocht.', 'wird'),
      gap('Das Haus ___ 1990 gebaut.', 'wurde'),
      ord('Das Essen wird von meiner Frau gekocht.', 'Makanannya dimasak oleh istri saya.'),
    ],
  }),
];
