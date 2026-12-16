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

### 0b. Berkas env terpisah untuk produksi (jangan menimpa `.env.local`)

Semua skrip deploy menerima `--env-file <berkas>` atau variabel `ENV_FILE`, jadi kunci
produksi disimpan di berkas sendiri dan **tidak pernah** menimpa kunci staging:

| Berkas | Isi | Masuk git? |
|---|---|---|
| `.env.local` | staging / pengembangan (default semua skrip) | tidak |
| `.env.production.local` | kunci **produksi** + `DEPLOY_ENV=production` | tidak (`.gitignore`) |
| `.env.example` | daftar nama variabel tanpa nilai | ya |

```bash
# salin daftar variabel, lalu isi nilai produksi
cp .env.example .env.production.local
#   DEPLOY_ENV=production
#   DEPLOY_PROJECT_NAME=Nama Proyek Supabase Anda   ← frasa konfirmasi
#   NEXT_PUBLIC_APP_URL=https://domainanda.com
#   DATABASE_URL=postgresql://postgres.<ref>:<password>@...pooler.supabase.com:5432/postgres

pnpm env:check:prod --env-file .env.production.local
```

Aturan keamanan yang sudah tertanam di skrip:

- Target yang terdeteksi **produksi** (`DEPLOY_ENV=production`, atau nama berkas memuat
  `production`/`prod`) mewajibkan Anda **mengetik nama proyek** persis (`DEPLOY_PROJECT_NAME`)
  sebelum migrasi/seed dijalankan. Di terminal non-interaktif (CI/pipe) skrip langsung menolak.
- `pnpm db:seed:dev` (akun demo dengan kata sandi publik) **ditolak** bila target produksi.
- `tests/e2e/staging-real.spec.ts` menolak berjalan bila berkas env menandai produksi atau bila
  `E2E_BASE_URL` bukan localhost tanpa `E2E_ALLOW_NONLOCAL=1`.
- Nilai kunci tidak pernah dicetak: ringkasan target hanya menampilkan host aplikasi, project ref,
  dan host database.

Siapkan:
- repo GitHub: `https://github.com/wedlink-id/undangan-platform`
- akun Supabase, Vercel, Resend, (opsional) Sentry & Upstash
- domain utama (mis. `undangandigital.id`)

### 0c. Verifikasi build produksi SEBELUM deploy (±5 menit, tanpa menyentuh produksi)

Build lokal dengan berkas env produksi **palsu** untuk memastikan konfigurasi lengkap:

```bash
# 1) Salin contoh, isi nilai dummy yang lolos aturan (https + 32 karakter)
cp .env.production.local .env.dummy.local
#   NEXT_PUBLIC_APP_URL=https://domainanda.com
#   NEXT_PUBLIC_SUPABASE_URL=https://contoh.supabase.co
#   NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy-anon
#   SUPABASE_SERVICE_ROLE_KEY=dummy-service
#   AUTH_SECRET=<32+ karakter acak>
#   ALLOW_MOCK (harus kosong)

# 2) Pemeriksaan env + build produksi
pnpm env:check:prod --env-file .env.dummy.local
NEXT_PUBLIC_APP_URL=https://domainanda.com \
  NEXT_PUBLIC_SUPABASE_URL=https://contoh.supabase.co \
  NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy-anon \
  SUPABASE_SERVICE_ROLE_KEY=dummy-service \
  AUTH_SECRET=dummy-secret-minimal-32-karakter-ok \
  ENV_STRICT=1 pnpm build

# 3) Kontrol negatif: tanpa Supabase, build HARUS gagal dengan pesan jelas
NEXT_PUBLIC_APP_URL=https://domainanda.com AUTH_SECRET=dummy-secret-minimal-32-karakter-ok \
  ENV_STRICT=1 pnpm build      # → "Env tidak valid (produksi): NEXT_PUBLIC_SUPABASE_URL …"
```

Lalu jalankan server lokal dengan env produksi palsu dan periksa endpoint:

```bash
NEXT_PUBLIC_APP_URL=https://domainanda.com … pnpm start
curl -s localhost:3000/api/health                     # dataLayer "supabase", bukan "mock"
curl -s -o /dev/null -w '%{http_code}\n' localhost:3000/api/cron/cleanup-drafts   # 401
curl -s localhost:3000/robots.txt | head -5           # memuat https://domainanda.com
curl -s localhost:3000/sitemap.xml | head -3          # URL absolut domain produksi
```

Hapus `.env.dummy.local` setelah selesai. Berkas itu hanya untuk uji build.

---

## 1. Supabase produksi

