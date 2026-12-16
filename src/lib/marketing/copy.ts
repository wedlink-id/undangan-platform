/**
 * Naskah beranda marketing (docs/14 §2). Semua teks di berkas ini ditulis
 * sendiri untuk produk ini — tidak ada salinan dari situs lain.
 *
 * Struktur: satu objek per section beranda, urut sesuai docs/14 §2.
 */

export const HERO = {
  eyebrow: 'Undangan pernikahan digital',
  title: 'Undangan pernikahan digital, cantik dan',
  titleAccent: 'personal',
  titleTail: 'untuk setiap tamu',
  lead: 'Pilih tema beranimasi, isi cerita Anda, lalu bagikan satu tautan pribadi ke setiap tamu. Nama mereka sudah tertulis di halaman pertama.',
  primaryCta: 'Buat undangan',
  secondaryCta: 'Jelajahi desain',
  note: 'Coba seluruh tema gratis 3 hari. Bayar hanya saat undangan siap dibagikan.',
  /** Teks contoh di kartu cover pratinjau HP (bukan data klien). */
  preview: {
    kicker: 'Kami akan menikah',
    date: 'Sabtu, 12 Juni 2027',
  },
  pillars: [
    {
      number: '01',
      title: 'Undangan',
      text: 'Tema penuh animasi, dari gerbang adat sampai taman mawar, dengan musik dan foto Anda.',
    },
    {
      number: '02',
      title: 'Buku Tamu',
      text: 'Check-in tamu di hari acara, sapa nama mereka, catat hadiah, dan lihat laporan setelahnya.',
    },
    {
      number: '03',
      title: 'Add-on',
      text: 'Reveal Date, domain sendiri, versi bahasa Inggris, sampai denah meja dan menu tamu.',
    },
  ],
} as const;

export const MARQUEE = {
  title: 'Galeri tema',
  note: 'Semua gambar di bawah adalah tema milik platform ini, bukan contoh dari situs lain.',
} as const;

export const SHOWCASE = {
  title: 'Yang sedang dilihat tamu',
  lead: 'Setiap tautan membuka undangan penuh, lengkap dengan nama tamu di cover. Buka salah satu di tab baru untuk merasakannya sendiri.',
  badge: 'Contoh undangan',
  open: 'Buka pratinjau',
  hint: 'Geser untuk melihat tema lain',
} as const;

export const FEATURED = {
  // Tanpa data pemakaian, judul tidak boleh mengklaim "paling sering dipilih".
  title: 'Desain unggulan',
  lead: 'Empat tema pilihan redaksi. Semua bisa diganti kapan saja tanpa menyusun ulang isi undangan.',
  tabs: [
    { id: 'semua', label: 'Semua' },
    { id: 'adat', label: 'Adat' },
    { id: 'minimalis', label: 'Minimalis' },
    { id: 'vintage', label: 'Vintage' },
    { id: 'animasi-3d', label: 'Animasi' },
  ],
  tryNow: 'Coba langsung',
  seeAll: 'Lihat semua desain',
  nameStrip: '12 keluarga tema · 37 template',
} as const;

