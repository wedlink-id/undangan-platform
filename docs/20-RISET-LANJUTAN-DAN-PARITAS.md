# 20 — Riset Lanjutan Referensi & Tabel Paritas (Update)

Tanggal riset: Desember 2026. Halaman yang dibaca langsung (teks): beranda, /design, /design/detail/{tema}, /design/{tema} (demo), /pricelist, /vendor, /digital-guestbook, /reveal-date. Dashboard dibaca dari screenshot pengguna.
**Keterbatasan jujur:** gambar, animasi, dan isi demo undangan yang dirender JavaScript tidak bisa dilihat langsung. Halaman Photobooth AI, /portofolio, /testimoni belum dibuka. Detail animasi tema di docs/19 adalah rancangan kita sendiri, bukan salinan.

## 1. Temuan baru (yang belum ada di docs sebelumnya)
| # | Temuan | Dampak | Dokumen |
|---|---|---|---|
| 1 | Halaman detail tema kaya: "Dipakai N undangan", warna tersedia (nama warna), tag gaya + tag warna yang menaut ke filter, harga per paket, tombol Pesan via WhatsApp (pesan terisi otomatis) dan Buat undangan dengan tema ini, demo hidup tersemat, 3 langkah, undangan asli yang memakai tema (berhalaman), desain serupa | Katalog 12 kita belum sedalam ini | 21 |
| 2 | **Onboarding tanpa hambatan**: isi nama + email saja (tanpa password, tanggal boleh menyusul) → undangan langsung jadi dengan tema pilihan, trial langsung jalan | Konversi daftar jauh lebih tinggi | 21 |
| 3 | **Panel "Demo custom desain"** di halaman demo: warna overlay cover, opacity, warna teks cover, gaya cover (Default / New Style / Top Cover / Space Between), pakai foto untuk cover, tampilkan nama tamu, skema warna, letak Maps+RSVP di bawah jadwal, letak tombol amplop, foto/ilustrasi/tanpa foto | Opsi tampilan per tema, bukan hanya warna | 21 |
| 4 | Reveal Date: 17 tema (8 adat + 9 modern), 4 adegan, 22–32 dtk, MP4 1080×1920, dibuat **di browser HP** (tanpa server render), pratinjau gratis berwatermark, bayar saat unduh, nama bisa diganti 2×, gambar pasangan bisa diganti/di-crop otomatis | Tidak butuh worker server | 23 |
| 5 | Buku tamu: QR terbit setelah RSVP, kartu QR cetak, cari nama, input manual, struk kedatangan, layar sapa, selfie, meja & menu, hadiah, laporan, doorprize; 4 paket jasa (Online, Device, All In, All In Doubled) + layanan tambahan per jam | Produk jasa + software | 24 |
| 6 | Beranda: hero foto pasangan + hero berurutan frame (sequence), kartu angka pasangan, toast bukti sosial, 3 pilar bernomor dengan progres otomatis, strip tema, slider undangan klien | Perlu varian "lebih baik" | 22 |
| 7 | Kategori undangan lain dipisah ke merek/domain lain (khitan, aqiqah, ulang tahun) | Strategi multi-event | 20 §4 |
| 8 | Portofolio publik per undangan (`/portofolio/preview/{kode}`), halaman tema menampilkan undangan asli yang memakainya (butuh izin klien) | Bukti sosial nyata | 21 |
| 9 | Teks harga: harga normal dicoret + harga promo; biaya admin bayar otomatis; transfer manual tanpa biaya; naik paket bayar selisih lebih murah | Sudah di docs 13 | — |
| 10 | Vendor: etalase di domain vendor, level, poin | Sudah di docs 17 | — |

## 2. Tabel paritas fitur (target vs kondisi dokumen)
| Area | Di referensi | Ada di docs kita? | Tindakan |
|---|---|---|---|
| Katalog + filter + Top 10 | Ya | Ya (12) | — |
| Detail tema + demo + "dipakai oleh" | Ya | Sebagian | doc 21 |
| Buat undangan tanpa password dari halaman tema | Ya | Belum | doc 21 |
| Opsi tampilan demo per tema | Ya | Sebagian (varian & preset) | doc 21 |
| Dashboard (6 menu) | Ya | Ya (15) | — |
| Studio drag & drop | Ya | Ya (16) | — |
| Vendor/reseller | Ya | Ya (17) | — |
| Buku tamu hari H | Ya | Ya (18) | + doc 24 |
| Reveal Date | Ya | Ringkas (18) | doc 23 |
| Photobooth AI | Ya | Belum | di luar cakupan awal |
| Acara lain (khitan dst) | Domain terpisah | Rencana (13) | §4 |
| Beranda premium | Ya | Ya (14) | + doc 22 |

## 3. Yang dilebihkan di versi kita (diferensiasi)
Lihat doc 22. Ringkas: demo interaktif di hero (ketik nama → undangan berubah), kuis pencari tema, bandingkan tema, onboarding email-saja, kalkulator biaya & untung vendor, transparansi harga, halaman cepat (LCP < 2.5s), PWA.

## 4. Strategi acara lain
Pakai satu basis kode: `invitations.event_type` (pernikahan, khitan, aqiqah, ulang tahun, tedak siten, reuni). Tema punya `eventTypes`. Tab "Acara lain" di katalog memfilter tema. Label section dan teks menyesuaikan (tanpa "mempelai"). Tidak perlu domain terpisah di awal.

## 5. Larangan (hak cipta & etika)
- Jangan memakai nama tema referensi (Burgundy Vintage, Glass Wonder, Isometric Village, 3D Javanese, Seri Kesuma, Velvet Overture, dst.), ilustrasi, foto, video, copywriting, atau maskot mereka.
- Jangan memakai logo/nama artis atau klien sebagai testimoni tanpa izin tertulis.
- Jangan memalsukan angka ("52.184 pasangan") atau ulasan.
- Lagu populer berhak cipta tidak boleh disediakan di pustaka.