1. Buat project baru: region **Southeast Asia (Singapore) `ap-southeast-1`**, simpan
   **database password** di tempat aman.
2. Catat dari *Project Settings → API*:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` → `SUPABASE_SERVICE_ROLE_KEY` (**jangan** dipakai di klien)
3. Jalankan migrasi (dari root repo, membaca `DATABASE_URL` produksi dari berkas env terpisah):

   ```bash
   pnpm db:push --env-file .env.production.local
   # setara: ENV_FILE=.env.production.local pnpm db:push
   ```

   `pnpm db:push` menjalankan `supabase db push --remote=<DATABASE_URL>` untuk semua berkas
   `supabase/migrations` dan menampilkan target lebih dulu (tanpa membocorkan kredensial).

   **DATABASE_URL hanya untuk migrasi/seed**, bukan untuk aplikasi:
   - Pakai **Session pooler, port 5432** (bukan transaction pooler 5433). Migrasi butuh sesi
     panjang untuk DDL. Ambil di *Project Settings → Database → Connection string → Session
     pooler*.
   - Aplikasi memakai `@supabase/supabase-js` lewat **HTTPS (PostgREST/Storage/Auth)**, jadi
     **tidak ada koneksi Postgres langsung** dan `DATABASE_URL` **tidak perlu dipasang di
     Vercel**. Hanya `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan
     `SUPABASE_SERVICE_ROLE_KEY` yang dibutuhkan di sana. Jangan pernah menaruh
     `DATABASE_URL` di environment Vercel (tidak dipakai, menambah risiko bocor).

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
---

## 1b. Supabase Auth produksi (wajib)

1. **Auth → URL Configuration**
   - *Site URL*: `https://domainanda.com` (domain produksi, tanpa garis miring di akhir).
   - *Redirect URLs* — tambahkan **semua** yang dipakai:
     - `https://domainanda.com/auth/callback`
     - `https://www.domainanda.com/auth/callback` (bila `www` dipakai)
     - `https://*-<tim>.vercel.app/auth/callback` (preview deployment; hanya bila memang
       diperlukan untuk uji coba)
   - Tanpa ini, tautan konfirmasi, pemulihan kata sandi, dan magic link akan ditolak
     (“redirect_uri not allowed”). Aplikasi selalu mengarahkan tautan email ke
     `/auth/callback` dan menerima `?code=` (PKCE) maupun `?token_hash=&type=` (OTP).
2. **Auth → Providers → Email**
   - Aktifkan *Confirm email* agar akun baru terverifikasi. Onboarding tanpa kata sandi tetap
     bisa membuat draf `trial`; draf milik akun belum terverifikasi dihapus setelah 7 hari
     oleh cron (§10).
   - *Minimum password length* minimal 12 (skrip `admin:create` sudah menolak < 12).
3. **Auth → Emails → SMTP Settings** (kirim email lewat Resend, bukan SMTP bawaan Supabase)
   | Kolom | Nilai |
   |---|---|
   | Host | `smtp.resend.com` |
   | Port | `465` (SSL) atau `587` (STARTTLS) |
   | Username | `resend` |
   | Password | API key Resend dengan izin *Sending* |
   | Sender email | `no-reply@domainanda.com` (domain **sudah terverifikasi** di Resend) |
   | Sender name | `Undangan Digital` |

   Isi juga `RESEND_API_KEY` + `RESEND_FROM` di Vercel (§4) untuk email pesanan dari aplikasi.
   Keduanya jalur terpisah: SMTP dipakai Supabase Auth, REST API dipakai aplikasi.
4. **Auth → Emails → Templates** — tulis ulang ke bahasa Indonesia, jangan biarkan teks bawaan
   berbahasa Inggris. Ganti juga subjeknya.
   - *Confirm signup* — subjek: `Konfirmasi email undangan digital Anda`.
     Isi: `Halo, terima kasih sudah mendaftar. Klik tautan berikut untuk mengaktifkan akun
     Anda: {{ .ConfirmationURL }}. Tautan berlaku 24 jam. Abaikan email ini bila Anda tidak
     merasa mendaftar.`
   - *Magic Link* — subjek: `Tautan masuk ke akun undangan digital`.
     Isi: `Klik tautan berikut untuk masuk tanpa kata sandi: {{ .ConfirmationURL }}. Jangan
     bagikan tautan ini — siapa pun yang memegangnya bisa masuk ke akun Anda.`
   - *Reset password* — subjek: `Atur ulang kata sandi akun undangan digital`.
     Isi: `Kami menerima permintaan mengatur ulang kata sandi. Klik {{ .ConfirmationURL }}
     untuk membuat kata sandi baru. Bila bukan Anda, abaikan email ini.`
   - *Change email address* — subjek: `Konfirmasi perubahan email`.
   - Tautan wajib memakai `{{ .ConfirmationURL }}` (bukan `{{ .Token }}`) agar callback
     aplikasi yang menukar sesi.
