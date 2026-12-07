# 15 — Spesifikasi Dashboard (Detail Per Menu)

Berdasarkan screenshot dashboard referensi. Tampilan harus **lebih rapi dan lebih jelas**, bukan sekadar sama. Gunakan design system docs/03 bagian 9.

## 1. Kerangka global
- **Header atas** (kartu mengambang): tombol kembali, ikon undangan + nama undangan + badge status (TRIAL/AKTIF/DRAF), tombol **Versi** (riwayat/versi + ikon kunci bila terkunci paket), ikon **Riwayat/Catatan**, tombol **Bagikan** (aksen pink).
- **Sidebar ikon kiri**: Dasbor, Tampilan, Tamu, Pengaturan, Ekstra, Bantuan. Bagian bawah: **cincin progres "Persiapan n/3"** dan tombol **Aktifkan** (menuju pembayaran/paket).
- **Panel sub-menu** (kolom kedua) muncul pada Tampilan, Pengaturan, Ekstra.
- **Panel kerja** (kolom ketiga): form/konten, dengan **bilah bawah** berisi nama bagian + tombol **Simpan** + indikator status simpan.
- **Live preview kanan**: bingkai HP + toggle mode tampilan (HP / laptop). Mengikuti form yang sedang dibuka (mis. buka Musik → preview menampilkan cover).
- **Asisten bantuan** pojok kanan bawah: maskot ORISINAL kita (jangan memakai maskot burung hantu referensi), balon sapaan, tombol "Diam dulu".
- **Tur onboarding**: balon bertahap dengan titik langkah dan tombol **Lanjut / Cukup** (mis. "Latar musik: lagu yang diputar saat tamu membuka undangan"). Muncul sekali per fitur, bisa diulang dari Bantuan.
- **URL state**: `/configuration/{id}?menu=theme&form=preset` agar bisa di-bookmark & dibagikan ke tim support.
- Mobile: sidebar → bottom tab bar; preview → tombol "Lihat pratinjau" layar penuh.

## 2. Menu Dasbor
Kartu sambutan gradien (nama pasangan, monogram, badge paket), tautan undangan + salin + buka + **Bagikan undangan** + **Ganti desain**. Banner status ("Undangan belum aktif · masa percobaan tersisa 2 hari 23 jam · Sekali bayar, aktif selamanya" + tombol Aktifkan). Kartu **Persiapan undangan** (progres 1/3, "lanjutkan yuk"). 4 kartu statistik: **Konfirmasi hadir, Doa & ucapan, Buku tamu, Hadiah**. Kartu **Versi undangan** (badge Luxury). **Kabar terbaru dari tamu** (feed RSVP/ucapan realtime). Grafik kunjungan 7/30 hari. Pintasan "Edit cepat".

## 3. Menu Tampilan (sub-menu: Desain · Edit Tampilan Undangan · Kustom lanjutan)
**Desain** (`form=preset`):
- Banner: "Semua tema terbuka selama masa coba. Saat aktivasi, paket dipilih sesuai tema yang kamu pakai."
- Pencarian (nama/gaya/warna), tombol **Filter**, chip: *Desain fleksibel (jumlah)*, *Semua gaya*, Adat & Tradisional, dst. Penghitung "N desain".
- Daftar kartu **satu kolom** (panel sempit): mockup 3 HP, badge tier (Eksklusif/Luxury) di kiri atas, ikon mata (pratinjau cepat) kanan atas, badge Baru & Desain fleksibel di bawah, nama tema, tag (mis. "Elegan & Mewah", "lukisan"). Klik = terapkan ke preview kanan dulu, lalu tombol **Simpan** di bilah bawah menerapkan.
- Preview kanan berubah seketika tanpa kehilangan konten; tombol batalkan.

**Edit Tampilan Undangan**: warna (token), font (setiap opsi font menampilkan NAMA MEMPELAI dengan font itu), varian warna, preset tata letak per section, intensitas animasi, background per section (Eksklusif+), urutan & visibilitas section (drag), cover (foto/video).
**Kustom lanjutan**: CSS token tingkat lanjut/override terbatas (aman), reset ke default tema, ekspor/impor pengaturan desain (JSON).

