import type { CanDo, Reading } from '../../types.ts';

export const CANDO: CanDo[] = [
  {
    level: 'A1',
    items: [
      'Memperkenalkan diri dan menyebut asal, umur, dan pekerjaan',
      'Menyapa dan berpamitan dengan sopan',
      'Memesan makanan dan minuman serta menanyakan harga',
      'Menyebut angka, hari, dan jam',
      'Menanyakan arah dan memahami jawaban sederhana',
    ],
  },
  {
    level: 'A2',
    items: [
      'Menceritakan kegiatan kemarin dengan Perfekt',
      'Membuat janji dan menyetujui jadwal',
      'Berbelanja dan menyampaikan keluhan sederhana',
      'Menjelaskan keluhan kesehatan kepada dokter',
      'Menulis email atau pesan singkat',
    ],
  },
  {
    level: 'B1',
    items: [
      'Menyampaikan pendapat dan memberi alasan',
      'Memahami teks tentang topik sehari-hari dan pekerjaan',
      'Menulis surat lamaran sederhana dan mengikuti wawancara kerja',
      'Mengurus keperluan di kantor pemerintah, bank, dan apartemen',
      'Menceritakan pengalaman, rencana, dan harapan',
    ],
  },
];

export const READINGS: Reading[] = [
  {
    id: 'a1-vorstellung',
    level: 'A1',
    title: 'Hallo, ich bin Dewi',
    titleTr: 'Halo, saya Dewi',
    text: [
      'Hallo! Ich heiße Dewi. Ich bin 28 Jahre alt und komme aus Jakarta in Indonesien. Jetzt wohne ich in Bremen.',
      'Ich bin verheiratet. Mein Mann heißt Dominik. Er arbeitet in einer Firma. Ich lerne Deutsch und suche eine Arbeit.',
    ],
    tr: [
      'Halo! Nama saya Dewi. Umur saya 28 tahun dan saya berasal dari Jakarta, Indonesia. Sekarang saya tinggal di Bremen.',
      'Saya sudah menikah. Suami saya bernama Dominik. Dia bekerja di sebuah perusahaan. Saya belajar bahasa Jerman dan mencari pekerjaan.',
    ],
    questions: [
      { q: 'Woher kommt Dewi?', options: ['Aus Jakarta', 'Aus Bremen', 'Aus Berlin'], correct: 0 },
      { q: 'Wo wohnt Dewi jetzt?', options: ['In Bremen', 'In Jakarta', 'In Bali'], correct: 0 },
      { q: 'Was sucht Dewi?', options: ['Eine Arbeit', 'Ein Auto', 'Eine Wohnung'], correct: 0 },
    ],
  },
  {
    id: 'a1-baeckerei',
    level: 'A1',
    title: 'In der Bäckerei',
    titleTr: 'Di toko roti',
    text: [
      'Dewi geht in die Bäckerei. „Guten Morgen! Ich hätte gern vier Brötchen und ein Brot.“',
      'Die Verkäuferin lächelt. „Gern. Das macht vier Euro fünfzig.“ Dewi zahlt und sagt: „Danke, schönen Tag noch!“',
    ],
    tr: [
      'Dewi pergi ke toko roti. "Selamat pagi! Saya mau empat roti kecil dan satu roti."',
      'Penjual tersenyum. "Baik. Totalnya empat euro lima puluh." Dewi membayar dan berkata: "Terima kasih, semoga harimu menyenangkan!"',
    ],
    questions: [
      { q: 'Was kauft Dewi?', options: ['Brötchen und Brot', 'Kuchen', 'Milch'], correct: 0 },
      { q: 'Wie viel kostet es?', options: ['4,50 Euro', '5 Euro', '14 Euro'], correct: 0 },
    ],
  },
  {
    id: 'a2-wochenende',
    level: 'A2',
    title: 'Mein Wochenende',
    titleTr: 'Akhir pekan saya',
    text: [
      'Am Samstag bin ich früh aufgestanden. Zuerst habe ich Wäsche gewaschen und dann bin ich in den Supermarkt gegangen. Ich habe Gemüse, Reis und Obst gekauft.',
      'Am Nachmittag habe ich mit meiner Freundin Kaffee getrunken. Wir haben viel gelacht. Am Sonntag sind wir zusammen in den Park gefahren. Das Wetter war schön.',
    ],
    tr: [
      'Pada hari Sabtu saya bangun pagi. Pertama saya mencuci pakaian, lalu pergi ke supermarket. Saya membeli sayur, nasi, dan buah.',
      'Sore harinya saya minum kopi dengan temanku. Kami banyak tertawa. Pada hari Minggu kami pergi bersama ke taman. Cuacanya bagus.',
    ],
    questions: [
      { q: 'Was hat die Person am Samstag zuerst gemacht?', options: ['Wäsche gewaschen', 'Kaffee getrunken', 'Reis gekocht'], correct: 0 },
      { q: 'Wohin sind sie am Sonntag gefahren?', options: ['In den Park', 'In den Supermarkt', 'Ins Kino'], correct: 0 },
    ],
  },
  {
    id: 'a2-arzt',
    level: 'A2',
    title: 'Beim Arzt',
    titleTr: 'Di dokter',
    text: [
      '„Was fehlt Ihnen?“, fragt der Arzt. „Ich habe seit drei Tagen Kopfschmerzen und Fieber“, sagt Dewi.',
      '„Sie haben eine Erkältung. Sie müssen viel trinken und im Bett bleiben. Hier ist ein Rezept. Gute Besserung!“',
    ],
    tr: [
      '"Apa keluhan Anda?", tanya dokter. "Sudah tiga hari saya sakit kepala dan demam", kata Dewi.',
      '"Anda terkena pilek. Anda harus banyak minum dan beristirahat di tempat tidur. Ini resepnya. Semoga cepat sembuh!"',
    ],
    questions: [
      { q: 'Was hat Dewi?', options: ['Eine Erkältung', 'Bauchschmerzen', 'Ein gebrochenes Bein'], correct: 0 },
      { q: 'Was soll Dewi tun?', options: ['Viel trinken', 'Viel arbeiten', 'Sport machen'], correct: 0 },
    ],
  },
  {
    id: 'b1-bewerbung',
    level: 'B1',
    title: 'Die Bewerbung',
    titleTr: 'Surat lamaran',
    text: [
      'Seit drei Monaten sucht Dewi eine Stelle. Sie hat viele Bewerbungen geschrieben, aber nur wenige Firmen haben geantwortet. Letzte Woche hat sie endlich eine Einladung zum Vorstellungsgespräch bekommen.',
      'Sie war sehr nervös, weil sie nicht wusste, welche Fragen kommen würden. Deshalb hat sie mit ihrem Mann geübt. Im Gespräch hat sie ehrlich erzählt, was sie schon kann und was sie noch lernen möchte.',
      'Am Ende hat der Chef gesagt, dass er sich bald melden wird. Dewi hofft, dass sie die Stelle bekommt.',
    ],
    tr: [
      'Sudah tiga bulan Dewi mencari pekerjaan. Dia sudah menulis banyak lamaran, tetapi hanya sedikit perusahaan yang menjawab. Minggu lalu akhirnya dia mendapat undangan wawancara kerja.',
      'Dia sangat gugup karena tidak tahu pertanyaan apa yang akan muncul. Karena itu dia berlatih dengan suaminya. Dalam wawancara dia bercerita dengan jujur apa yang sudah bisa dan apa yang masih ingin dipelajari.',
      'Di akhir, atasan berkata bahwa dia akan segera menghubungi. Dewi berharap mendapat pekerjaan itu.',
    ],
    questions: [
      { q: 'Warum war Dewi nervös?', options: ['Sie kannte die Fragen nicht', 'Sie war krank', 'Sie war zu spät'], correct: 0 },
      { q: 'Mit wem hat sie geübt?', options: ['Mit ihrem Mann', 'Mit dem Chef', 'Mit einer Kollegin'], correct: 0 },
      { q: 'Was hofft Dewi?', options: ['Dass sie die Stelle bekommt', 'Dass sie umzieht', 'Dass sie Urlaub hat'], correct: 0 },
    ],
  },
  {
    id: 'b1-umwelt',
    level: 'B1',
    title: 'Mülltrennung in Deutschland',
    titleTr: 'Pemilahan sampah di Jerman',
    text: [
      'In Deutschland trennt man den Müll in mehreren Tonnen: Papier, Bioabfall, Verpackungen und Restmüll. Das ist am Anfang für viele Neuankömmlinge kompliziert.',
      'Außerdem gibt es das Pfandsystem: Für Flaschen bezahlt man im Supermarkt ein paar Cent extra und bekommt das Geld zurück, wenn man die Flasche zurückbringt. So wird viel Plastik wiederverwendet.',
    ],
    tr: [
      'Di Jerman sampah dipisahkan ke beberapa tong: kertas, sampah organik, kemasan, dan sampah sisa. Pada awalnya hal ini rumit bagi banyak pendatang baru.',
      'Selain itu ada sistem deposit: untuk botol, di supermarket kita membayar beberapa sen ekstra dan mendapat uangnya kembali jika botol dikembalikan. Dengan cara ini banyak plastik dipakai kembali.',
    ],
    questions: [
      { q: 'Was bekommt man beim Pfandsystem zurück?', options: ['Geld', 'Eine Flasche', 'Eine Tüte'], correct: 0 },
      { q: 'Warum ist Mülltrennung am Anfang schwierig?', options: ['Es gibt mehrere Tonnen', 'Es gibt keine Tonnen', 'Es ist verboten'], correct: 0 },
    ],
  },
];