export const DISTRIBUTE = {
  eyebrow: 'Sebar ke tamu',
  title: 'Satu undangan, banyak cara mengantar',
  lead: 'Tidak perlu menyalin tautan satu per satu. Pilih tamu, kirim, lalu pantau siapa yang sudah membuka.',
  features: [
    {
      title: 'Bagikan lewat apa saja',
      text: 'Tautan, kode QR, atau gambar undangan siap kirim untuk status dan story.',
      badge: 'Semua paket',
    },
    {
      title: 'Tautan bernama per tamu',
      text: 'Nama tamu muncul di cover beserta sapaan yang Anda pilih. Tidak ada lagi salah sebut.',
      badge: 'Premium ke atas',
    },
    {
      title: 'Kirim massal WhatsApp',
      text: 'Pilih grup tamu, kirim sekaligus, dan atur jadwal pengingat menjelang acara.',
      badge: 'Premium ke atas',
    },
    {
      title: 'Impor daftar dari Excel',
      text: 'Unggah satu berkas, lengkap dengan nomor telepon dan panggilan sapaan.',
      badge: 'Premium ke atas',
    },
    {
      title: 'Tamu private & versi khusus',
      text: 'Sembunyikan undangan dari mesin pencari, atau buat versi berbeda untuk keluarga dan rekan kerja.',
      badge: 'Premium / Luxury',
    },
  ],
  chatTitle: 'Undangan Anda',
  chatLines: [
    { from: 'us', text: 'Selamat pagi Bapak Budi, ini undangan pernikahan Laras & Bima.' },
    { from: 'us', text: 'undangandigital.id/laras-bima/budi-santoso' },
    { from: 'them', text: 'Sudah dibuka, terima kasih banyak ya. Kami hadir.' },
  ],
} as const;

export const DASHBOARD = {
  eyebrow: 'Dasbor',
  title: 'Semua yang perlu diubah, ada di satu tempat',
  lead: 'Tidak ada menu tersembunyi. Sembilan hal ini yang paling sering dipakai klien kami.',
  points: [
    {
      title: 'Ringkasan status',
      text: 'Tahu persis apa yang sudah siap dan apa yang masih kurang.',
    },
    {
      title: 'Kabar tamu',
      text: 'Lihat siapa yang sudah membuka undangan dan kapan terakhir dibuka.',
    },
    { title: 'RSVP & kehadiran', text: 'Rekap kehadiran per acara, lengkap dengan jumlah kursi.' },
    {
      title: 'Amplop digital',
      text: 'Catat hadiah masuk tanpa perlu membuka mutasi rekening satu per satu.',
    },
    { title: 'Meja & menu', text: 'Atur nomor meja tamu dan pilihan menu untuk katering.' },
    { title: 'Versi undangan', text: 'Kelompokkan tamu ke versi yang berbeda dengan satu klik.' },
    {
      title: 'Musik & suasana',
      text: 'Pilih lagu dari daftar atau unggah sendiri, atur kapan mulai diputar.',
    },
    { title: 'Bahasa', text: 'Satu undangan dua bahasa untuk tamu luar negeri.' },
    {
      title: 'Siaran langsung',
      text: 'Tempel tautan siaran agar keluarga di luar kota tetap bisa ikut.',
    },
  ],
  perks: [
    {
      title: 'Simpan otomatis',
      text: 'Setiap ketikan tersimpan; ada riwayat untuk kembali ke versi sebelumnya.',
    },
    { title: 'Font tulis nama', text: 'Pratinjau nama tamu langsung di font tema yang dipilih.' },
    { title: 'Zona waktu', text: 'Jadwal acara mengikuti zona waktu yang Anda tetapkan.' },
    { title: 'Nyaman di HP', text: 'Dasbor dirapikan untuk layar 360 px, bukan hanya desktop.' },
    { title: 'Petunjuk arah', text: 'Tautan peta yang dibuka tepat di aplikasi peta tamu.' },
    {
      title: 'Riwayat & cadangan',
      text: 'Duplikat undangan untuk acara berikutnya tanpa mulai dari nol.',
    },
  ],
} as const;

