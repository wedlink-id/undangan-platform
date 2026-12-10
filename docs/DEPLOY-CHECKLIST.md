# DEPLOY-CHECKLIST — Rilis produksi (Fase 14)

Panduan langkah demi langkah untuk pemilik proyek. Urutannya penting: **Supabase dulu, Vercel
sesudahnya**, karena build produksi memvalidasi env (lihat `src/lib/env.ts` dan
`node scripts/check-env.mjs --production`).

Perkiraan waktu: 60–90 menit untuk rilis pertama.

---

## 0. Persiapan di komputer

```bash
pnpm install
pnpm lint && pnpm typecheck && pnpm test     # harus hijau sebelum deploy
pnpm env:check:prod                          # akan GAGAL dulu — itu benar, env belum ada
```

Siapkan:
- repo GitHub: `https://github.com/wedlink-id/undangan-platform`
- akun Supabase, Vercel, Resend, (opsional) Sentry & Upstash
- domain utama (mis. `undangandigital.id`)

---

## 1. Supabase produksi

1. Buat project baru: region **Southeast Asia (Singapore) `ap-southeast-1`**, simpan
   **database password** di tempat aman.
2. Catat dari *Project Settings → API*:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` → `SUPABASE_SERVICE_ROLE_KEY` (**jangan** dipakai di klien)
3. Jalankan migrasi (dari root repo, dengan `DATABASE_URL` produksi di env shell):

   ```bash
   pnpm db:push        # supabase db push — menjalankan semua file supabase/migrations
   ```

   Migrasi yang harus terlihat berurutan: `init_schema`, `rls_policies`, `rpc_functions`,
   `blocked_words`, `invitation_indexable`, `orders_manual_payment`, `themes_family`,
   `admin_panel`. Yang terakhir menambahkan `profiles.is_active`, tabel `plan_changes`,
   `admin_actions`, dan policy admin.
4. **Storage bucket**: migrasi `20260604090000_storage_buckets.sql` membuat keduanya
   otomatis saat `pnpm db:push`:
   - `public-media` — publik dibaca, tulis hanya `service_role` (8 MB, JPG/PNG/WebP/MP3).
   - `private-media` — privat, hanya `service_role` (5 MB, JPG/PNG/PDF). Bukti transfer
     dibuka lewat signed URL 5 menit yang dibuat server, tidak pernah URL publik.

   Verifikasi di *Storage → Buckets*: `public-media` bertanda **Public**, `private-media`
   **Private**. Bila bucket sudah dibuat manual sebelumnya, migrasi hanya memperbarui
   batas ukuran dan MIME-nya.
5. **Auth → URL Configuration**: Site URL `https://domainanda.com`,
   redirect `https://domainanda.com/auth/callback`.

---

## 2. Isi `plans` (harga final)

Harga dan fitur **bukan hardcode** — semuanya dibaca dari tabel `plans`.

1. Jalankan data awal produksi (plans + themes + kata terlarang, **tanpa akun**):

   ```bash
   DATABASE_URL='postgresql://...' pnpm db:seed:prod
   # atau: psql "$DATABASE_URL" -f supabase/seed.prod.sql
   ```

   > **Jangan** menjalankan `supabase/seed.dev.sql` di produksi. Berkas itu berisi akun
   > demo dengan kata sandi publik (`Rahasia123!`) dan sudah dijaga blok `do $$` yang
   > menolak koneksi non-lokal. Super admin pertama dibuat lewat `pnpm admin:create` (§3).
2. Verifikasi lewat panel admin: `/admin/paket` → empat kartu (Basic, Premium, Eksklusif,
   Luxury) dengan harga, harga coret, batas link tamu, kuota galeri, dan fitur.
3. Perubahan setelah ini tercatat otomatis di `plan_changes` (terlihat di halaman yang sama).

---

## 3. Akun super admin pertama

Panel admin dijaga di tiga lapis: layout (`requireRole`), setiap server action, dan RLS
(`is_super_admin()`).

Cara yang dianjurkan (kata sandi tidak pernah masuk repo/riwayat shell):

```bash
# butuh NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY di env
pnpm admin:create email-anda@domain.com
# → kata sandi diminta interaktif (minimal 12 karakter, tanpa echo)
```

Skrip ini membuat user `auth.users` (email langsung terverifikasi), memastikan baris
`profiles` ada, dan mengeset `role = 'super_admin'`. Ia menolak bila sudah ada super admin
kecuali dijalankan dengan `--force` dan Anda mengetik `ya`.

Alternatif manual bila lebih suka lewat dashboard:

1. Daftar akun biasa lewat `/register` (atau buat user di *Authentication → Users*).
2. Jadikan super admin di SQL Editor:

   ```sql
   update public.profiles
      set role = 'super_admin'
    where id = (select id from auth.users where email = 'email-anda@domain.com');
   ```