5. **Uji**: daftar lewat `/register` dengan email nyata → email konfirmasi masuk (cek juga
   folder spam) → tautan membuka `/auth/callback` dan sesi aktif. Ulangi untuk *lupa kata
   sandi* di `/lupa-kata-sandi`.

---

## 2. Isi `plans` (harga final)

Harga dan fitur **bukan hardcode** — semuanya dibaca dari tabel `plans`.

1. Jalankan data awal produksi (plans + themes + kata terlarang, **tanpa akun**):

   ```bash
   pnpm db:seed:prod --env-file .env.production.local
   # lihat target dulu tanpa menyentuh database:
   pnpm db:seed:prod --env-file .env.production.local --dry-run
   ```

   Skrip menampilkan target (host aplikasi, project ref, host database) lalu — karena target
   terdeteksi produksi — meminta Anda **mengetik nama proyek** (`DEPLOY_PROJECT_NAME`). Setelah
   cocok, SQL dijalankan lewat `supabase db push --include-seed` dengan workdir sementara yang
   hanya memuat `seed.prod.sql`, jadi **tidak perlu `psql` terpasang** di Windows.

   > **Jangan** menjalankan `supabase/seed.dev.sql` di produksi. Berkas itu berisi akun
   > demo dengan kata sandi publik (`Rahasia123!`) dan sudah dijaga blok `do $$` yang
   > menolak koneksi non-lokal; `pnpm db:seed:dev` juga menolaknya lebih dulu bila target
   > produksi. Super admin pertama dibuat lewat `pnpm admin:create` (§3).

   Supabase CLI mencatat seed yang sudah dijalankan di tabel `supabase_migrations.seed_files`.
   Karena itu seed yang sama tidak dijalankan dua kali (aman, tapi juga berarti perubahan pada
   `seed.prod.sql` setelahnya tidak otomatis diterapkan). Ubah harga/fitur lewat `/admin/paket`.
2. Verifikasi lewat panel admin: `/admin/paket` → empat kartu (Basic, Premium, Eksklusif,
   Luxury) dengan harga, harga coret, batas link tamu, kuota galeri, dan fitur.
3. Perubahan setelah ini tercatat otomatis di `plan_changes` (terlihat di halaman yang sama).

---

## 3. Akun super admin pertama

Panel admin dijaga di tiga lapis: layout (`requireRole`), setiap server action, dan RLS
(`is_super_admin()`).

Cara yang dianjurkan (kata sandi tidak pernah masuk repo/riwayat shell):

```bash
# membaca NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY dari berkas produksi
pnpm admin:create email-anda@domain.com --env-file .env.production.local
# → target ditampilkan, nama proyek dikonfirmasi, kata sandi diminta interaktif
#   (minimal 12 karakter, tanpa echo)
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

Pengaman otomatis di dalam spec: berkas env yang menandai produksi (`DEPLOY_ENV=production`)
atau nama berkas yang memuat `production`/`prod` **ditolak**, begitu juga `E2E_BASE_URL`
yang bukan localhost tanpa `E2E_ALLOW_NONLOCAL=1`.

```bash
# prasyarat: .env.local berisi URL + anon key + service role key project STAGING
pnpm dev                      # terminal 1
$env:E2E_STAGING="1"          # terminal 2 (PowerShell)
$env:E2E_BASE_URL="http://localhost:3000"
# opsional: pakai berkas env lain, mis. .env.staging.local
$env:E2E_ENV_FILE=".env.staging.local"
npx playwright test tests/e2e/staging-real.spec.ts --project=desktop-chromium --workers=1
```

11 skenario (terakhir diverifikasi 2026-12-15: **11/11 lulus**): registrasi + konfirmasi email,
reset kata sandi, onboarding tanpa kata sandi lewat `/design/buat/[tema]`, unggah foto mempelai,
magic link, order + unggah bukti transfer, admin membuka signed URL lalu menyetujui, **antrean
WhatsApp massal** (normor 08xx → 628xx, status kirim tersimpan, tidak ada kiriman ganda),
**usher PIN + check-in hari H**, isolasi tenant (client A tidak bisa membaca data client B), logout.

**Penting — host harus sama.** `E2E_BASE_URL` wajib memakai host yang sama dengan
`NEXT_PUBLIC_APP_URL` (mis. keduanya `http://localhost:3000`). `/auth/callback` mengalihkan ke
`NEXT_PUBLIC_APP_URL`, jadi bila tes memakai `127.0.0.1` sementara app URL `localhost`, cookie
sesi tertulis untuk host lain dan uji reset kata sandi gagal dengan pesan “Tautan reset mungkin
sudah kedaluwarsa” — itu masalah harness, bukan bug aplikasi.

