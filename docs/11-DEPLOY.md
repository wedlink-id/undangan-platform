# 11 — Deploy, Domain, Pembayaran, Operasional

> **Panduan langkah demi langkah terbaru (Fase 14): `docs/DEPLOY-CHECKLIST.md`** — berisi urutan
> Supabase → plans → super admin → Vercel (region `sin1`) → domain → Resend → uji alur → backup.

## 1. Lingkungan
| Env | Tujuan | Hosting |
|---|---|---|
| local | Pengembangan | `pnpm dev` + Supabase CLI (`supabase start`) |
| preview | Tiap PR | Vercel Preview + Supabase branch/proyek staging |
| production | Live | Vercel Production + Supabase Production |

## 2. Langkah deploy pertama
1. **GitHub**: push repo, proteksi branch `main`, CI (lint, typecheck, test).
2. **Supabase**: buat proyek (region Singapore `ap-southeast-1`), jalankan migrasi `supabase db push`, aktifkan RLS, buat bucket (`public-media`, `private-media`), atur Auth (Google OAuth, URL redirect).
3. **Vercel**: import repo, isi semua env dari `.env.example`, region fungsi **sin1**, Node 20.
   Jalankan `pnpm env:check:prod` dengan env produksi di shell sebelum deploy pertama; build
   produksi juga memvalidasi env dan gagal dengan pesan yang menyebut variabel yang kurang
   (`src/lib/env.ts`). Variabel wajib: `NEXT_PUBLIC_APP_URL` (https), 
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `AUTH_SECRET` (≥32 karakter).
4. **Upstash Redis**: buat DB, isi token (rate limit).
5. **Resend**: verifikasi domain pengirim.
6. **Midtrans**: mode Sandbox dulu → URL webhook `https://domain/api/webhooks/midtrans`; setelah lulus uji → Production.
7. **Sentry**: pasang DSN, upload sourcemap.
8. **Domain utama**: tambahkan di Vercel, DNS via Cloudflare (proxy dimatikan untuk subdomain undangan bila bermasalah dengan SSL).

## 3. URL undangan
- Default: `https://domainanda.com/{slug}/{kode}`.
- Subdomain opsional: `{slug}.domainanda.com` (wildcard domain di Vercel + middleware rewrite).
- Domain kustom client (`namakalian.com`): tambah lewat **Vercel Domains API** (`POST /v10/projects/{id}/domains`), tampilkan instruksi DNS (CNAME `cname.vercel-dns.com` / A `76.76.21.21`), cek verifikasi berkala, middleware memetakan `host` → `invitations.custom_domain`.

## 4. Pembayaran & harga (konfigurasi, bukan hardcode)
Simpan di tabel `plans`/config; contoh referensi pasar (dari riset our-wedding.link, **sesuaikan harga Anda sendiri**): Basic ±Rp50rb, Premium ±Rp110rb, Eksklusif ±Rp180rb, Luxury ±Rp280rb, biaya admin otomatis Rp5.500. Strategi: harga coret + diskon, trial 3 hari, "bayar sekali aktif selamanya", naik paket kapan saja (bayar selisih), kupon & afiliasi untuk reseller.

## 4b. Panel admin (Fase 14)

- Semua halaman `/admin` dijaga `requireRole(['super_admin'])` di layout, diperiksa ulang di
  setiap server action, dan dilindungi RLS (`public.is_super_admin()`) untuk `themes`, `plans`,
  `profiles`, `blocked_words`, `invitations`, `plan_changes`, `admin_actions`.
- Isi: Ringkasan (undangan aktif, pendapatan disetujui, pesanan menunggu, tema terpopuler,
  grafik 30 hari), Tema (terbit/tier/badge/urutan/pemakaian), Paket (harga, coret, kuota, fitur +
  riwayat), Pesanan (filter, cari, ekspor CSV, kirim ulang email), Pengguna & undangan
  (nonaktifkan akun, pindah kepemilikan, duplikat, hapus dengan konfirmasi slug), Kata terlarang,
  Ulasan, dan Log aksi.
- Akun super admin pertama dibuat dengan `update public.profiles set role = 'super_admin' where id
  = (select id from auth.users where email = '…');`.

## 4c. Header keamanan & error

- `next.config.ts` memasang CSP (script/style `'self'` + inline, `frame-ancestors 'self'`),
  `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, dan HSTS
  (produksi). Iframe pratinjau internal tetap bekerja; embed pihak ketiga diblokir.
- Halaman `404`, `error` (runtime), dan `global-error` sudah rapi; error dilaporkan ke Sentry
  bila `SENTRY_DSN` diisi (`src/lib/monitoring/sentry.ts`).
- Uptime monitor: `GET /api/health` → `{ status: "ok", dataLayer, email, monitoring }`.

## 5. Pemantauan
- Vercel Analytics + Speed Insights, Sentry, log Supabase.
- Uptime (BetterStack/UptimeRobot) pada `/` dan undangan contoh.
- Alert: error rate, webhook gagal, kuota storage > 80%.
- Dasbor admin: undangan aktif, omzet, tema terpopuler.

## 6. Backup & pemulihan
Backup harian Supabase (PITR bila tersedia), ekspor mingguan ke R2. Uji restore tiap kuartal.
Kebijakan retensi: undangan aktif selamanya; data tamu bisa dihapus atas permintaan.
Langkah teknis (PITR, ekspor CSV via SQL, restore ke project staging, apa saja yang ikut
disimpan) ada di `docs/DEPLOY-CHECKLIST.md` bagian 8.

## 7. Skalabilitas
- Halaman undangan: ISR/edge cache; data dinamis (ucapan, RSVP) via fetch klien.
- Aset di CDN; gambar lewat `next/image`.
- Lonjakan trafik (blast WA ke ribuan tamu): cache + rate limit; uji beban k6 (500 rps halaman undangan).

## 8. Legal & bisnis
Syarat & Ketentuan, Kebijakan Privasi (UU PDP), kontak support/WhatsApp, lisensi font/musik/ilustrasi komersial, pencatatan pajak sesuai bentuk usaha. Jika menjual ke client: siapkan kontrak singkat (masa aktif, hak edit, hapus data) dan SOP onboarding.

## 9. Rilis tema baru (SOP)
Buat tema → QA (docs/10 bagian B) → set `is_published=false` → uji di undangan staging → publish di admin → umumkan badge "Baru rilis" (30 hari).

## 10. Roadmap
- **M1 (2–3 minggu)**: Fase 0–4, 3 tema, link personal.
- **M2**: Dashboard + tamu + katalog + pembayaran, 10 tema.
- **M3**: Admin/reseller, QR check-in, domain kustom, 20+ tema.
- **M4+**: photobooth AI, reveal date, tema custom editor visual, white-label.