export const GUESTBOOK = {
  eyebrow: 'Buku Tamu Digital',
  title: 'Meja penerima tamu, tanpa buku tulis dan pulpen',
  lead: 'Aplikasi khusus usher di HP: pindai QR tamu, sapa namanya, catat hadiah, dan biarkan tamu meninggalkan pesan.',
  steps: [
    {
      number: '1',
      title: 'Tamu datang',
      text: 'Usher memindai QR dari undangan atau mencari nama tamu.',
    },
    {
      number: '2',
      title: 'Layar menyapa',
      text: 'Nama tamu tampil besar di layar sambutan, bisa ditambah foto.',
    },
    {
      number: '3',
      title: 'Check-in tercatat',
      text: 'Kehadiran dan jam datang langsung masuk laporan.',
    },
    {
      number: '4',
      title: 'Hadiah & pesan',
      text: 'Catat amplop yang diterima dan pesan singkat untuk pasangan.',
    },
    {
      number: '5',
      title: 'Laporan siap',
      text: 'Unduh rekap kehadiran, hadiah, dan pesan dalam satu berkas.',
    },
  ],
  status: 'Segera hadir',
  statusNote: 'Buku tamu digital sedang disiapkan dan akan tersedia sebagai add-on.',
} as const;

export const PRICING_SECTION = {
  eyebrow: 'Harga',
  title: 'Bayar sekali, aktif selamanya',
  lead: 'Harga per undangan, bukan langganan bulanan. Semua paket sudah termasuk hosting dan pembaruan desain.',
  footnote:
    'Belum termasuk biaya admin pembayaran. Harga dapat berubah sebelum undangan diaktifkan.',
  seeAllFeatures: 'Lihat semua',
  allFeaturesTitle: 'Fitur lengkap paket',
  compare: 'Bandingkan semua paket',
  detailCta: 'Lihat halaman harga',
  terms: [
    'Masa aktif undangan mengikuti paket dan tidak berakhir selama tautan dipakai.',
    'Harga belum termasuk biaya administrasi penyedia pembayaran.',
    'Naik paket dikenakan selisih harga; tautan undangan tidak berubah.',
    'Paket buku tamu digital dan perangkat tambahan dihitung terpisah.',
  ],
} as const;

export const BEYOND = {
  title: 'Lebih dari sekadar undangan',
  lead: 'Tiga layanan pendamping yang dipakai menjelang dan sesudah hari acara.',
  cards: [
    {
      id: 'reveal-date',
      title: 'Reveal Date',
      text: 'Video pengumuman tanggal pernikahan dari template, cukup isi nama dan tanggal.',
      status: 'Segera hadir',
      href: '/pricelist#tambahan',
    },
    {
      id: 'vendor',
      title: 'Program vendor',
      text: 'Pakai platform ini untuk mengelola undangan klien dengan nama usaha Anda sendiri.',
      status: 'Segera hadir',
      href: '/pricelist#tambahan',
    },
    {
      id: 'acara-lain',
      title: 'Acara lain',
      text: 'Khitan, aqiqah, ulang tahun, dan reuni memakai alur yang sama.',
      status: 'Segera hadir',
      href: '/design?tab=acara-lain',
    },
  ],
} as const;

export const FAQ = [
  {
    question: 'Berapa lama undangan aktif?',
    answer:
      'Undangan aktif selama paket berlaku dan tidak berakhir sendiri. Selama masa coba 3 hari semua tema terbuka; setelah itu undangan mengikuti paket yang Anda pilih.',
  },
  {
    question: 'Bisa diedit setelah undangan dibagikan?',
    answer:
      'Bisa. Teks, foto, musik, dan susunan bagian dapat diubah kapan saja. Tautan yang sudah dibagikan tetap sama, jadi tamu tidak perlu dikirim ulang.',
  },
  {
    question: 'Apakah harus punya desain sendiri?',
    answer:
      'Tidak perlu. Semua tema sudah siap pakai dan bisa disesuaikan warna, font, serta tata letaknya. Bila ingin desain khusus, kami menerima permintaan lewat WhatsApp.',
  },
  {
    question: 'Apa itu buku tamu digital?',
    answer:
      'Aplikasi di HP untuk usher saat hari acara: memindai QR tamu, menampilkan layar sapa, mencatat kehadiran dan hadiah, lalu membuat laporan. Tersedia sebagai add-on.',
  },
  {
    question: 'Bagaimana cara membayar?',
    answer:
      'Setelah membuat undangan, pilih paket di halaman harga lalu ikuti instruksi pembayaran. Undangan baru aktif setelah pembayaran terverifikasi.',
  },
  {
    question: 'Bisakah naik paket di tengah jalan?',
    answer:
      'Bisa. Anda hanya membayar selisih harga paket. Tautan, isi undangan, dan nama tamu tetap utuh.',
  },
] as const;

