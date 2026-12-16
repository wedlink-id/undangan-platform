# RILIS — Status Hardening Akhir (2026-12-16)

Dokumen ini menjawab satu pertanyaan: **apa yang sudah benar-benar terbukti, apa yang hanya
terbukti di mock, dan apa yang wajib dikerjakan pemilik sebelum rilis.** Tabel QA per butir
ada di `docs/10-CHECKLIST-QA.md` (bagian "Hasil eksekusi — hardening akhir").

Tidak ada layanan produksi (Supabase produksi, Vercel, domain, Midtrans asli) yang disentuh
dalam sesi ini.

---

## 1. Ringkasan hasil gate

| Gate | Hasil | Catatan |
|---|---|---|
| `pnpm lint` | Lulus (exit 0) | 1 warning lama `src/app/api/cron/cleanup-drafts/route.test.ts:77` (`no-console`) |
| `pnpm typecheck` | Lulus (exit 0) | |
| `pnpm test` | **765 lulus / 78 berkas** | termasuk tes baru `ensureProfile` & guard repo |
| `pnpm themes:check` | **5 lulus** | Cek aset & budget bundle tema |
| `pnpm themes:mockups` | **Tidak dijalankan** | Tema tidak diubah pada hardening ini (lihat §5) |
| E2E Playwright `--workers=2` | **703 lulus, 39 skipped, 0 gagal** | 2 proyek (mobile 390 + desktop Chromium), 13,3 mnt, exit 0; log lokal `tmp/e2e-final3.log` (tidak di-commit) |
| Build produksi (env palsu lengkap) | **Sukses** (exit 0) | `ENV_STRICT=1 VERCEL_ENV=production` + URL https, Supabase palsu, service role palsu, `AUTH_SECRET` 48 char |
| Kontrol negatif build tanpa Supabase | **Gagal sesuai harapan** (exit 1) | Pesan: `Env tidak valid (produksi):` menyebut `NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY` dan `SUPABASE_SERVICE_ROLE_KEY` |
| Lighthouse mobile (median 3×, 11 rute) | **Semua target terpenuhi** | Performance 96–100; A11y/BP/SEO 100 pada halaman indeks; LCP undangan publik 0,67–1,06 dtk |
| Audit aksesibilitas Playwright | **0 temuan** di 23 rute | Viewport 390px dan 1280px, dijalankan ulang pada build final; target sentuh 44px, label, alt, id ganda, kontras AA |

### 1.1 Lighthouse mobile (median 3 run, Chromium Playwright)

| Rute | Performance | LCP | TBT | Catatan |
|---|---|---|---|---|
| `/` | 100 | 1,36 dtk | 83 ms | A11y/BP/SEO 100 |
| `/design` | 99 | 1,21 dtk | 109 ms | A11y/BP/SEO 100 |
| `/pricelist` | 99 | 1,21 dtk | 69 ms | A11y/BP/SEO 100 |
| `/design/rose-garden` | 99 | 1,66 dtk | 75 ms | Halaman detail tema (SEO 100) |
| `/design/coba/minimal-mono` | 96 | 1,06 dtk | 132 ms | Keluarga minimal-editorial; SEO 63 karena `noindex` pratinjau |
| `/design/coba/rose-garden` | 98 | 1,06 dtk | 91 ms | Keluarga garden-romance |
| `/design/coba/islami-geometric` | 96 | 1,06 dtk | 135 ms | Keluarga geometric-sacred |
| `/design/coba/javanese-batik` | 97 | 1,06 dtk | 104 ms | Keluarga javanese-heritage |
| `/design/coba/starry-night` | 98 | 1,06 dtk | 89 ms | Keluarga celestial-night |
| `/laras-bima` | 99 | 0,67 dtk | 45 ms | Undangan publik (SEO 66 karena `noindex`) |
| `/laras-bima/budi-x5` | 99 | 1,06 dtk | 44 ms | Undangan publik + kode tamu |

**Catatan kejujuran:** pengukuran Lighthouse dilakukan sebelum penyesuaian target sentuh/kontras
aksesibilitas (perubahan hanya menambah tinggi kontrol & menggelapkan teks badge, tanpa menambah
JS berarti). Angka final setelah perubahan tersebut belum diukur ulang.

---

## 2. Yang terbukti otomatis (bukan mock)

- Logika domain, validasi, perhitungan harga/pajak order, signature webhook Midtrans, ICS/kalender,
  countdown/zona waktu, gating & kuota paket, rate limit, captcha/Turnstile, keamanan util —
  unit test (`pnpm test`, 765 tes).
- Kontrak tema: semua tema memuat asetnya dan berada di bawah budget bundle (`pnpm themes:check`).
- Alur UI end-to-end di **repository mock** (lihat §3 untuk batasnya) di dua viewport.
- Build produksi dengan validasi env ketat gagal-closed saat variabel wajib hilang.
- Tidak ada `SUPABASE_SERVICE_ROLE_KEY` / string `service_role` di bundel klien (`.next/static`).
- Header keamanan ada di konfigurasi Next (`CSP`, `X-Frame-Options: SAMEORIGIN`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS produksi,
  `poweredByHeader: false`).
- `/api/upload`: wajib sesi, rate limit 40/600 dtk, whitelist MIME/ukuran, menolak SVG/GIF/HTML,
  diproses ulang dengan sharp (strip metadata), storage Supabase wajib di produksi.
- Riwayat git: tidak ditemukan kunci produksi. Satu-satunya kemiripan pola adalah fixture tes
  `SB-Mid-server-uji-we…` dan `SB-Mid-server-rahasi…` di dua berkas tes (bukan kredensial asli,
  sudah ditulis sebagai string dummy sejak commit `cda4d86`).
