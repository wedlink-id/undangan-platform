# PRD — Undangan Digital V2

Tanggal: 17 Desember 2026 · Status: acuan utama untuk V2 · Nama produk: Undangan Digital

Dokumen terkait: [SCOPE](SCOPE.md) · [DESIGN-BRIEF](DESIGN-BRIEF.md) · [ASET](ASET.md) · [USER-FLOW](USER-FLOW.md) · [DATABASE](DATABASE.md)

---

## 1. Ringkasan

Platform undangan pernikahan digital berbayar sekali bayar. Pembeli memilih desain, mengisi data, lalu membagikan tautan pribadi ke setiap tamu. Owner juga bisa membuatkan undangan untuk klien, dan vendor/reseller bisa menjualnya atas nama usaha sendiri.

**Tujuan V2:** menaikkan mutu visual, gerak, dan kemudahan pakai sampai setara atau lebih baik daripada pemimpin pasar (Our Wedding Link), tanpa meniru desain, nama tema, teks, atau aset mereka.

## 2. Kondisi sekarang (dari rekaman layar 17 Des 2026)

Yang sudah baik:
- Struktur menu lengkap: Beranda, Desain, Buku Tamu, Harga, Vendor, Produk lain.
- Katalog punya filter gaya, warna, paket, pencarian, favorit, dan kuis.
- Halaman harga punya tabel perbandingan; halaman vendor punya kalkulator untung.
- Demo undangan punya nama tamu, rangkaian acara, ucapan, dress code, dan panel "Atur tampilan".

Selisih utama:

| # | Area | Sekarang | Pembanding | Dampak |
|---|---|---|---|---|
| G1 | Aset visual | Siluet, kotak pink, monogram, gradasi | Ilustrasi berlapis, foto asli, bingkai, ornamen | **Paling besar**: terasa seperti prototipe |
| G2 | Gerak | Muncul-pudar sederhana, partikel kecil | Transisi antar adegan, parallax, koreografi pembuka | Tidak ada rasa "wah" |
| G3 | Tampilan desktop | Kolom sempit di tengah, sisi hitam polos | Foto/lukisan penuh di sisi undangan | Terlihat kosong |
| G4 | Beranda | Banyak teks, sedikit gambar, banyak "Segera hadir" | Hero foto/video, showcase hidup | Kurang meyakinkan |
| G5 | Katalog | Banyak ruang kosong, kategori berisi 1–2 tema | Baris padat, Top 10, pratinjau cepat | Koleksi terasa sedikit |
| G6 | Saat memuat | Layar kosong | Loader bermerek dengan progres | Terasa rusak |

Bug yang terlihat:
1. Tombol "Atur tampilan" menutupi menu bawah undangan dan teks petunjuk di sampul.
2. Bagian galeri demo Rose Garden tanpa latar: judul gelap di atas latar gelap, hanya satu kotak kosong.
3. Bagian RSVP di demo hanya berisi kalimat, tanpa contoh formulir.
4. Transisi "Buka Undangan" terlihat melompat kembali ke sampul sebelum isi muncul.
5. `GET /design/coba/minimal-mono` pernah mengembalikan 500 (`MODULE_NOT_FOUND`) di terminal dev.

## 3. Pengguna

| Peran | Kebutuhan | Ukuran berhasil |
|---|---|---|
| Calon pengantin (pembeli mandiri) | Cepat jadi, cantik, bisa diedit sendiri dari HP | Undangan pertama jadi < 5 menit |
| Tamu | Cepat terbuka, jelas kapan dan di mana, RSVP tanpa repot | RSVP ≤ 3 ketukan |
| Owner / admin | Buatkan undangan klien, verifikasi bayar, kelola tema | Buat undangan klien < 10 menit |
| Vendor / reseller | Jual atas nama sendiri | Klien tidak melihat harga modal |
| Penerima tamu (rilis 3) | Check-in cepat walau sinyal jelek | < 5 detik per tamu |

## 4. Prinsip produk