3. Masuk, buka `/admin`. Bila muncul 404/redirect ke dasbor, berarti `role` belum berubah.
4. Tambahkan kata terlarang awal: `/admin/kata-terlarang` → **Impor daftar** (sudah terisi
   dari `seed.prod.sql`; langkah ini hanya untuk menambah sendiri).

### 3b. Audit: pastikan TIDAK ADA akun demo di produksi

Akun `*.test` (kata sandi publik `Rahasia123!`) hanya boleh ada di database lokal. Setelah
migrasi dan seed, **jalankan query pemeriksaan ini di SQL Editor produksi**:

```sql
-- 1) Cek akun demo / domain .test yang tidak seharusnya ada di produksi.
select u.id, u.email, u.created_at, p.role
  from auth.users u
  left join public.profiles p on p.id = u.id
 where u.email ilike '%@undangan.test'
    or u.email ilike '%.test';

-- 2) Cek jumlah super admin (harus tepat 1 setelah admin:create).
select count(*) as super_admins from public.profiles where role = 'super_admin';

-- 3) Cek undangan/tamu sisa data demo (seharusnya 0 baris).
select count(*) as demo_invitations from public.invitations where slug in ('laras-bima', 'rina-dito');
```

Bila query (1) mengembalikan baris, hapus akunnya beserta datanya. `auth.users` punya
`on delete cascade` ke `profiles` → `invitations` → `guests`, jadi satu perintah cukup:

```sql
delete from auth.users
 where email ilike '%@undangan.test'
    or email ilike '%.test';
```

> Hati-hati: jalankan hanya bila query (1) benar-benar menampilkan akun demo. Jangan pernah
> menjalankan `delete` tanpa `where`.

Bila query (3) masih menemukan undangan demo, hapus barisnya (`delete from public.invitations
where slug in ('laras-bima','rina-dito');`) setelah akun demo dihapus.

### 3c. Uji integrasi terhadap Supabase nyata

Unit test (`pnpm test`) memakai klien tiruan. Untuk memverifikasi perilaku yang hanya
terlihat di database/storage sungguhan — bucket publik/privat, signed URL, auth user,
dan RLS profil — jalankan skrip integrasi terhadap proyek Supabase Anda (lokal atau cloud):

```bash
# isi .env.local dengan NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan
# SUPABASE_SERVICE_ROLE_KEY (lihat .env.example), lalu:
pnpm test:integration
# opsional: arahkan ke project lain tanpa mengubah .env.local
pnpm test:integration -- --base-url https://proyek-anda.supabase.co
```

Skrip memeriksa, lalu **membersihkan akun & berkas uji** yang dibuatnya:
1. koneksi REST API + tabel `plans` sudah terisi (migrasi + `seed.prod.sql` jalan);
2. bucket `public-media` (publik) dan `private-media` (privat) ada;
3. berkas publik bisa diunggah dan URL publiknya bisa dibuka;
4. berkas privat **tidak** bisa dibuka lewat URL publik, tetapi signed URL berumur
   pendek berfungsi (bukti bayar tanpa URL publik permanen);
5. Admin API membuat user, trigger `handle_new_user` membuat baris `profiles`, user bisa
   masuk dengan kata sandi, dan RLS membatasi user hanya membaca profilnya sendiri.

Bila Supabase belum dikonfigurasi, skrip berhenti dengan status 0 dan pesan **SKIP**
(bukan gagal). Bila ada pemeriksaan yang gagal, skrip keluar dengan status 1 dan
menyebut pemeriksaan mana yang bermasalah.

### 3d. Uji alur nyata (E2E) terhadap staging

Uji ini menjalankan aplikasi sungguhan (dev/prod server) melawan project staging, memakai
akun ber-timestamp dan menghapus datanya di akhir. **Jangan** arahkan ke project produksi.

```bash
# prasyarat: .env.local berisi URL + anon key + service role key project STAGING
pnpm dev                      # terminal 1
$env:E2E_STAGING="1"          # terminal 2 (PowerShell)
$env:E2E_BASE_URL="http://localhost:3000"
npx playwright test tests/e2e/staging-real.spec.ts --project=desktop-chromium --workers=1
```

9 skenario: registrasi + konfirmasi email, login, reset kata sandi, onboarding tanpa kata
sandi, unggah foto, magic link, order + bukti transfer, admin membuka signed URL lalu
menyetujui, isolasi tenant (client A tidak bisa membaca data client B) dan logout.

Prasyarat konfigurasi Supabase yang diperiksa uji ini:
- **Auth → Email**: "Confirm email" boleh aktif; uji mengonfirmasi akun lewat Admin API.
- **Auth → URL Configuration**: `Site URL` = URL aplikasi, dan `Redirect URLs` memuat
  `{APP_URL}/auth/callback`. Tanpa ini tautan pemulihan/magic link ditolak.
