import type { CatalogTheme } from '@/lib/catalog/types';

/**
 * Landing per kategori tema (docs/14 §7: kata kunci seperti "undangan digital
 * adat jawa"). Tiap halaman punya naskah sendiri dan hanya menampilkan tema
 * yang benar-benar cocok — tidak ada tema yang dipaksakan masuk kategori.
 */
export interface ThemeCategoryPage {
  slug: string;
  /** Kata kunci pencocokan terhadap kategori/tag/famili tema. */
  match: string[];
  eyebrow: string;
  title: string;
  titleAccent: string;
  lead: string;
  points: string[];
  faq: Array<{ question: string; answer: string }>;
}

export const THEME_CATEGORY_PAGES: ThemeCategoryPage[] = [
  {
    slug: 'adat',
    match: ['adat', 'jawa', 'bali', 'batik', 'gebyok', 'candi', 'ornamen'],
    eyebrow: 'Kategori adat & tradisional',
    title: 'Undangan digital untuk acara',
    titleAccent: 'beradat',
    lead: 'Gebyar dan bentuk hormat pada tradisi tetap terjaga: gebyok ukir, candi bentar, batik parang, dan warna soga. Semua animasi tetap halus di HP tamu.',
    points: [
      'Ornamen adat digambar prosedural, bukan menyalin karya orang lain.',
      'Warna dan motif bisa diganti tanpa menyusun ulang isi undangan.',
      'Nama tamu tampil di cover dengan sapaan yang Anda pilih.',
    ],
    faq: [
      {
        question: 'Apakah motimya bisa disesuaikan daerah saya?',
        answer:
          'Warna dan tata letak bisa diubah. Untuk motif khusus, kami bisa menerima permintaan desain custom lewat WhatsApp.',
      },
      {
        question: 'Bisa dipakai untuk akad dan resepsi terpisah?',
        answer: 'Bisa. Setiap acara punya tanggal, jam, dan lokasi sendiri dalam satu undangan.',
      },
    ],
  },
  {
    slug: 'minimalis',
    match: ['minimalis', 'minimal', 'modern', 'monokrom', 'editorial', 'mono'],
    eyebrow: 'Kategori minimalis',
    title: 'Undangan digital bergaya',
    titleAccent: 'minimalis',
    lead: 'Tipografi besar, ruang lega, garis tipis. Cocok untuk pasangan yang ingin undangan bersih tanpa banyak ornamen.',
    points: [
      'Fokus pada nama dan tanggal, bukan hiasan.',
      'Cepat dibuka di jaringan lambat karena ornamen ringan.',
      'Tetap punya animasi pembuka agar tidak terasa datar.',
    ],
    faq: [
      {
        question: 'Apakah terlalu polos untuk acara besar?',
        answer:
          'Tidak. Tema minimalis memakai jenis huruf dan susunan yang tetap terbaca jelas di layar kecil maupun besar.',
      },
      {
        question: 'Bisa menambahkan foto?',
        answer: 'Bisa, di bagian hero dan galeri. Semua tema mendukung foto.',
      },
    ],
  },
  {
    slug: 'floral',
    match: ['floral', 'mawar', 'bunga', 'taman', 'rose'],
    eyebrow: 'Kategori floral',
    title: 'Undangan digital bertema',
    titleAccent: 'bunga',
    lead: 'Kelopak yang mekar saat digulir, lengkung taman, dan palet blush sampai lavender. Lembut, tetapi tidak berlebihan.',
    points: [
      'Ornamen bunga bergerak perlahan, tidak mengganggu bacaan.',
      'Palet warna bisa diganti, misalnya dari blush ke lavender.',
      'Animasi berhenti saat pengunjung memilih gerak minimal.',
    ],
    faq: [
      {
        question: 'Bisa pakai warna favorit saya?',
        answer: 'Bisa. Tiap tema floral punya beberapa varian warna, dan bisa disesuaikan lagi.',
      },
      {
        question: 'Bunga mana yang cocok untuk adat tertentu?',
        answer:
          'Kami tidak mengklaim makna adat pada motif bunga. Untuk simbol yang bermakna, sebaiknya konsultasi dulu.',
      },
    ],
  },
  {
    slug: 'islami',
    match: ['islami', 'arabesque', 'geometris', 'geometric', 'mihrab'],
    eyebrow: 'Kategori islami',
    title: 'Undangan digital bernuansa',
    titleAccent: 'islami',
    lead: 'Lengkung mihrab, pola bintang delapan segi, dan kutipan ayat dengan arah tulisan yang benar. Tanpa ilustrasi makhluk.',
    points: [
      'Teks Arab ditampilkan RTL dengan ukuran yang nyaman dibaca.',
      'Ornamen geometris berputar sangat lambat, hanya memakai transform.',
      'Bisa memilih varian emerald, navy, krem, atau hitam.',
    ],
    faq: [
      {
        question: 'Apakah kutipan ayat bisa saya ganti?',
        answer:
          'Bisa, di editor konten. Pastikan teks dan terjemahannya sesuai rujukan yang Anda percaya.',
      },
      {
        question: 'Ada musiknya?',
        answer:
          'Musik opsional dan bisa dimatikan. Untuk undangan bernuansa islami, banyak pasangan memilih tanpa musik.',
      },
    ],
  },
  {
    slug: 'vintage',
    match: ['vintage', 'retro', 'surat', 'letter', 'klasik', 'sepia'],
    eyebrow: 'Kategori vintage',
    title: 'Undangan digital dengan nuansa',
    titleAccent: 'vintage',
    lead: 'Kertas tua, cap pos, segel lilin, dan bingkai album. Terasa seperti membuka surat, tetapi tetap ringan di HP.',
    points: [
      'Tekstur digambar ulang secara prosedural agar ukurannya kecil.',
      'Amplop pembuka bisa dilewati tamu yang tidak sabar.',
      'Warna soga, burgundy, navy-ivory, atau forest.',
    ],
    faq: [
      {
        question: 'Teksur kertasnya gambar asli?',
        answer:
          'Kami menggambar tekstur sendiri supaya tidak memakai aset milik orang lain dan ukurannya tetap kecil.',
      },
      {
        question: 'Bisa dipakai untuk acara lamaran?',
        answer: 'Bisa. Slot acara bisa diisi lamaran, akad, resepsi, atau acara lain.',
      },
    ],
  },
  {
    slug: 'elegan',
    match: ['luxury', 'elegan', 'emas', 'gold', 'gelap', 'moody', 'sinematik', 'royal'],
    eyebrow: 'Kategori elegan & luxury',
    title: 'Undangan digital yang terasa',
    titleAccent: 'mewah',
    lead: 'Tirai beludru, kilau emas, dan sorot panggung. Dibuat untuk acara yang ingin terasa sinematik tanpa mengorbankan kecepatan.',
    points: [
      'Efek kilau memakai transform, bukan filter berat, agar tetap 60fps.',
      'Kontras warna diperiksa agar teks tetap terbaca di layar terang.',
      'Varian gold-black, ivory-gold, burgundy, sampai noir.',
    ],
    faq: [
      {
        question: 'Apakah berat dibuka di HP lama?',
        answer:
          'Tema luxury tetap dijaga di bawah batas ukuran bundle, dan animasi dijeda saat tab tidak aktif.',
      },
      {
        question: 'Ada paket khusus untuk tema luxury?',
        answer:
          'Ya. Sebagian tema berada di tier eksklusif/luxury; daftar paket dan fiturnya ada di halaman harga.',
      },
    ],
  },
];

export function findThemeCategory(slug: string): ThemeCategoryPage | undefined {
  return THEME_CATEGORY_PAGES.find((page) => page.slug === slug);
}

/** Tema yang cocok dengan satu kategori (kategori, tag, atau famili). */
export function themesForCategory(themes: CatalogTheme[], page: ThemeCategoryPage): CatalogTheme[] {
  const keys = new Set(page.match);
  return themes.filter((theme) => {
    const values = [...theme.category, ...theme.tags, theme.slug, theme.name.toLowerCase()];
    return values.some((value) => keys.has(value.toLowerCase()));
  });
}