Prasyarat konfigurasi Supabase yang diperiksa uji ini:
- **Auth → Email**: "Confirm email" boleh aktif; uji mengonfirmasi akun lewat Admin API.
- **Auth → URL Configuration**: `Site URL` = URL aplikasi, dan `Redirect URLs` memuat
  `{APP_URL}/auth/callback`. Tanpa ini tautan pemulihan/magic link ditolak.
- **Email transaksional** (Resend + template Supabase) tidak diuji; uji memakai tautan yang
  dibuat Admin API. Untuk memeriksa pengiriman sungguhan, daftar dengan email nyata lalu
  lihat kotak masuk/spam, atau buka **Supabase → Auth → Users → … → Send magic link**.
- `AUTH_SECRET` wajib diisi (min. 32 karakter) untuk build/`next start` produksi; nilai kosong
  hanya aman untuk `next dev`.

### 3e. Hasil verifikasi staging (2026-12-15)

Ringkasan apa adanya dari eksekusi nyata terhadap project staging `paksqeozpqruxzjosqff`
(**tidak ada** perintah ke produksi):

| Pemeriksaan | Hasil |
|---|---|
| Migrasi lokal vs remote (`supabase migration list`) | **20 lokal = 20 remote, 0 pending**; tidak perlu `db:push` |
| `pnpm test:integration` | **12/12 lulus** (REST + `plans`, bucket publik/privat, unggah + URL publik, privat menolak URL publik (HTTP 400) tetapi signed URL 200, Admin API buat user, profil otomatis `role=client`, login, RLS profil sendiri) |
| `tests/e2e/staging-real.spec.ts` | **11/11 lulus** (9 lama + 2 baru), 1 worker, build produksi lokal |
| Data uji | dibersihkan: **20 akun, 6 undangan, 12 berkas storage**; sisa 0 akun / 0 undangan / 0 berkas |

Temuan dan tindakan:
1. **Tidak ada kegagalan yang berakar di skema.** Semua migrasi sudah terpasang, jadi tidak ada
   migrasi baru yang dibuat pada sesi ini (larangan mengubah migrasi lama tetap dipegang).
2. **Build bisa gagal sementara** karena `next/font` mengambil Google Fonts
   (`TypeError: Cannot read properties of null`). Bukan bug repo: ulangi `pnpm build` (berhasil
   pada percobaan kedua). Untuk deploy, jalankan build sekali lagi bila error ini muncul.
3. **`E2E_BASE_URL` harus satu host dengan `NEXT_PUBLIC_APP_URL`** (lihat §3d). Ini penyebab satu
   kegagalan awal yang bukan bug aplikasi.
4. **Selektor `[data-testid^="usher-guest-"]` juga cocok dengan `usher-guest-list`** — uji memakai
   `getByTestId('usher-guest-list').getByRole('button', { name: 'Catat hadir' })`.
5. **Cacat kosmetik (belum diperbaiki, di luar lingkup):** undangan yang dibuat lewat onboarding
   `/design/buat` hanya mengisi satu `coupleName`, sehingga template WhatsApp menampilkan
   `*Nama & *` (mempelai pria kosong). Perlu pemetaan nama pasangan lebih baik di alur onboarding.
6. Pembersihan data uji kini otomatis: `pnpm staging:cleanup` (menolak berjalan bila project ref
   bukan staging; `--dry-run` untuk melihat dampaknya).

---

## 4. Vercel

1. **Import repo** di Vercel → framework terdeteksi Next.js → root direktori repo.
2. **Build & runtime** — semua nilai di bawah sudah ditetapkan di `vercel.json` +
   `package.json`, jadi tidak perlu diisi manual di dashboard:
   - region fungsi **`sin1` (Singapore)** (`vercel.json` → `regions`); pilih juga di
     *Project Settings → Functions → Region* agar konsisten;
   - build `pnpm build`, install `pnpm install --frozen-lockfile`;
   - Node **20.x** (`package.json` → `engines.node`) dan pnpm **10.34.9**
     (`packageManager`) dibaca Vercel lewat Corepack — jangan ganti ke `latest`;
   - cron harian `/api/cron/cleanup-drafts` pukul `0 19 * * *` (02:00 WIB), dengan
     `maxDuration` 60 detik.