1. **Sedikit tapi indah.** 6 tema unggulan yang matang lebih bernilai daripada 37 template datar.
2. **Jangan pamer yang belum ada.** Fitur belum jadi tidak ditampilkan; kategori dengan < 4 tema disembunyikan dari baris katalog.
3. **HP dulu.** Target utama 360–430 px.
4. **Konten terpisah dari tema.** Ganti tema tidak menghilangkan data.
5. **Jujur.** Tidak ada testimoni, angka pengguna, notifikasi "baru saja memesan", atau harga coret palsu.

## 5. Kebutuhan fungsional

Prioritas: **P0** wajib rilis 1, **P1** rilis 2, **P2** rilis 3.

### 5.1 Situs publik
| ID | Fitur | P | Kriteria diterima |
|---|---|---|---|
| F-01 | Beranda baru | P0 | Hero visual penuh, CTA "Buat undangan" terlihat tanpa scroll di 390 px; tanpa label "Segera hadir" di layar pertama |
| F-02 | Katalog | P0 | Filter gaya/warna/paket + cari; kartu memakai tangkapan layar tema asli |
| F-03 | Pratinjau cepat (modal) | P0 | 3 layar tema, tombol "Pakai tema ini", "Coba langsung", "Simpan" |
| F-04 | Demo undangan | P0 | Identik dengan undangan asli; semua bagian berisi data contoh |
| F-05 | Coba dengan nama sendiri | P0 | Nama yang diketik terbawa ke demo dan formulir buat |
| F-06 | Harga | P0 | Tabel dibaca dari tabel `packages`, bukan ditulis ulang |

### 5.2 Membuat dan mengedit
| ID | Fitur | P | Kriteria diterima |
|---|---|---|---|
| F-10 | Buat instan | P0 | Hanya nama panggilan berdua, tanggal (opsional), email; masuk lewat tautan email, tanpa password |
| F-11 | Masa coba 3 hari | P0 | Semua tema bisa dicoba; setelah habis, tautan tamu nonaktif, data tetap ada |
| F-12 | Editor dengan pratinjau langsung | P0 | Perubahan tampil < 500 ms; simpan otomatis; di HP ada tab Edit / Lihat |
| F-13 | Daftar kelengkapan | P0 | Menunjukkan apa yang belum diisi sebelum terbit |
| F-14 | Unggah & pangkas foto | P0 | Kompres otomatis, posisi fokus bisa diatur |
| F-15 | Ganti tema & varian warna | P0 | Konten utuh |
| F-16 | Musik | P0 | Daftar bawaan berlisensi; unggah sendiri mulai Premium |
| F-17 | Riwayat versi | P1 | Bisa pulihkan 20 versi terakhir |
| F-18 | Dua bahasa | P1 | ID/EN per undangan |

### 5.3 Tamu
| ID | Fitur | P | Kriteria diterima |
|---|---|---|---|
| F-20 | Sampul + nama tamu | P0 | `/{slug}/{kode}` menampilkan nama tamu |
| F-21 | Acara, peta, tambah ke kalender, hitung mundur | P0 | Zona waktu benar |
| F-22 | RSVP | P0 | Tanpa mengetik nama; bisa diubah; jumlah orang dibatasi |
| F-23 | Ucapan & doa | P0 | Dibatasi laju; pemilik bisa sembunyikan |
| F-24 | Amplop digital | P0 | Salin nomor satu ketuk, QRIS, konfirmasi opsional |
| F-25 | Galeri, kisah, siaran langsung | P0 | Bagian kosong tidak ditampilkan |
| F-26 | Mode hemat | P0 | Otomatis pada `prefers-reduced-motion`, `saveData`, atau perangkat lemah |

### 5.4 Manajemen tamu
| ID | Fitur | P | Kriteria diterima |
|---|---|---|---|
| F-30 | Tambah, ubah, hapus, grup | P0 | Batas sesuai paket ditegakkan di database |
| F-31 | Impor Excel/CSV | P1 | Pratinjau dan laporan baris gagal |
| F-32 | Kirim WhatsApp per tamu | P0 | Templat pesan bisa diubah; status "terkirim" dan "dibuka" |
| F-33 | Rekap RSVP + ekspor | P1 | CSV |

