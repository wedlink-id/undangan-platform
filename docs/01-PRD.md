# 01 — PRD (Product Requirements Document)

## 1. Ringkasan
Platform pembuat undangan pernikahan digital **berbasis dashboard**. Pemilik platform (reseller) membuat/menjual undangan ke banyak client. Client atau reseller memilih tema dari katalog, mengisi data lewat form, melihat **live preview**, lalu membagikan link personal ke tiap tamu.

**Referensi studi:** our-wedding.link (katalog `/design`, harga `/pricelist`, dashboard `/configuration/...`).

## 2. Temuan dari riset referensi
**Katalog desain** punya label: kategori (Adat Jawa, Floral, Vintage, Game, Elegan), badge ("Baru rilis", "Paket Eksklusif", "Desain Luxury"), tombol **"Coba langsung"** (demo live) dan **"Info desain"**, plus layanan **desain custom**. Tema contoh: Glass Wonder (rumah kaca cat air), Isometric Village (game piksel, tamu memilih karakter), 3D Javanese (gerbang candi & pintu kayu terbuka), Burgundy Vintage (amplop & surat lama).

**Dashboard** (dari screenshot): sidebar `Dasbor · Tampilan · Tamu · Pengaturan · Ekstra · Bantuan`; kartu sambutan + link undangan + tombol *Bagikan undangan* & *Ganti desain*; banner status (trial/aktif); progress "Persiapan undangan 1 dari 3 langkah"; statistik (Konfirmasi hadir, Doa & ucapan, Buku tamu, Hadiah); *Versi undangan* (isi berbeda per kelompok tamu); **live preview HP** di kanan dengan toggle mode tampilan HP/laptop; tombol Bagikan di header; widget bantuan.

**Paket (per undangan, bayar sekali, aktif selamanya):**
| Paket | Inti fitur |
|---|---|
| Basic | Tema standar, detail acara, galeri 2 foto, musik, peta, simpan kalender, RSVP |
| Premium | + amplop digital, ucapan/doa, galeri 10, love story, link nama tamu (≤100), upload lagu, domain sendiri |
| Eksklusif | + galeri 20, tamu tanpa batas, semua tema non-luxury, bilingual ID/EN, ganti background tiap section, live streaming, gambar undangan |
| Luxury | + semua tema, cover video, isi berbeda per kelompok tamu, URL rapi tanpa kode acak, kamera sekali pakai, reveal date |

**Add-on:** buku tamu digital (QR check-in, layar sapa, souvenir/meja/menu), Photobooth AI, Reveal Date, desain custom, domain sendiri.

## 3. Pengguna & peran
| Peran | Kemampuan |
|---|---|
| **Super Admin** (saya) | Kelola semua tema, paket, user, undangan, pembayaran, reseller |
| **Reseller/Operator** | Buat undangan untuk client, kelola banyak undangan |
| **Client (pemilik undangan)** | Edit undangan miliknya, kelola tamu, lihat RSVP/ucapan |
| **Tamu** | Buka link personal, RSVP, ucapan, kirim hadiah, lihat tiket QR |

## 4. Fitur wajib (MVP) — prioritas P0
1. Auth (email+password, Google), multi-peran.
2. **Katalog tema** dengan filter kategori/gaya/warna + demo "Coba langsung".
3. **Dashboard editor** dengan form per section + **live preview** (HP/laptop).
4. **Ganti tema tanpa kehilangan konten.**
5. **Manajemen tamu**: tambah manual, impor CSV/Excel, grup/kelompok, kode unik, salin link, tombol kirim WhatsApp, status dibuka/RSVP.
6. **Halaman undangan publik** dengan nama tamu (`/{slug}/{guestCode}`), cover/opening animasi, musik, semua section.
7. RSVP + ucapan/doa (moderasi), amplop digital (rekening/e-wallet/QRIS + alamat kado).
8. Countdown, peta (Google Maps link/embed), tombol "Simpan ke kalender" (.ics + Google Calendar).
9. Status trial/aktif/paket + gating fitur per paket.
10. SEO/OG: preview link WhatsApp menampilkan nama pasangan & foto.

## 5. Fitur lanjutan — P1/P2
- P1: versi undangan per kelompok tamu, bilingual, domain kustom, QR tiket + scan check-in, layar sapa, statistik kunjungan, bayar otomatis (Midtrans/Xendit), editor warna/font, upload musik, cover video.
- P2: live streaming embed, kamera sekali pakai, photobooth AI, reveal date video, tema custom editor visual, white-label reseller, afiliasi/kupon, export laporan tamu.

## 6. Alur utama
**A. Membuat undangan**
`Daftar/Masuk → Pilih tema (katalog → Coba langsung) → Buat undangan (nama mempelai, tanggal, slug) → Isi wizard 3 langkah (Mempelai, Acara, Foto) → Live preview → Tambah tamu → Bagikan → (Aktifkan/bayar)`

**B. Ganti desain**
`Dasbor → Ganti desain → pilih tema baru → preview dengan data yang sama → Terapkan`

**C. Tamu membuka undangan**
`Klik link WA → Cover "Kepada Yth. {Nama}" → Buka Undangan (animasi + musik mulai) → scroll section → RSVP/ucapan/hadiah → (opsional) tiket QR`

**D. Hari H**
`Scan QR tamu → check-in → layar sapa menampilkan nama`

## 7. Kriteria sukses
- Membuat undangan lengkap < 10 menit.
- Ganti tema < 5 detik, tanpa input ulang.
- LCP < 2.5s, CLS < 0.1, skor Lighthouse mobile ≥ 85.
- ≥ 24 tema di rilis awal (lihat `03-DESIGN-SYSTEM.md`), semua animasi.
- Tamu per undangan sampai 1000+ tanpa lambat.

## 8. Di luar cakupan (awal)
Aplikasi native, marketplace vendor, photobooth AI (fase akhir).
