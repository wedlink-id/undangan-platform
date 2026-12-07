# 13 — Daftar Fitur Lengkap & Matriks Paket

Sumber: riset beranda, /pricelist, /vendor, /design, dan screenshot dashboard referensi. Ini target **kesetaraan fitur** (parity) dengan produk referensi, lalu dilebihkan di kualitas desain, kecepatan, dan kemudahan jualan ke client.
**Aturan:** meniru FUNGSI, bukan aset/nama/ilustrasi/teks/maskot. Semua nama, maskot, musik, ilustrasi, dan copywriting harus orisinal atau berlisensi.

## 1. Matriks paket (semua nilai konfigurasi di tabel `plans.features`, bukan hardcode)
Legenda: ✔ ada · — tidak · angka = batas. Paket: B=Basic, P=Premium, E=Eksklusif, L=Luxury.

| Fitur | B | P | E | L | Fase |
|---|---|---|---|---|---|
| Tema standar | ✔ | ✔ | ✔ | ✔ | 2 |
| Tema premium | — | ✔ | ✔ | ✔ | 7B |
| Tema eksklusif | — | — | ✔ | ✔ | 7B |
| Tema luxury | — | — | beli satuan | ✔ | 7B |
| Kutipan/ayat, mempelai, detail acara, jadwal tak terbatas | ✔ | ✔ | ✔ | ✔ | 3 |
| Catatan khusus saat undangan dibuka (popup) | ✔ | ✔ | ✔ | ✔ | 5B |
| Musik dari daftar | ✔ | ✔ | ✔ | ✔ | 5B |
| Unggah lagu sendiri | — | ✔ | ✔ | ✔ | 5B |
| Petunjuk arah, simpan ke kalender | ✔ | ✔ | ✔ | ✔ | 3 |
| RSVP | ✔ | ✔ | ✔ | ✔ | 3 |
| Galeri foto | 2 | 10 | 20 | 20 | 3 |
| Ucapan & doa | — | ✔ | ✔ | ✔ | 3 |
| Amplop digital (rekening/e-wallet/QRIS) | — | ✔ | ✔ | ✔ | 3 |
| Love story | — | ✔ | ✔ | ✔ | 3 |
| Link nama tamu | — | 100 | ∞ | ∞ | 6 |
| Impor Excel/CSV | — | ✔ | ✔ | ✔ | 6 |
| Kirim massal WhatsApp + jadwal kirim + pengingat | — | ✔ | ✔ | ✔ | 6B |
| Tamu private (hanya terdaftar) | — | ✔ | ✔ | ✔ | 6B |
| Domain sendiri | — | berbayar | berbayar | gratis aktivasi | 11 |
| Dua bahasa ID/EN (terjemah otomatis + edit) | — | — | ✔ | ✔ | 3/11 |
| Ganti gambar latar tiap section | — | — | ✔ | ✔ | 5B |
| Undangan versi gambar (untuk story/WA) | — | — | ✔ | ✔ | 11 |
| Siaran langsung (IG/Zoom/YouTube) | — | — | ✔ | ✔ | 3 |
| Studio drag & drop | — | — | ✔ | ✔ | 14 (P2) |
| Prioritas bantuan | — | — | ✔ | ✔ | — |
| Cover video | — | — | — | ✔ | 11 |
| Versi undangan per kelompok tamu | — | — | — | ✔ | 6B |
| URL rapi tanpa kode acak | — | — | — | ✔ | 6 |
| Denah meja & menu tamu | — | — | — | ✔ | 12 |
| Disposable camera (15 foto/tamu) | — | — | — | ✔ | 12 |
| Reveal Date (1 video gratis) | — | — | — | ✔ | 13 |
| Buku tamu digital (add-on / paket) | — | — | — | add-on | 12 |

Aturan gating: ditegakkan di SERVER (action/RPC), UI hanya menampilkan ikon kunci + CTA upgrade. Naik paket: bayar selisih, slug tidak berubah.

## 2. Alur status undangan
`draft → trial (3 hari, semua tema terbuka) → active (aktif selamanya) → (expired hanya jika trial habis tanpa bayar)`.
Selama trial: semua tema dan fitur terbuka untuk dicoba; saat aktivasi paket dipilih sesuai tema/fitur yang dipakai (sistem menyarankan paket minimum yang cukup). Data tidak dihapus saat trial habis (beri masa tenggang 30 hari lalu arsip).
Aturan tambahan: nama panggilan mempelai terkunci 30 hari setelah aktif (kecuali admin).

## 3. Produk tambahan (add-on)
| Produk | Isi | Fase |
|---|---|---|
| Buku Tamu Digital | Aplikasi usher PWA, layar sapa, check-in QR/selfie, souvenir, meja & menu, catat hadiah, laporan | 12 (doc 18) |
| Reveal Date | Video save-the-date dari template, isi nama & tanggal, unduh MP4 | 13 |
| Filter Instagram | Pembuat filter/AR sederhana atau template story berbingkai | 13 (P2) |
| Photobooth AI | Tamu berfoto, AI membuat adegan bertema | P3 (di luar cakupan awal) |
| Desain custom | Layanan jasa, tombol konsultasi WhatsApp | 7B |
| Acara lain | Khitan, aqiqah, ulang tahun, reuni (event_type) | 13 |
| Affiliate | Program afiliasi/referral | 11 |
| Vendor/Reseller | doc 17 | 10 |

## 4. Prioritas bila waktu terbatas (versi "bisa dijual" minimum)
P0: 2, 3, 4, 5A/5B, 6, 7/7B (≥12 template), pembayaran manual + approval, deploy.
P1: pembayaran otomatis, vendor/reseller dasar (white-label nama & logo), kirim WA massal, bahasa EN, domain kustom.
P2: studio drag & drop, buku tamu hari H, reveal date, kolaborasi realtime, filter IG.