### 5.5 Bayar dan admin
| ID | Fitur | P | Kriteria diterima |
|---|---|---|---|
| F-40 | Pesan paket, transfer manual, unggah bukti | P0 | Harga dihitung server |
| F-41 | Verifikasi admin | P0 | Setujui/tolak; undangan aktif otomatis |
| F-42 | Payment gateway | P1 | Webhook terverifikasi tanda tangan, biaya admin Rp5.500 |
| F-43 | Kelola tema | P0 | Tema hanya bisa terbit bila aset lengkap (lihat ASET) |
| F-44 | Vendor/reseller | P2 | Logo, slug, harga jual sendiri |
| F-45 | Buku tamu hari-H | P2 | Pindai QR, layar sapa, antre offline lalu sinkron |

## 6. Pembeda (cara menjadi "lebih baik")

1. **Ringan di HP murah:** sampul terbuka cepat di 4G; Mode Hemat otomatis.
2. **Jadi dalam 1 menit:** nama sudah terpasang di tema sebelum mendaftar.
3. **Pemeriksa kesiapan:** memberi tahu foto buram, tanggal lewat, peta kosong, sebelum disebar.
4. **Status kirim per tamu:** belum dikirim → terkirim → dibuka → RSVP.
5. **Editor nyaman di HP.**
6. **Buku tamu tahan sinyal jelek** (rilis 3).

## 7. Paket

Mengikuti halaman harga yang sudah ada.

| | Basic | Premium | Eksklusif | Luxury |
|---|---|---|---|---|
| Harga | Rp50.000 | Rp110.000 | Rp180.000 | Rp280.000 |
| Tautan bernama | – | 100 | tanpa batas | tanpa batas |
| Foto galeri | 2 | 10 | 20 | 20 |
| Amplop digital, ucapan, kisah, unggah lagu, impor | – | ✓ | ✓ | ✓ |
| Siaran langsung, dua bahasa, ganti latar | – | – | ✓ | ✓ |
| Tema | standar | + premium | + eksklusif | semua |
| Sampul video | – | – | – | ✓ |

Catatan:
- Harga coret hanya ditampilkan jika harga itu benar pernah berlaku.
- Halaman harga hanya mencantumkan fitur yang sudah berfungsi. Fitur rilis 2 (dua bahasa, impor) baru ditulis setelah jadi.
- Halaman harga sekarang menawarkan tema Luxury satuan untuk paket Eksklusif. Sembunyikan di rilis 1; tambahkan lagi bila sudah ada alur ordernya.

## 8. Kebutuhan non-fungsional

| Area | Target |
|---|---|
| LCP undangan (4G, Android kelas menengah) | < 2,5 detik |
| INP | < 200 ms |
| CLS | < 0,1 |
| JS awal halaman undangan | ≤ 180 KB gzip |
| Gambar sebelum sampul tampil | ≤ 600 KB |
| Total aset satu tema (dimuat bertahap) | ≤ 2,5 MB (video sampul terpisah ≤ 1,5 MB) |
| Gerak | 60 fps, hanya `transform` dan `opacity` |
| Aksesibilitas | Kontras teks ≥ 4,5:1, target sentuh ≥ 44 px, `prefers-reduced-motion` |
| Keamanan | RLS di semua tabel, tamu hanya lewat fungsi publik |
| Privasi | Undangan `noindex`; data tamu bisa dihapus pemilik |

## 9. Ukuran keberhasilan

- ≥ 60% pembuat akun menyelesaikan data wajib.
- ≥ 25% masa coba menjadi berbayar (angka awal, sesuaikan setelah ada data).
- ≥ 50% tamu yang membuka mengisi RSVP.
- Uji 5 orang awam: semuanya bisa membuat dan membagikan undangan tanpa bantuan.

## 10. Risiko

| Risiko | Mitigasi |
|---|---|
| Aset visual tidak cukup bagus | Jalur produksi aset terpisah, 1 tema percontohan harus disetujui dulu |
| AI coding menyimpang dari dokumen | AGENTS.md, satu fase per sesi, kriteria selesai, cek visual |
| Animasi berat | Anggaran performa diuji tiap fase |
| Lisensi musik/foto | Catat sumber di `docs/v2/LISENSI.md`; tanpa bukti lisensi tidak dipakai |
| Meniru pesaing | Nama, ilustrasi, teks, dan tata letak harus karya sendiri |