3. **Environment Variables** (*Settings → Environment Variables*). Kolom **Production** /
   **Preview** menunjukkan scope yang dianjurkan di Vercel:

   | Variabel | Wajib | Diambil dari | Production | Preview | Lokal |
   |---|---|---|---|---|---|
   | `NEXT_PUBLIC_APP_URL` | ya | domain produksi (harus `https://`) | `https://domainanda.com` | URL preview / `http://localhost:3000` | `.env.local` |
   | `NEXT_PUBLIC_SUPABASE_URL` | ya | Supabase → Project Settings → API | proyek **produksi** | proyek **staging** | staging |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ya | idem (anon public) | proyek produksi | proyek staging | staging |
   | `SUPABASE_SERVICE_ROLE_KEY` | ya | idem (service_role, **rahasia**) | proyek produksi | proyek staging (atau kosongkan) | staging |
   | `AUTH_SECRET` | ya | `openssl rand -base64 48` (min. 32 karakter) | nilai produksi | nilai lain (jangan sama) | bebas |
   | `CRON_SECRET` | disarankan | `openssl rand -hex 32` | ya | **jangan** | opsional |
   | `RESEND_API_KEY` + `RESEND_FROM` | opsional | Resend → API Keys & verified domain | ya | jangan (biar tak kirim email nyata) | opsional |
   | `NEXT_PUBLIC_PAYMENT_BANK_NAME`, `..._ACCOUNT_NUMBER`, `..._ACCOUNT_HOLDER`, `..._ADMIN_FEE` | ya | rekening & biaya admin final | ya | sama | sama |
   | `UPSTASH_REDIS_REST_URL` + `_TOKEN` | opsional | Upstash Redis (rate limit lintas instans) | ya | boleh | opsional |
   | `RATE_LIMIT_*` | opsional | angka batas (lihat `.env.example`) | ya | boleh | sama |
   | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` | opsional | Cloudflare Turnstile | ya (bila dipakai) | ya | opsional |
   | `SENTRY_DSN` | opsional | Sentry → Client Keys | ya | ya | opsional |
   | `NEXT_PUBLIC_VERCEL_ANALYTICS` | opsional | `on` / `off` | `on` | `off` | `off` |
   | `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_SOCIAL_*` | opsional | nomor CS & akun sosial | ya | sama | sama |
   | `DATABASE_URL` | **tidak** | — | **jangan dipasang** | jangan | hanya untuk `pnpm db:push`/`db:seed` |

   > **Preview deployment harus memakai kunci staging, bukan produksi.** Preview memakai
   > `SUPABASE_SERVICE_ROLE_KEY` untuk menulis ke database — kalau diisi kunci produksi, setiap
   > percobaan/preview bisa mengubah data pelanggan sungguhan. Praktisnya: simpan dua set nilai,
   > pasang set **produksi hanya pada scope Production**, dan set staging pada scope Preview
   > (atau kosongkan `SUPABASE_SERVICE_ROLE_KEY` di Preview agar fitur tulis mati).
   > `ALLOW_MOCK` tidak boleh bernilai `1` di scope mana pun pada project produksi.

4. **Deploy**. Build akan gagal dengan pesan jelas bila env kurang:

   ```
   Env tidak valid (produksi):
   - AUTH_SECRET: wajib di produksi, minimal 32 karakter …
   ```

5. Cek kesehatan: `https://domainanda.com/api/health` → `{"status":"ok", …}` dengan
   `dataLayer: "supabase"` (bukan `mock`), `email: "resend"` bila Resend aktif, dan `version`
   berisi 7 karakter commit SHA.
6. Cek metadata memakai domain produksi (bukan localhost):

   ```bash
   curl -s https://domainanda.com/robots.txt | head -20
   curl -s https://domainanda.com/sitemap.xml | head -5
   curl -s https://domainanda.com/api/cron/cleanup-drafts -o /dev/null -w '%{http_code}\n'  # 401
   ```

   `robots.txt` dan `sitemap.xml` harus memuat `https://domainanda.com`, dan endpoint cron
   **wajib** menjawab `401` tanpa header `Authorization`.

---

## 5. Domain & HTTPS

1. Vercel → *Settings → Domains* → tambahkan `domainanda.com` dan `www` (Vercel menampilkan
   record DNS yang harus dibuat; nilai di bawah adalah nilai umum).