export const CLOSING = {
  title: 'Mulai dari satu tautan,',
  titleAccent: 'lalu biarkan tamu Anda bercerita',
  lead: 'Buat undangan pertama sekarang. Pilih tema, isi nama, dan bagikan — semuanya bisa diselesaikan dari HP.',
  cta: 'Buat undangan gratis',
  secondary: 'Tanya lewat WhatsApp',
} as const;

/** Kalkulator biaya (docs/22 §2). Angka tidak ditulis di sini — dibaca dari data. */
export const COST = {
  eyebrow: 'Hitung dulu',
  title: 'Tahu totalnya sebelum',
  titleAccent: 'memilih paket',
  lead: 'Pilih paket dan add-on yang Anda perlukan. Rinciannya langsung terlihat, termasuk biaya admin — tanpa kejutan di akhir.',
} as const;

/** Proses 4 langkah (docs/22 §2). */
export const PROCESS = {
  eyebrow: 'Alurnya',
  title: 'Empat langkah,',
  titleAccent: 'selesai dari HP',
  lead: 'Tidak perlu aplikasi tambahan dan tidak perlu menunggu admin — semua bisa Anda kerjakan sendiri.',
  steps: [
    {
      id: 'pilih',
      title: 'Pilih desain',
      text: 'Buka katalog, coba demo langsung, lalu tentukan tema dan varian warnanya.',
    },
    {
      id: 'isi',
      title: 'Isi data',
      text: 'Nama mempelai, jadwal acara, foto, kutipan, dan lokasi — semua lewat form yang sama.',
    },
    {
      id: 'bagikan',
      title: 'Bagikan',
      text: 'Kirim tautan umum atau tautan personal per tamu lewat WhatsApp, lengkap dengan nama tamu.',
    },
    {
      id: 'pantau',
      title: 'Pantau',
      text: 'Lihat siapa yang membuka, RSVP yang masuk, dan ucapan tamu di dasbor.',
    },
  ],
} as const;

/** Janji/garansi (docs/22 §2) — hanya hal yang memang sudah berlaku di produk. */
export const GUARANTEE = {
  title: 'Yang Anda dapat setelah bayar',
  items: [
    {
      id: 'selamanya',
      title: 'Aktif selamanya',
      text: 'Sekali bayar per undangan, tanpa langganan bulanan dan tanpa tautan yang mati sendiri.',
    },
    {
      id: 'bisa-diedit',
      title: 'Bisa diedit kapan saja',
      text: 'Ganti teks, foto, urutan bagian, bahkan tema — data undangan tidak hilang.',
    },
    {
      id: 'hapus-data',
      title: 'Data bisa dihapus',
      text: 'Minta penghapusan undangan beserta data tamunya; tautan lama tidak lagi menampilkan apa pun.',
    },
    {
      id: 'bantuan',
      title: 'Bantuan manusia',
      text: 'Ada pertanyaan di tengah persiapan? Hubungi kami lewat WhatsApp yang sama dengan tombol di halaman ini.',
    },
  ],
} as const;

/** Cuplikan program vendor di beranda (docs/22 §2, docs/17). */
export const VENDOR_TEASER = {
  eyebrow: 'Untuk vendor',
  title: 'Jual undangan dengan',
  titleAccent: 'nama usaha Anda',
  lead: 'Harga jual Anda tentukan sendiri. Semakin banyak undangan aktif, semakin besar diskon modalnya.',
  cta: 'Lihat program vendor',
  note: 'Angka di simulator ini contoh perhitungan dari harga paket dan level yang berlaku sekarang, bukan janji pendapatan.',
} as const;
