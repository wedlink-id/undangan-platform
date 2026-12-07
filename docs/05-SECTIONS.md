# 05 — Spesifikasi Section Undangan

Setiap section: **data**, **tampilan**, **animasi**, **aturan**. Urutan default dapat diubah & di-hide dari dashboard (`section_order`, `section_visible`).

## Urutan default
`cover → hero → quote → couple → countdown → events → location → story → gallery → video → livestream → rsvp → wishes → gift → dresscode → closing`

## 1. Cover / Opening (layar gerbang)
- Tampil: label "The Wedding Of", nama mempelai (script), tanggal, **"Kepada Yth."** + nama tamu + "di tempat", tombol **Buka Undangan**.
- Nama tamu dari `guest.name` (+ `salutation`). Tanpa tamu → "Tamu Undangan".
- Klik tombol: jalankan animasi opening tema, **mulai musik**, kunci scroll selama animasi, lalu scroll ke Hero.
- Luxury: latar video (webm/mp4 ≤ 4MB, poster wajib).
- Cegah scroll sebelum dibuka (`overflow:hidden` pada body).

## 2. Hero
Foto/ilustrasi besar, nama, tanggal. Animasi teks per huruf/kata, parallax foto.

## 3. Quote / Ayat
Teks + sumber. Pilihan preset (Ar-Rum 21, Kolose, Kidung Agung, quote umum — lihat 08). Dukung teks Arab (RTL, font Amiri).

## 4. Mempelai (Couple)
Dua kartu: foto, nama lengkap + gelar, "Putra/Putri ke-n dari Bapak … & Ibu …", Instagram. Animasi: foto masuk dari sisi berlawanan, bingkai tema.

## 5. Countdown
Hitung mundur ke tanggal acara utama (zona waktu event). Hari/Jam/Menit/Detik, flip atau fade. Setelah lewat: "Acara telah berlangsung".

## 6. Acara (Events)
List tak terbatas (Akad, Resepsi, Ngunduh Mantu, dll.). Tiap acara: judul, tanggal lengkap, jam + zona, nama tempat, alamat. Tombol **Simpan ke Kalender** (.ics & Google Calendar). Versi per kelompok tamu: acara bisa disembunyikan untuk kelompok tertentu (mis. akad hanya keluarga).

## 7. Lokasi
Kartu peta (embed Google Maps iframe lazy / gambar statis) + tombol **Petunjuk Arah** (`https://www.google.com/maps/dir/?api=1&destination=lat,lng`). Catatan parkir/akses.

## 8. Love Story
Timeline 3–6 momen (tanggal, judul, teks, foto). Animasi garis tumbuh saat scroll. Premium+.

## 9. Galeri
Grid/masonry/carousel sesuai tema. Lightbox swipe. Lazy load, blur placeholder. Batas: Basic 2, Premium 10, Eksklusif/Luxury 20.

## 10. Video
Embed YouTube/Vimeo (lazy, klik untuk muat) atau file unggahan.

## 11. Live Streaming (Eksklusif+)
Embed YouTube Live/Zoom link. Tampil otomatis menjelang acara; tombol "Tonton Siaran".

## 12. RSVP
Form: nama (terisi dari tamu), status (Hadir/Tidak/Ragu), jumlah orang (≤ `pax_limit`), pilihan menu (opsional), catatan. Satu tamu = satu respons (bisa diubah). Validasi Zod, rate-limit, konfirmasi sukses animasi. Jika hadir & fitur QR aktif → tampil **tiket QR**.

## 13. Ucapan & Doa
Form (nama, pesan ≤ 500) + daftar ucapan (infinite/paginate, terbaru dulu). Moderasi di dashboard (sembunyikan). Filter kata kasar. Realtime opsional.

## 14. Amplop Digital / Hadiah (Premium+)
Kartu rekening (bank, nomor, a.n.) tombol **Salin**; e-wallet; QRIS gambar; alamat kirim kado. Opsional form "Konfirmasi hadiah" → tabel `gifts`.

## 15. Dress Code & Info
Palet warna dresscode, catatan protokol, info parkir/akomodasi.

## 16. Penutup
Kalimat terima kasih, nama keluarga, tanda tangan script. Tombol bagikan. Footer kecil "Dibuat dengan {Brand}" (hilang untuk white-label).

## Elemen global
- **Music FAB**: play/pause, ikon berputar. Mulai setelah klik "Buka Undangan". Ingat status mute.
- **Bottom nav** opsional (ikon: Home, Mempelai, Acara, Galeri, Ucapan, Hadiah) — scroll-to-section.
- **Language switch** ID/EN (Eksklusif+).
- **Scroll progress** tipis di atas.
- **Mode preview**: banner "Preview" & nonaktifkan submit RSVP/ucapan nyata.

## Link personal
- Format: `/{slug}/{code}`; Luxury: `/{slug}/budi-santoso` (slug nama, unik).
- Query `?to=Nama+Tamu` didukung sebagai fallback tanpa DB (mode sederhana).
- Saat dibuka pertama kali: catat `opened_at`, `open_count++` di `guests` (server action, tidak memblokir render).
- Kode tidak valid → tampilkan undangan umum (tanpa nama).

## Manajemen tamu (dashboard)
- Tambah manual, **impor CSV/XLSX** (kolom: nama, sapaan, telepon, grup, jumlah), cegah duplikat.
- Grup/kelompok (Keluarga, Teman, VIP) + versi isi per grup.
- Aksi per tamu: **Salin link**, **Kirim WhatsApp** (template pesan, 08), edit, hapus, QR.
- Aksi massal: pilih banyak → kirim/salin/export; filter status (belum dibuka, sudah RSVP, hadir).
- Export laporan CSV/PDF (hadir, tidak, belum merespons, total pax).