2. DNS (Cloudflare / registrar) — record untuk Vercel:

   | Tipe | Nama | Nilai | Proxy |
   |---|---|---|---|
   | `A` | `@` (root) | `76.76.21.21` | **DNS only** |
   | `CNAME` | `www` | `cname.vercel-dns.com` | **DNS only** |

   **Proxy Cloudflare dimatikan (awan abu-abu / DNS only)** untuk domain undangan agar SSL
   tidak bentrok dengan Vercel. Bila memakai nameserver Vercel, langkah ini dilewati.
3. Tunggu status **Valid Configuration** + SSL aktif (biasanya < 10 menit, propagasi DNS
   maksimal 24 jam). HSTS dikirim otomatis oleh header keamanan aplikasi (`next.config.ts`).
4. Arahkan juga **Supabase Auth** ke domain final (§1b) dan perbarui `NEXT_PUBLIC_APP_URL`
   bila sempat memakai domain sementara — tautan WhatsApp/OG image mengikuti nilai itu.

---

## 6. Resend (email transaksional)

1. Buat akun Resend → **Add Domain** → pilih domain (mis. `domainanda.com`, bukan
   subdomain, agar bisa dipakai untuk `no-reply@`). Resend menampilkan 3–4 record; buat
   persis seperti yang diminta:

   | Tipe | Nama (contoh) | Fungsi |
   |---|---|---|
   | `TXT` | `resend._domainkey` | **DKIM** — tanda tangan kriptografis pesan |
   | `TXT` | `send` / `send.domainanda.com` | **SPF** — `v=spf1 include:amazonses.com ~all` (pengirim Resend) |
   | `MX` | `send.domainanda.com` | balasan/bounce (opsional, disarankan) |
   | `TXT` | `_dmarc` | DMARC, mis. `v=DMARC1; p=none; rua=mailto:dmarc@domainanda.com` |

   Catatan: bila domain juga dipakai mengirim email lain, **gabungkan** SPF dalam satu record
   (`v=spf1 include:amazonses.com include:<penyedia lain> ~all`) — dua record SPF membuat
   penerima menolak keduanya.
2. Tunggu status domain **Verified** di Resend (biasanya < 15 menit setelah DNS tersimpan).
   Bila macet, cek dengan `dig TXT resend._domainkey.domainanda.com` dan pastikan tidak ada
   typo pada nama record.
3. Buat API key (permission *Sending*).
4. Isi `RESEND_API_KEY` dan `RESEND_FROM` di Vercel **scope Production** (mis.
   `Undangan Digital <no-reply@domainanda.com>`) — alamat pengirim harus di domain yang sudah
   terverifikasi. Untuk Supabase Auth, isi SMTP di §1b memakai API key yang sama.
5. Uji: admin menyetujui satu pesanan di `/admin/pesanan` → email masuk ke pemilik order
   (cek inbox **dan** spam). Bila gagal, tombol **Kirim ulang email** tersedia per pesanan,
   dan `/api/health` menunjukkan `email: "resend"`.
6. Tanpa kunci Resend, sistem **tidak** berpura-pura mengirim: email masuk outbox lokal dan
   admin melihat catatan itu (`email: "outbox"` di `/api/health`).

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

## 6c. Midtrans Snap (pembayaran otomatis, opsional)

Pembayaran otomatis **mati secara default**: tanpa `MIDTRANS_SERVER_KEY`, endpoint webhook
menolak semua notifikasi (503) dan tombol “Bayar sekarang” tidak dirender. Transfer manual
(Fase 8A) tetap berjalan seperti biasa.

1. Daftar akun Midtrans → *Settings → Access Keys*: salin **Server Key** (rahasia) dan
   **Client Key** (publik).
2. Isi di Vercel **scope Production** saja (jangan Preview):
   - `MIDTRANS_SERVER_KEY` — hanya dibaca server
   - `MIDTRANS_CLIENT_KEY`
   - `MIDTRANS_IS_PRODUCTION=1` (biarkan kosong untuk sandbox)
3. *Settings → Payment Notification* → **Notification URL**:
   `https://domainanda.com/api/webhooks/midtrans`. Jangan mengisi *Finish/Unfinish URL* di
   dashboard — aplikasi mengirim `callbacks.finish` sendiri ke halaman aktivasi.
4. Uji di sandbox lebih dulu (`MIDTRANS_IS_PRODUCTION` kosong, kunci `SB-Mid-…`):
   buat order → **Bayar sekarang** → bayar dengan kartu uji Midtrans → status order berubah
   menjadi *Disetujui · undangan aktif* tanpa menyentuh panel admin.
