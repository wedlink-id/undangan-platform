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

---

## Hasil eksekusi — hardening akhir (2026-12-16)

Ringkasan lengkap ada di `docs/RILIS.md`. Status: **Lulus** (ada bukti otomatis di sesi ini),
**Sebagian** (sebagian kriteria belum terpenuhi), **Tidak terverifikasi** (alat/data tidak ada),
**Perlu dikerjakan pemilik** (uji manusia/operasional). Bukti otomatis utama: `pnpm lint` 0,
`pnpm typecheck` 0, `pnpm test` **765 lulus/78 berkas**, `pnpm themes:check` **5 lulus**,
e2e Playwright `--workers=2` (lihat `docs/PROGRESS.md` & `docs/RILIS.md`), build produksi env
palsu **sukses** dan kontrol negatif tanpa Supabase **gagal dengan pesan jelas**. Audit
aksesibilitas Playwright (23 rute × viewport 390 & 1280): **0 temuan** (target sentuh 44px,
label, alt, id ganda, kontras AA). Lighthouse mobile median 3× (11 rute): semua **Performance
≥ 96**, LCP undangan publik **0,67–1,06 dtk** (diukur sebelum penyesuaian target sentuh; lihat
`docs/RILIS.md` §4). Asersi RLS SQL (`supabase/tests/rls.test.sql`) **belum dijalankan** karena
Docker/Supabase lokal tidak aktif.