- **Email transaksional** (Resend + template Supabase) tidak diuji; uji memakai tautan yang
  dibuat Admin API. Untuk memeriksa pengiriman sungguhan, daftar dengan email nyata lalu
  lihat kotak masuk/spam, atau buka **Supabase → Auth → Users → … → Send magic link**.
- `AUTH_SECRET` wajib diisi (min. 32 karakter) untuk build/`next start` produksi; nilai kosong
  hanya aman untuk `next dev`.

---

## 4. Vercel

1. **Import repo** di Vercel → framework terdeteksi Next.js → root direktori repo.
2. **Region fungsi: `sin1` (Singapore)** — *Project Settings → Functions → Region*.
   Node 20 (default). Build command `pnpm build`, install `pnpm install --frozen-lockfile`.
3. **Environment Variables** (*Settings → Environment Variables*, scope Production):

   | Variabel | Wajib | Catatan |
   |---|---|---|
   | `NEXT_PUBLIC_APP_URL` | ya | `https://domainanda.com` — harus https |
   | `NEXT_PUBLIC_SUPABASE_URL` | ya | dari Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ya | dari Supabase |
   | `AUTH_SECRET` | ya | `openssl rand -base64 48`, minimal 32 karakter |
   | `SUPABASE_SERVICE_ROLE_KEY` | disarankan | hanya server |
   | `RESEND_API_KEY`, `RESEND_FROM` | opsional | email order; tanpa ini email masuk outbox |
   | `RATE_LIMIT_*` | opsional | batas rate limit |
   | `UPSTASH_REDIS_REST_URL/_TOKEN` | opsional | rate limit lintas instans |
   | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` | opsional | captcha Turnstile di form onboarding; aktif hanya bila **keduanya** diisi |
   | `CRON_SECRET` | disarankan | rahasia cron pembersihan draft 7 hari (`/api/cron/cleanup-drafts`) |
   | `SENTRY_DSN` | opsional | aktifkan pelaporan error |
   | `NEXT_PUBLIC_VERCEL_ANALYTICS` | opsional | `on` untuk analitik Vercel |
   | `NEXT_PUBLIC_PAYMENT_*` | ya | rekening tujuan & biaya admin |

4. **Deploy**. Build akan gagal dengan pesan jelas bila env kurang:

   ```
   Env tidak valid (produksi):
   - AUTH_SECRET: wajib di produksi, minimal 32 karakter …
   ```

5. Cek kesehatan: `https://domainanda.com/api/health` → `{"status":"ok", …}` dengan
   `dataLayer: "supabase"` (bukan `mock`).

---

## 5. Domain & HTTPS

1. Vercel → *Settings → Domains* → tambahkan `domainanda.com` dan `www`.
2. DNS di Cloudflare: `A 76.76.21.21` (root) dan `CNAME cname.vercel-dns.com` (www).
   **Proxy Cloudflare dimatikan (DNS only)** untuk domain undangan agar SSL tidak bentrok.
3. Tunggu status **Valid Configuration** + SSL aktif. HSTS dikirim otomatis oleh header
   keamanan aplikasi (`next.config.ts`).

---

## 6. Resend (email transaksional)

1. Buat akun Resend → **Add Domain** → tambahkan record DNS (SPF/DKIM) → verifikasi.
2. Buat API key (permission *Sending*).
3. Isi `RESEND_API_KEY` dan `RESEND_FROM` (mis. `Undangan Digital <no-reply@domainanda.com>`).
4. Uji: admin menyetujui satu pesanan di `/admin/pesanan` → email masuk ke pemilik order.
   Bila gagal, tombol **Kirim ulang email** tersedia per pesanan.
5. Tanpa kunci Resend, sistem **tidak** berpura-pura mengirim: email masuk outbox lokal dan
   admin melihat catatan itu.

---

## 6b. Cloudflare Turnstile (captcha opsional)

Form onboarding (`/design/buat/[slug]`) sudah dilindungi honeypot + rate limit per IP dan per
email, jadi captcha **tidak wajib**. Pasang Turnstile bila mulai ada spam pendaftaran.

1. Cloudflare Dashboard → **Turnstile** → *Add widget*:
   - hostname: domain produksi (tambahkan juga domain preview Vercel bila perlu)
   - widget mode: *Managed*