5. Yang dijaga server (jangan diubah tanpa tes):
   - tanda tangan notifikasi SHA512(`order_id + status_code + gross_amount + serverKey`)
     diverifikasi waktu-konstan; yang gagal ditolak 401;
   - nominal notifikasi wajib sama dengan tagihan order (`orders.amount`);
   - `settlement`/`capture+accept` → order lunas; `deny/cancel/expire/failure` → ditolak;
     `pending` dan `refund` tidak mengubah status (refund harus lewat admin);
   - idempoten: notifikasi ganda tidak mengaktifkan undangan dua kali;
   - setiap notifikasi menulis satu baris log `[midtrans] order=… status=… outcome=…`.
6. Batalkan langganan/uji berulang di sandbox setelah selesai; jangan biarkan kunci sandbox
   tertinggal di produksi.

---

## 7. Smoke test pasca-deploy (dijalankan manual, ±20 menit)

Jalankan **setelah** deploy pertama pada domain produksi, dengan email dan ponsel sungguhan.
Catat hasil tiap butir; bila ada yang gagal, jangan bagikan tautan ke calon klien dulu.

| # | Yang diuji | Cara | Hasil yang diharapkan |
|---|---|---|---|
| 1 | Halaman utama | buka `/` di HP & desktop | hero + katalog tampil, gambar termuat, tanpa error konsol; Lighthouse mobile ≥ 85 |
| 2 | Katalog & detail tema | `/design`, `/design/[slug]`, filter, kuis, bandingkan | kartu, filter, detail, dan halaman bandingkan memuat mockup tema sendiri |
| 3 | Pendaftaran | `/register` dengan email nyata | email konfirmasi masuk (inbox/spam), tautan mengaktifkan sesi |
| 4 | Login & pemulihan | `/login`, `/lupa-kata-sandi` | masuk ke `/configuration`; tautan reset berfungsi |
| 5 | Buat undangan | wizard `/configuration/new` → isi mempelai & acara | undangan `trial` dibuat, tautan `/{slug}` bisa dibuka |
| 6 | Unggah foto | editor konten → unggah foto mempelai & galeri | gambar tersimpan di bucket `public-media`, tampil di pratinjau; file > batas ditolak |
| 7 | Link tamu dari HP | buka `/{slug}/{kode-tamu}` di ponsel | sapaan “Kepada Yth. …” tampil, cover & musik berjalan, tidak ada overflow di 390px |
| 8 | RSVP + ucapan | kirim RSVP dan ucapan dari HP | tersimpan, muncul di dasbor pemilik; kata terlarang ditahan; spam rate limit bekerja |
| 9 | Bukti bayar | `/configuration/{id}/activate` → pilih paket → unggah bukti | order `pending_review`, bukti masuk bucket **privat** (bukan URL publik) |
| 10 | Persetujuan admin | login super admin → `/admin/pesanan` → **Setujui** | undangan berstatus AKTIF, email keputusan terkirim (bila Resend aktif) |
| 11 | Email masuk ke inbox | periksa email konfirmasi + email keputusan pesanan | masuk inbox (bukan hanya outbox), pengirim `no-reply@domainanda.com`, tidak masuk spam |
| 12 | Header keamanan | `curl -sI https://domainanda.com/` | ada `content-security-policy`, `strict-transport-security`, `x-content-type-options: nosniff`, `referrer-policy`; tanpa `x-powered-by` |
| 13 | Endpoint operasional | `/api/health`, `/api/cron/cleanup-drafts`, `/robots.txt`, `/sitemap.xml` | health `dataLayer: supabase`; cron 401 tanpa `Authorization`; robots & sitemap memakai domain produksi |
| 14 | Cron berjalan | tunggu jadwal `0 19 * * *` atau panggil manual dengan `CRON_SECRET` | log Vercel memuat `[cron] cleanup-drafts before=… deleted=N` |
| 15 | Lighthouse | Chrome DevTools → Lighthouse (mobile) pada `/`, `/design`, `/pricelist` | performa ≥ 85, aksesibilitas ≥ 95, tanpa error konsol |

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

---

## 11. Hardening akhir (prarilis 2026-12-16) — tambahan wajib

Bagian ini melengkapi langkah di atas setelah audit keamanan & QA akhir. Ringkasan bukti
dan daftar hal yang **hanya terbukti di mock** ada di `docs/RILIS.md`.

### 11.1 Migrasi database yang harus diterapkan

Dua migrasi baru (di luar 24 migrasi yang sudah ada di staging):