## 4. Menu Tamu (halaman kartu fitur, tiap kartu = sub-halaman)
Header: "Kelola tamu · N tamu terdaftar · N konfirmasi hadir · N tamu datang". Grid 9 kartu berilustrasi + label paket bila terkunci:
1. **Daftar tamu** — "Kirim undangan bernama ke tiap tamu" (tombol "N tamu"). Tabel, impor, grup, tipe tamu (VIP/Keluarga/Teman), jumlah, meja, status QR & kehadiran.
2. **Private** (Premium) — hanya tamu terdaftar yang bisa membuka; kode akses (Luxury).
3. **Versi** (Luxury) — isi berbeda per kelompok tamu (jadwal/bahasa/section).
4. **Kehadiran** — siapa hadir, berapa orang, siapa belum menjawab; persentase; ekspor.
5. **Buku tamu** — status aktif/belum ("Belum aktif · Lihat paket").
6. **Meja & Menu** (Luxury) — denah meja drag & drop, pilihan menu.
7. **Hadiah** — rekening/e-wallet/QRIS tujuan + daftar kiriman tamu + total.
8. **Ucapan** — daftar & moderasi, filter kata.
9. **Disposable camera** (Luxury) — foto candid dari HP tamu.

## 5. Menu Pengaturan (sub-menu: Latar musik · Bahasa · Lainnya)
- **Latar musik**: "Pilih dari daftar (N lagu)" + cari judul + tombol putar (dengar dulu) + **Pasang**; bagian **Lagu sendiri**: tempel tautan atau unggah MP3 (maks 6 MB, Premium+); opsi **tanpa musik**. **PERINGATAN HUKUM:** referensi memajang lagu populer berhak cipta (mis. lagu artis terkenal). Kita HANYA memakai musik royalty-free/berlisensi (Pixabay Music, YouTube Audio Library, Uppbeat, atau beli lisensi) atau lagu milik pengguna dengan pernyataan tanggung jawab hak cipta. Tampilkan disclaimer saat unggah.
- **Bahasa**: ID/EN, tombol terjemahkan ulang (terjemah otomatis dengan LLM, hasil bisa diedit per field), tampilan versi EN per section.
- **Lainnya**: slug, zona waktu (WIB/WITA/WIT, jam tampil sesuai zona acara), privasi/noindex, kunci nama panggilan, duplikat, hapus, ekspor data, **riwayat & cadangan** (versi otomatis saat aktif; pulihkan versi lama).

## 6. Menu Ekstra (sub-menu: Video Reveal Date · Custom domain · Filter Instagram · Join Affiliate)
- **Reveal Date**: kartu "Umumkan tanggal nikah lewat video", nama & tanggal terisi otomatis dari undangan, pilih tema (Floral, Eropa, adat, modern), tombol "Coba gratis", bayar hanya saat unduh (Rp25.000 contoh, Luxury gratis 1).
- **Custom domain**: tambah domain, instruksi DNS, status verifikasi/SSL, biaya sesuai paket.
- **Filter Instagram**: template frame/filter story (P2).
- **Join Affiliate**: kode referral, statistik klik/konversi, komisi.

## 7. Menu Bantuan
FAQ pencarian, panduan video/artikel, ulang tur, chat WhatsApp support, kirim laporan bug.

## 8. Elemen UX penting
- Status simpan di setiap form ("Menyimpan… / Tersimpan"), tombol **Urungkan** untuk aksi desain (undo/redo 20 langkah).
- Kolom yang sedang diketik tetap terlihat di atas keyboard HP.
- Font picker menampilkan nama mempelai dengan font tersebut.
- Jam otomatis sesuai zona acara (WIB/WITA/WIT).
- Edit dari HP & laptop bergantian tanpa saling menimpa (optimistic lock `updated_at` + banner konflik, sudah ada).
- Peringatan sebelum aksi destruktif; konfirmasi dengan mengetik slug.
- Aksesibilitas keyboard, kontras AA, tap target ≥ 44px.

## 9. Kriteria selesai
- [ ] Semua menu di atas ada, terkunci benar per paket, dan terhubung ke preview.
- [ ] Tur onboarding bisa dilewati & diulang.
- [ ] Persiapan n/3 akurat (mempelai, acara, foto).
- [ ] Seluruh teks UI lewat i18n.
