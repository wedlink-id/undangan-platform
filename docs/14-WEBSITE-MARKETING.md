# 14 — Website Marketing (Tampilan Website Anda untuk Calon Pembeli)

Tujuan: mengubah pengunjung menjadi pendaftar/pembeli. Lebih rapi dan lebih meyakinkan dari referensi. Semua teks dan gambar ORISINAL.

## 1. Peta halaman
`/` Beranda · `/design` Katalog (doc 12) · `/design/[slug]` Detail · `/design/coba/[slug]` Demo · `/pricelist` Harga · `/buku-tamu-digital` · `/vendor` Program vendor · `/portofolio` & `/portofolio/[slug]` · `/testimoni` · `/reveal-date` · `/blog` (SEO, opsional) · `/login` `/register` `/register?as=vendor` · `/syarat`, `/privasi`, `/kontak`.
Navbar mengambang (kartu putih membulat): Logo · Beranda · Desain · Buku Tamu · Harga · Vendor · Produk lain ▾ · Masuk · **Buat undangan** (CTA merah-pink). Mobile: hamburger + CTA tetap terlihat.

## 2. Beranda — susunan section (urut)
1. **Hero**: judul besar ("Platform undangan digital …" — tulis sendiri), subjudul, 2 CTA (Buat undangan / Lihat desain), foto/ilustrasi pasangan, rotasi gambar hero halus, 3 pilar bernomor (Undangan · Buku Tamu · Add-on).
2. **Angka bukti sosial**: jumlah undangan dibuat, vendor, tema (diambil dari data NYATA; jangan memalsukan angka).
3. **Marquee portofolio/acara**: kartu foto acara klien (hanya dengan izin tertulis klien).
4. **Pasangan yang memakai kami**: slider undangan nyata (tombol buka pratinjau tab baru).
5. **Katalog unggulan**: 4 tema besar dengan animasi sequence hero (frame sequence WebP) + tombol "Coba langsung", tab filter (Semua · Adat · Minimalis · Vintage · Animasi · Game), strip nama tema bergulir.
6. **Studio drag & drop** (bila sudah ada): mockup layar editor + 5 poin fitur.
7. **Sebar ke tamu**: 5 fitur (bagikan multi-cara, link bernama, kirim massal WA, impor Excel, tamu private/versi) dengan badge paket + mockup layar daftar tamu + kartu chat WhatsApp animasi.
8. **Dasbor**: 9 poin fitur bernomor + 8–10 potongan layar nyata (ringkasan, kabar tamu, RSVP, hadiah, meja, versi, musik, bahasa, live) + 6 keunggulan kecil (autosave & undo, font menulis nama, zona waktu, nyaman di HP, petunjuk arah, riwayat).
9. **Buku Tamu Digital**: 5 langkah alur hari H + tangkapan aplikasi usher + layar sapa + laporan.
10. **Harga**: 4 kartu paket (Basic/Premium/Eksklusif[Rekomendasi]/Luxury), harga coret + harga promo, daftar fitur ringkas + "Lihat semua", catatan biaya admin.
11. **Testimoni**: kartu bintang + nama + bulan + tautan pratinjau undangannya.
12. **Lebih dari undangan**: Reveal Date, Vendor, Acara lain.
13. **FAQ** (akordeon): berapa lama aktif, bisa diedit setelah aktif, harus desain dari nol, apa itu buku tamu, cara bayar, naik paket.
14. **CTA penutup** + footer (produk, bantuan, lainnya, sosial, legal).
Elemen melayang: toast bukti sosial (hanya data nyata), tombol WhatsApp "Tanya kami", banner desain custom.

## 3. Halaman Harga (/pricelist)
Ringkasan 3 produk (undangan, buku tamu, photobooth bila ada) → 4 paket undangan + "Lihat semua N fitur" (modal) → tabel perbandingan fitur lengkap (dari doc 13) → paket buku tamu (Online/Device/All In) → tambahan per jam/perangkat → ketentuan (durasi, akomodasi, masa aktif, biaya admin) → FAQ → CTA. Harga dibaca dari tabel `plans` (admin bisa ubah), mendukung harga coret & label "Hemat X%".

## 4. Portofolio & Testimoni
- `/portofolio`: grid undangan nyata (dengan izin), filter tema/kota.
- `/portofolio/preview/[kode]`: pratinjau undangan klien dalam bingkai HP.
- Testimoni: form kirim ulasan setelah undangan aktif (moderasi admin), tampil di beranda.

## 5. Register & Login
- Register: email, WA, nama; opsi "daftar sebagai vendor" (tambah nama usaha → jadi slug portofolio, tak bisa diganti).
- Setelah daftar langsung ke wizard: pilih desain → isi nama mempelai & tanggal → slug → masuk dashboard (trial 3 hari dimulai).
- Login: email+password, Google, reset kata sandi; kata sandi akun klien dikirim lewat email undangan (alur vendor).

## 6. Gaya visual website
- Latar krem-putih hangat (#fffcfc), aksen merah-pink (#e11d48) untuk CTA, judul serif (Playfair/Cormorant) dengan kata kunci miring script berwarna aksen (mis. "Desain *undangan*").
- Kartu radius besar, bayangan lembut, ornamen mawar/wisteria sudut sebagai hiasan (aset orisinal kita, jangan menyalin).
- Animasi: reveal on scroll, parallax halus, hero frame-sequence, hover kartu, carousel dengan snap. Hormati reduced-motion.
- Performa: LCP < 2.5s; gambar hero WebP/AVIF + `priority`; font display swap; section di bawah lipatan dimuat lazy.

## 7. SEO & Analitik
- Metadata per halaman, OG image, JSON-LD (Organization, Product/Offer untuk paket, FAQPage, BreadcrumbList).
- `sitemap.xml`, `robots.txt` (undangan pribadi tidak diindeks).
- Kata kunci target: "undangan pernikahan digital", "website undangan pernikahan", "undangan digital murah", "undangan digital adat jawa", dll. (halaman landing per kategori tema).
- Analitik: Vercel Analytics + event konversi (klik Buat undangan, daftar, aktivasi).
- Pixel/GTM opsional.

## 8. Kriteria selesai
- [ ] 14 section beranda + semua halaman di peta.
- [ ] Skor Lighthouse mobile ≥ 85 (beranda, /design, /pricelist).
- [ ] Semua angka/testimoni/portofolio berasal dari data nyata & izin.
- [ ] Copywriting orisinal (tidak menyalin teks referensi).