2. Salin **Site Key** → `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, **Secret Key** →
   `TURNSTILE_SECRET_KEY` (Environment Variables di Vercel, lalu redeploy).
3. Captcha aktif **hanya bila kedua kunci terisi**. Bila hanya satu yang ada, widget tidak
   dirender dan verifikasi server dilewati — tidak akan ada form yang mustahil dikirim.
4. Uji: buka `/design/buat/rose-garden`, widget Turnstile harus muncul di atas tombol kirim.
   Kirim form → undangan dibuat. Bila token gagal diverifikasi, muncul pesan
   "Verifikasi keamanan gagal" dan tidak ada akun yang dibuat.
5. Gagal jaringan saat verifikasi diperlakukan **gagal** (fail-closed), bukan lolos.

---

## 7. Uji alur produksi (wajib, ±15 menit)

1. `/` dan `/design` terbuka, gambar tema tampil, toggle bahasa & filter katalog jalan.
2. Register akun baru → wizard buat undangan (trial 3 hari) → cek tautan `/{slug}` bisa dibuka
   di HP.
3. Buat pesanan paket Basic → unggah bukti bayar → login super admin → `/admin/pesanan` →
   **Setujui** → undangan berstatus AKTIF, email keputusan terkirim (bila Resend aktif).
4. `/admin/paket` ubah harga → halaman `/pricelist` mengikuti + riwayat perubahan muncul.
5. `/admin/tema` sembunyikan satu tema → tema hilang dari `/design`; terbitkan lagi.
6. `/admin/kata-terlarang` tambah kata → kirim ucapan tamu yang memuat kata itu → ditahan.
7. Peran non-admin: login sebagai client, buka `/admin` → dialihkan ke `/configuration`
   (bukan menampilkan data admin).
8. `/admin/log` menampilkan aksi-aksi di atas dengan nama admin dan waktu.

---

## 8. Backup harian (Supabase)

- **Plan berbayar**: aktifkan *Database → Backups → Point-in-Time Recovery (PITR)*, retensi
  minimal 7 hari. Uji restore ke project staging setiap kuartal.
- **Plan gratis**: ekspor manual/terjadwal:
  - *Database → Backups* → **Download** harian (retensi 7 hari di Supabase).
  - Ekspor tabel penting via SQL Editor ke CSV setiap minggu:

    ```sql
    copy (select * from public.invitations) to stdout with (format csv, header true);
    ```

  - Simpan hasil ekspor di penyimpanan terpisah (Google Drive/R2) — **jangan** di repo.
- Simpan juga: `.env` produksi (di password manager), salinan `supabase/migrations`,
  dan daftar akun super admin.
- Restore: buat project baru → `psql "$DATABASE_URL" < dump.sql` → arahkan env Vercel ke
  project baru → deploy ulang.

---

## 9. Setelah rilis

- Pasang monitor uptime pada `/` dan `/api/health` (interval 5 menit).
- Nyalakan Sentry (`SENTRY_DSN`) dan cek dashboard setelah 24 jam pertama.
- Cek log Vercel untuk error 500; halaman error sudah rapi dan menyebut kode `digest`.
- Catat tanggal rilis + commit SHA di `docs/PROGRESS.md`.

---

## 10. Cron pembersihan draf (opsional tapi disarankan)

Akun yang dibuat lewat onboarding tanpa kata sandi bisa meninggalkan draf undangan
(`status = 'draft'`) yang tidak pernah diverifikasi. Endpoint `/api/cron/cleanup-drafts`
menghapus draf seperti itu setelah **7 hari** — hanya draf milik akun yang emailnya belum
terverifikasi; undangan trial/aktif dan draf milik akun terverifikasi tidak pernah disentuh.

1. Buat rahasia: `openssl rand -hex 32` → isi sebagai `CRON_SECRET` di Environment Variables
   Vercel (Production). **Tanpa `CRON_SECRET`, endpoint menolak semua permintaan (401)** —
   sengaja fail-closed agar salah konfigurasi tidak membuka penghapusan data.
2. Jadwal ada di `vercel.json`: `0 19 * * *` (02:00 WIB, saat trafik paling sepi).
   Vercel Cron mengirim `Authorization: Bearer $CRON_SECRET` otomatis.
3. Migrasi `20260603090000_purge_stale_drafts.sql` harus sudah jalan (bagian dari `pnpm db:push`).
   RPC `purge_stale_drafts` hanya boleh dieksekusi `service_role`.
4. Uji manual:

   ```bash
   curl -s -H "Authorization: Bearer $CRON_SECRET" \
     https://domainanda.com/api/cron/cleanup-drafts
   # {"ok":true,"before":"2026-06-03T12:00:00.000Z","deleted":0}
   ```

5. Cek **Vercel → Cron Jobs → Logs** tiap minggu. Setiap eksekusi menulis satu baris
   `[cron] cleanup-drafts before=… deleted=N`, dan kegagalan menulis `[cron] cleanup-drafts gagal: …`.
6. Bila memakai scheduler lain (EasyCron/UptimeRobot), arahkan ke URL yang sama dengan header
   Authorization yang sama — `vercel.json` boleh dihapus, endpoint tetap berfungsi.