| Migrasi | Isi |
|---|---|
| `20261215150000_vendor_program_guard.sql` | trigger efek aktivasi vendor (naikkan `active_invitations`, hitung `level` dari `vendor_levels`), RLS ketat `point_ledger` (vendor hanya boleh delta negatif) & `vendor_quota_bundles` (terbit hanya admin; vendor hanya mengurangi; bundel kedaluwarsa ditolak). |
| `20261216090000_security_guards.sql` | penjaga kolom sensitif (`profiles.role/reseller_id/is_active`, `invitations.status/plan/aktivasi/domain`, `vendors.level/poin/slug/domain`, `orders` nominal & transisi) + `orders` insert hanya lewat server (policy insert klien dicabut). |

```bash
# staging dulu, lalu produksi (ikuti konfirmasi nama proyek seperti bagian 1)
pnpm db:push
# atau: supabase db push
```

**Setelah migrasi diterapkan, wajib menjalankan asersi RLS** (butuh `DATABASE_URL` staging):

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls.test.sql
# harus selesai tanpa error (NOTICE "RLS OK" / blok RLS-1..RLS-19 rollback)
```

> Catatan kejujuran: pada mesin pengembangan hardening ini Docker/Supabase lokal tidak aktif
> sehingga migrasi di atas dan `rls.test.sql` **belum dieksekusi ke database nyata** — wajib
> dijalankan pemilik sebelum rilis (lihat `docs/RILIS.md` §4).

### 11.2 Dampak keamanan ke kode aplikasi

- Penulisan kolom sensitif (order baru, aktivasi paket, domain kustom, kuota bundel, poin
  reward, `provider_ref` Midtrans) memakai repository **service role** setelah pemeriksaan
  sesi + kepemilikan di server. Pastikan `SUPABASE_SERVICE_ROLE_KEY` hanya ada di env server
  Vercel (bukan `NEXT_PUBLIC_*`) dan tidak pernah masuk bundel klien.
- Login/masuk vendor: `profiles.role` dinaikkan ke `reseller` hanya lewat service role saat
  pendaftaran vendor (trigger `profiles_guard` menolak klien menaikkan perannya sendiri).
- Aksi baru yang dibatasi rate limit: pembuatan akun klien oleh vendor, terjemahan, ulasan,
  aktivasi vendor, domain kustom, riwayat versi, galeri, moderasi ucapan, tambah/kelola tamu,
  aksi admin & program vendor.
- `playwright.config.ts` kini menyetel `DOMAIN_PROVIDER=mock`, `ALLOW_FORWARDED_HOST=1`, dan
  `NEXT_PUBLIC_APP_URL=https://undangan.test` untuk `webServer` e2e — suite domain kustom
  berjalan tanpa kredensial Vercel.

### 11.3 Verifikasi build & rilis (perintah yang dipakai pada hardening)

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm themes:check

# build produksi dengan env produksi palsu lengkap (harus sukses)
ENV_STRICT=1 VERCEL_ENV=production \
  NEXT_PUBLIC_APP_URL=https://undangan.example \
  NEXT_PUBLIC_SUPABASE_URL=https://contoh.supabase.co \
  NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy-anon \
  SUPABASE_SERVICE_ROLE_KEY=dummy-service \
  AUTH_SECRET=dummy-secret-minimal-32-karakter-ok pnpm build

# kontrol negatif: tanpa Supabase harus GAGAL dengan pesan "Env tidak valid (produksi)"
ENV_STRICT=1 VERCEL_ENV=production \
  NEXT_PUBLIC_APP_URL=https://undangan.example \
  AUTH_SECRET=dummy-secret-minimal-32-karakter-ok pnpm build
# harapan: menyebut NEXT_PUBLIC_SUPABASE_URL/ANON_KEY dan SUPABASE_SERVICE_ROLE_KEY
```

### 11.4 Pemeriksaan akhir milik pemilik (belum bisa dilakukan agen)

1. Jalankan `docs/10-CHECKLIST-QA.md` butir kelompok **G** (uji manusia) dan butir bertanda
   "perlu dikerjakan pemilik" pada tabel hasil di dokumen yang sama (`docs/RILIS.md` §3).
2. Uji Safari iOS, Chrome Android, Samsung Internet, dan Firefox/Edge desktop; Lighthouse
   di perangkat/CI sungguhan bila ingin angka final setelah perubahan aksesibilitas.
3. Aktifkan & uji backup harian Supabase (termasuk uji restore), Sentry, dan alert uptime.
4. Tinjau ulang panjang kode tamu acak (checklist QA D2: saat ini nama + 4 karakter acak).
5. Putuskan apakah mockup tema perlu dibuat ulang (`pnpm themes:mockups`) karena sumber tema
   sempat berubah setelah mockup terakhir dibuat (commit `a0aec90`, 15 Des 2026).