- Audit aksesibilitas otomatis 23 rute × 2 viewport: 0 temuan.

---

## 3. Yang hanya terbukti lewat mock / repository in-memory

Semua e2e program vendor, pembayaran manual, aktivasi paket, domain kustom, dan alur lain
berjalan dengan **repository mock** (`ALLOW_MOCK` / tanpa env Supabase), kecuali disebut lain:

- Aktivasi vendor (kuota bundel → poin → bayar sisa → persetujuan admin) diuji e2e terhadap mock.
- Domain kustom memakai adapter domain `mock` (`DOMAIN_PROVIDER=mock`) dan header
  `x-forwarded-host` dari localhost.
- Webhook Midtrans diuji dengan unit/route test bertanda tangan palsu; belum ada transaksi asli.
- Pengiriman email memakai outbox/log lokal (Resend tidak dikonfigurasi).
- Rate limit memakai adapter in-memory bila Upstash tidak dikonfigurasi.
- Terjemahan otomatis nonaktif tanpa kredensial (`TRANSLATE_PROVIDER`/`TRANSLATE_API_KEY`).

E2E terhadap Supabase staging (`tests/e2e/staging-real.spec.ts`) **tidak dijalankan** di sesi
ini (butuh `.env.local` staging dan database aktif).

---

## 4. Belum terverifikasi / utang teknis

1. **Migrasi & RLS belum dieksekusi ke database nyata.** Docker Desktop/Supabase lokal tidak
   aktif di mesin ini (`supabase status` → not linked), sehingga:
   - `supabase/migrations/20261215150000_vendor_program_guard.sql` dan
     `20261216090000_security_guards.sql` belum diterapkan ke staging;
   - `supabase/tests/rls.test.sql` (termasuk RLS-13 s/d RLS-19 baru) belum dijalankan.
2. **Browser & perangkat:** pengujian hanya Chromium (Playwright). Safari iOS, Chrome Android,
   Samsung Internet, Firefox/Edge desktop, mode gelap perangkat, dan uji keyboard manual belum.
3. **Performa lanjutan:** INP lapangan, profiling 60fps dengan CPU throttle 4×, dan Lighthouse
   ulang setelah tweak aksesibilitas belum diukur.
4. **Operasional:** backup harian Supabase + uji restore, Sentry/alert, uptime monitor belum
   dipasang/diuji.
5. **Fitur:** unggahan video belum didukung (baru foto & musik); halaman pratinjau/undangan
   sengaja `noindex` sehingga skor SEO Lighthouse 63–66 (bukan kegagalan).
6. **Kode tamu:** kode default adalah potongan nama + 4 karakter acak (total ±10 karakter,
   ruang acak 32⁴), belum 8+ karakter acak murni seperti bunyi checklist QA D2. Rate limit per
   kode sudah ada. Perlu keputusan pemilik apakah akan diperpanjang (mengubah tautan tamu lama).
7. **Mockup tema:** `public/themes/*/mockups` dibuat 8 Des 2026, sedangkan sumber tema berubah
   setelahnya (commit `a0aec90`, 15 Des 2026). Tidak dibuat ulang karena tema tidak diubah pada
   hardening ini.
8. **Race uji paralel sudah diperbaiki:** `dashboard-frame.spec.ts` (bilah bawah) sempat
   bentrok versi karena dua proyek paralel menyunting undangan seed yang sama; uji kini
   memuat ulang & mencoba lagi, dan run e2e final (703 lulus) hijau. Aplikasi tetap menolak
   simpan basi (perilaku benar).

---

## 5. Tindakan pemilik sebelum rilis (urutan disarankan)

1. Hidupkan Supabase staging, lalu terapkan migrasi:
   `20261215150000_vendor_program_guard.sql` dan `20261216090000_security_guards.sql`
   (`pnpm db:push` / `supabase db push`).
2. Jalankan asersi RLS ke database staging:
   `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls.test.sql` — harus tanpa error.
3. Jalankan `pnpm test:integration` dan `tests/e2e/staging-real.spec.ts` terhadap staging
   (bukan produksi) untuk membuktikan alur nyata: aktivasi vendor, kuota, poin, domain, order.
4. Terapkan migrasi yang sama ke produksi setelah staging hijau, lalu deploy.
5. Pastikan env produksi (Vercel) lengkap: `NEXT_PUBLIC_APP_URL` https, Supabase URL/anon/service
   role (service role **hanya server**), `AUTH_SECRET` ≥ 32 karakter, `ALLOW_MOCK` kosong/tidak
   ada; opsional `RESEND_API_KEY`+`RESEND_FROM`, `MIDTRANS_SERVER_KEY`, `UPSTASH_*`,
   `SENTRY_DSN`, `VERCEL_API_TOKEN`+`VERCEL_PROJECT_ID` (domain kustom),
   `TRANSLATE_PROVIDER`+`TRANSLATE_API_KEY`, `CRON_SECRET`.
6. Aktifkan backup harian Supabase + uji restore ke staging, Sentry + alert, monitor uptime
   `/` dan `/api/health`.
7. Uji manusia kelompok G (`docs/10-CHECKLIST-QA.md`): 3 orang non-teknis membuat undangan
   < 10 menit; kirim ke 5 HP berbeda via WhatsApp sungguhan; uji Safari/Samsung/desktop lain.
8. Putuskan utang kode tamu acak 8+ karakter dan apakah mockup tema perlu dibuat ulang
   (`pnpm themes:mockups`).
9. Hapus/matikan akses staging sementara yang tidak diperlukan; jangan pernah menaruh
   `SUPABASE_SERVICE_ROLE_KEY` di variabel `NEXT_PUBLIC_*` atau berkas klien.
