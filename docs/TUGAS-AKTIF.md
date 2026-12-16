# TUGAS AKTIF — Hardening akhir (prarilis) — SELESAI

> Aturan: `CLAUDE.md` §3. Untuk tugas ini **pengujian penuh DIIZINKAN**.
> Selesai: commit, push, lapor jujur, **BERHENTI**. Jangan mengerjakan apa pun sesudahnya.

Folder: `D:/undangan digital resmi` (pakai kutip). Remote `wedlink-id/undangan-platform`, `main`.

## [x] 1 — Jalankan penuh
- `pnpm lint` exit 0 (1 warning lama `src/app/api/cron/cleanup-drafts/route.test.ts:77`).
- `pnpm typecheck` exit 0; `pnpm test` **765 lulus / 78 berkas**; `pnpm themes:check` **5 lulus**.
- `pnpm themes:mockups` **tidak dijalankan** (tema tidak diubah pada hardening ini; sumber tema
  sempat berubah setelah mockup terakhir — dicatat di `docs/RILIS.md` §4 untuk pemilik).
- E2E `--workers=2`: **703 lulus, 39 skipped, 0 gagal** (13,3 mnt, exit 0). Perbaikan dari run
  sebelumnya: env domain mock + forwarded host di `playwright.config.ts`, `RATE_LIMIT_REVIEW`,
  retry bentrok versi di `dashboard-frame.spec.ts`, `skipOpening` `theme-10c.spec.ts`.
- Build produksi env palsu lengkap (`ENV_STRICT=1 VERCEL_ENV=production`, https, Supabase palsu,
  service role palsu, `AUTH_SECRET` 48 char): **exit 0**. Kontrol negatif tanpa Supabase:
  **exit 1** dengan `Env tidak valid (produksi)` menyebut variabel Supabase yang kurang.

## [x] 2 — Lighthouse mobile (median 3×)
11 rute (beranda, `/design`, `/pricelist`, `/design/rose-garden`, 5 keluarga tema lewat
`/design/coba/[slug]`, undangan publik `/laras-bima` dan `/laras-bima/budi-x5`):
Performance **96–100** (semua ≥ 85), LCP undangan publik **0,67 & 1,06 dtk** (< 2,5 dtk),
CLS 0,000; A11y/BP/SEO 100 di halaman indeks (SEO 63–66 di pratinjau/undangan karena `noindex`).
Diukur sebelum tweak target sentuh aksesibilitas — dicatat di `docs/RILIS.md`.

## [x] 3 — Audit aksesibilitas ulang
Audit Playwright 23 rute × 2 viewport (390px & 1280px): **0 temuan** pada build final. Perbaikan:
target sentuh 44px (input/select/tombol/pill nav/admin/vendor, checkbox berlabel, tabel tamu
dengan scroll horizontal + tombol 44px, varian katalog, favorit/bandingkan, preview panel),
kontras badge & tautan (`text-[#be123c]`, `text-ink` tombol outline di kartu gradasi,
`text-muted` dipergelap), nav situs desktop.

## [x] 4 — Audit keamanan
- Semua **24 tabel** memiliki RLS aktif + policy; tabel baru Fase 19 (kuota, ledger, aktivasi,
  level, reward) dijaga. Migrasi baru `20261216090000_security_guards.sql` menambah penjaga
  kolom sensitif (profiles, invitations, vendors, orders) + mencabut insert order langsung oleh
  klien.
- Server action sensitif menulis lewat repository service role setelah cek sesi+kepemilikan
  (order baru, aktivasi vendor, domain kustom, `provider_ref` Midtrans, akun klien vendor).
- Rate limit ditambahkan untuk admin, program vendor, domain, riwayat versi, galeri, moderasi
  ucapan, tamu (tambah/kelola), review (env `RATE_LIMIT_REVIEW`), translate, aktivasi vendor.
- Tidak ada `SUPABASE_SERVICE_ROLE_KEY`/`service_role` di `.next/static`.
- Pemindaian riwayat git: tidak ada kunci produksi; hanya fixture tes `SB-Mid-server-uji…` /
  `rahasi…` (dummy, bukan kredensial asli).
- Header keamanan lengkap di `next.config.ts`; `/api/upload` wajib sesi, rate limit, whitelist
  MIME/ukuran, tolak SVG/GIF/HTML, sharp strip metadata.
- **Belum dieksekusi**: migrasi `20261215150000` & `20261216090000` serta
  `supabase/tests/rls.test.sql` (RLS-13..RLS-19) ke database nyata — Docker/Supabase lokal mati.

## [x] 5 — Checklist QA
Tabel hasil per butir (Lulus/Sebagian/Tidak terverifikasi/Perlu dikerjakan pemilik + bukti) ada
di `docs/10-CHECKLIST-QA.md` bagian "Hasil eksekusi — hardening akhir". Kelompok G ditandai
"Perlu dikerjakan pemilik". Catatan jujur: unggah video belum ada (A7 sebagian), kode tamu acak
4 karakter + prefix nama (D2 sebagian), rute `/tema/[kategori]` 185 kB (C4 sebagian), RLS SQL &
browser non-Chromium belum terverifikasi.

## [x] 6 — Dokumen rilis
`docs/DEPLOY-CHECKLIST.md` bagian 11 (migrasi baru, dampak keamanan, verifikasi build, tindakan
pemilik), `docs/PROGRESS.md` bagian hardening akhir, dan `docs/RILIS.md` (terbukti, hanya
terbukti lewat mock, belum terverifikasi, tindakan pemilik sebelum rilis).

## Aturan mengikat
- Dilarang `git add -A`, `git add .`, `git reset`, `git checkout --`, `git stash`, `git clean`,
  force push. Stage per berkas, periksa `git diff --stat`.
- Tidak menyentuh produksi (Supabase produksi, Vercel, domain, pembayaran asli).
- Jangan menampilkan nilai rahasia; sebut nama variabel saja.
- Jangan menandai lulus tanpa bukti; tulis "tidak terverifikasi" bila alatnya tidak ada.