| Butir | Hasil | Bukti |
|---|---|---|
| A1 Daftar/masuk/keluar, peran benar | Lulus | e2e `auth`, `admin`, `vendor`; unit `auth.test.ts` |
| A2 Buat undangan, slug unik tervalidasi | Lulus | e2e `dashboard.spec.ts`; unit slug/draft |
| A3 Wizard 3 langkah & progress dasbor | Lulus | e2e `onboarding-assistant`, `onboarding-free`, `dashboard-frame`; unit `tour`/`assistant` |
| A4 Live preview real-time | Lulus | e2e `dashboard.spec.ts` (Autosave & live preview); unit `preview/message` |
| A5 Ganti tema → konten utuh | Lulus | e2e `display-options`/`editor`; unit `content/merge` |
| A6 Urutan & visibilitas section | Lulus | e2e `display-options`; unit `content/merge` |
| A7 Upload foto/musik/video sesuai kuota | Sebagian | foto & musik: `/api/upload` + `storage.test.ts`, kuota `plans/limits.test.ts`; **unggah video belum ada** |
| A8 Tamu: tambah, impor CSV, grup, salin link, WA | Lulus | e2e `guests`, `wa-queue`, `group-versions`; unit `guests`/`queue` |
| A9 Link personal nama tamu; kode salah → umum | Lulus | e2e `public-page`/`public-interactions`; unit `guests` |
| A10 RSVP 1×, batas pax, ucapan, moderasi | Lulus | e2e `public-interactions`; unit `limit-rules`, `moderation` |
| A11 Amplop digital salin rekening | Lulus (tinjauan kode + e2e tampil) | e2e `theme-10a` (`section-gift`), `dashboard-frame` (ringkasan BCA/GoPay); tombol salin ada di `interactions-wishes.tsx`, belum ada tes klik salin khusus |
| A12 .ics kalender, peta & petunjuk arah | Lulus (ICS) / belum diuji khusus (peta) | unit `date.test.ts` (ICS/Google Calendar); e2e `theme-10a` (tombol simpan kalender); tautan peta ditinjau kode |
| A13 Countdown zona waktu, teks setelah lewat | Lulus | unit `date.test.ts` (`countdownParts`, WITA/WIT); tema `events.tsx` |
| A14 Pembayaran sukses/gagal/kedaluwarsa/webhook idempoten | Lulus (mock/unit) | e2e `payments`; unit `midtrans`, `orders`, `pricing`, `webhook route.test.ts`; staging Supabase **tidak terverifikasi** |
| A15 Gating paket | Lulus | unit `plans/gating`, `plans/limits`; e2e `display-options`, `design-lock` |
| B1 16 section tampil/fallback | Lulus | `pnpm themes:check` (5 tes); e2e `theme-10a/b/c`, `theme-opening`, `theme-screenshots` |
| B2 Opening jalan, bisa skip, musik setelah klik | Lulus (Chromium) | e2e `theme-opening`; `skip-opening` diuji `theme-10*` |
| B3 Nama panjang 40+ karakter rapi | Lulus | e2e `theme-10a/b/c` (termasuk kasus nama panjang) |
| B4 Tanpa foto placeholder; galeri 1/2/10/20 | Lulus | e2e `theme-10c` (`beach-sunset` tanpa foto); unit `plans/limits` |
| B5 Tampilan 360/390/430, tablet, desktop | Lulus (Chromium) | e2e proyek `mobile-390` + `desktop-chromium`; cek overflow `theme-10*` |
| B6 Safari iOS, Chrome Android, Samsung Internet, desktop lain | Tidak terverifikasi | hanya Chromium Playwright tersedia di mesin ini |
| B7 Mode gelap perangkat tidak merusak | Tidak terverifikasi | tidak ada uji `prefers-color-scheme` di sesi ini |
| B8 prefers-reduced-motion | Lulus | CSS reduced-motion global + e2e `theme-opening`; tidak ada uji khusus `matchMedia` |
| C1 Lighthouse mobile ≥85 / A11y,SEO,BP ≥95 | Lulus (dengan catatan) | median 3×: Perf 96–100, A11y/BP 100, SEO 100 pada halaman indeks; SEO undangan/pratinjau 63–66 karena `noindex` (memang disengaja). Diukur sebelum tweak target sentuh |
| C2 LCP <2,5 dtk, CLS <0,1, INP <200ms | Lulus (LCP/CLS), INP tidak terukur | LCP 0,67–1,66 dtk; CLS 0,000; INP butuh lab/field data |
| C3 60fps CPU throttle 4× | Tidak terverifikasi | tidak ada profiling performa di sesi ini |
| C4 JS awal ≤180KB gzip | Sebagian | output build: First Load JS shared 103 kB; sebagian besar rute 103–179 kB, rute `/tema/[kategori]` 185 kB (sedikit di atas anggaran 180 KB) |
| C5 Lottie/3D/Pixi lazy | Lulus (tidak dipakai) | tidak ada dependensi Lottie/Pixi/3D di `package.json` tema |
| C6 Tab tidak aktif → animasi pause | Lulus (kode) | `src/themes/_core/motion/usePageVisibility.ts`; tidak ada tes otomatis khusus |
| D1 RLS client A vs B (undangan, tamu, ucapan) | Tidak terverifikasi | policy & tes SQL RLS-1..19 ada; **belum dieksekusi** (Docker/Supabase lokal mati) |
| D2 Tamu tidak bisa enumerasi (kode acak 8+, rate limit) | Sebagian | rate limit per kode ada (e2e `public-interactions` spam); **kode = nama + 4 karakter acak** (< 8 acak murni) → utang pemilik |
| D3 Validasi Zod server & escape XSS | Lulus | seluruh aksi `'use server'` memakai Zod (11 berkas); e2e `public-interactions` nama/ucapan; React escape |
| D4 Rate limit RSVP/ucapan/login + honeypot/captcha | Lulus | unit `rate-limit.test.ts`, `captcha/turnstile.test.ts`; e2e spam RSVP/ucapan; aksi baru diberi rate limit (domain, admin, etc.) |
| D5 Upload MIME/ukuran/EXIF/SVG ditolak | Lulus (tinjauan kode + unit) | `/api/upload`: sesi, rate limit 40/600 dtk, whitelist MIME, tolak SVG/GIF/HTML, sharp strip EXIF; unit `storage.test.ts`, `proof.test.ts`; belum ada e2e unggah khusus |
| D6 Secret tidak bocor ke klien; webhook signature | Lulus | grep `.next/static`: tidak ada `SUPABASE_SERVICE_ROLE_KEY`/`service_role`; webhook HMAC/konstanta waktu `midtrans.test.ts`, route test 401 |
| D7 Header keamanan CSP/XFO/HSTS | Lulus | `next.config.ts`: CSP, XFO SAMEORIGIN, nosniff, Referrer-Policy, Permissions-Policy, HSTS produksi, `poweredByHeader:false` |
| E1 Kontras ≥4.5, fokus, label, alt | Lulus | audit Playwright 23 rute × 390px = 0 temuan; perbaikan kontras badge/tombol & target sentuh 44px (desktop 1280 diuji ulang) |
| E2 Navigasi keyboard dashboard | Tidak terverifikasi | fokus terlihat via `focus-visible` & urutan DOM wajar; belum ada uji tab-order manual |
| E3 Meta/OG per undangan; preview WhatsApp | Sebagian | unit `seo/metadata`, `seo/seo.test.ts`; preview WhatsApp sungguhan **perlu dikerjakan pemilik** |
| E4 noindex undangan pribadi | Lulus | e2e `seo.spec.ts`, `private-guests` |
| E5 robots/sitemap hanya marketing | Lulus | e2e `seo.spec.ts` |
| F1 Backup DB harian & uji restore | Perlu dikerjakan pemilik | prosedur ada di `docs/DEPLOY-CHECKLIST.md` §8; belum dijalankan |
| F2 Sentry menangkap error; alert | Perlu dikerjakan pemilik | integrasi ada; DSN/alert belum dipasang di sesi ini |
| F3 Hapus undangan → cascade media & tamu | Lulus (kode) | migrasi `20260210090000_init_schema.sql`: FK `invitation_id ... on delete cascade` (media, guests, wishes, dll.) |
| F4 Log akses admin | Lulus | `admin_actions` + e2e `admin.spec.ts`; program vendor mencatat `vendor.*` |
| G1 3 orang non-teknis < 10 menit | Perlu dikerjakan pemilik | uji manusia kelompok G |
| G2 Kirim ke 5 HP berbeda lewat WhatsApp sungguhan | Perlu dikerjakan pemilik | uji manusia kelompok G |
