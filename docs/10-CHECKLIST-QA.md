# 10 — Checklist QA (Wajib Sebelum Rilis Fitur/Tema)

## A. Fungsional
- [ ] Daftar/masuk/keluar, peran benar (super_admin, reseller, client)
- [ ] Buat undangan, slug unik tervalidasi
- [ ] Wizard 3 langkah & progress dasbor akurat
- [ ] Live preview update real-time (HP & laptop)
- [ ] **Ganti tema → konten tetap utuh**, semua section tampil
- [ ] Urutan & visibilitas section tersimpan
- [ ] Upload foto/musik/video sesuai kuota paket
- [ ] Tamu: tambah, impor CSV (duplikat terdeteksi), grup, salin link, kirim WA
- [ ] Link personal menampilkan nama tamu; kode salah → undangan umum
- [ ] RSVP (1 tamu = 1 respons, batas pax), ucapan, moderasi
- [ ] Amplop digital: salin nomor rekening berfungsi
- [ ] Simpan ke kalender (.ics terbuka di iOS & Android), peta & petunjuk arah
- [ ] Countdown sesuai zona waktu, setelah lewat tampil teks akhir
- [ ] Pembayaran: sukses, gagal, kedaluwarsa, webhook idempoten; status undangan benar
- [ ] Gating paket (fitur terkunci menampilkan CTA upgrade)

## B. Tema (per tema)
- [ ] 16 section tampil/fallback
- [ ] Opening berjalan, bisa di-skip, musik mulai setelah klik
- [ ] Nama panjang (40+ karakter), 1 vs 2 baris, tidak merusak layout
- [ ] Tanpa foto (placeholder rapi), galeri 1/2/10/20 foto
- [ ] Tampilan 360 / 390 / 430px, tablet, desktop (frame HP)
- [ ] Safari iOS, Chrome Android, Samsung Internet, Chrome/Edge/Firefox desktop
- [ ] Mode gelap perangkat tidak merusak warna tema
- [ ] prefers-reduced-motion berfungsi

## C. Performa
- [ ] Lighthouse mobile ≥ 85 (Performance), ≥ 95 (A11y, SEO, Best Practices)
- [ ] LCP < 2.5s (4G), CLS < 0.1, INP < 200ms
- [ ] 60fps pada CPU throttle 4×; tidak ada jank saat opening
- [ ] JS awal ≤ 180KB gzip; aset sesuai budget 07
- [ ] Lottie/3D/Pixi dimuat lazy
- [ ] Tab tidak aktif → animasi/partikel pause

## D. Keamanan
- [ ] RLS: client A tidak bisa baca/ubah undangan, tamu, ucapan client B (uji manual & otomatis)
- [ ] Tamu tidak bisa enumerasi tamu lain (kode acak 8+ char, rate limit)
- [ ] Semua input divalidasi Zod di server; output di-escape (cegah XSS pada ucapan/nama)
- [ ] Rate limit RSVP/ucapan/login; honeypot/captcha ringan
- [ ] Upload: validasi MIME, ukuran, strip EXIF, tolak SVG user
- [ ] Secret tidak bocor ke klien; webhook diverifikasi signature
- [ ] Header keamanan (CSP, X-Frame-Options untuk non-preview, HSTS)

## E. Aksesibilitas & SEO
- [ ] Kontras ≥ 4.5:1, fokus terlihat, label form, alt gambar
- [ ] Navigasi keyboard dashboard
- [ ] Meta/OG per undangan, preview WhatsApp benar (uji di WA sungguhan)
- [ ] `noindex` untuk undangan pribadi (opsional pengaturan privasi)
- [ ] robots/sitemap hanya untuk halaman marketing

## F. Data & operasional
- [ ] Backup DB harian, uji restore
- [ ] Sentry menangkap error; alert aktif
- [ ] Hapus undangan → hapus media & tamu (cascade)
- [ ] Log akses admin

## G. Uji manusia
- [ ] 3 orang non-teknis membuat undangan tanpa bantuan < 10 menit
- [ ] Kirim ke 5 HP berbeda (iOS/Android, low-end) lewat WhatsApp sungguhan
