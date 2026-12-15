# Undangan Digital Platform

Platform SaaS undangan pernikahan digital: katalog tema beranimasi, dashboard editor dengan live preview, dan link personal per tamu.

**Dokumen sumber kebenaran ada di `docs/`** (01–11). Baca `CLAUDE.md` dulu sebelum menulis kode.

## Stack

| Lapisan | Pilihan |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 |
| Bahasa | TypeScript 5 strict (tanpa `any`) |
| Styling | Tailwind CSS 4 + CSS variables (token tema) |
| Animasi | motion (Framer Motion), GSAP + ScrollTrigger, Lenis, Lottie, tsParticles, R3F, PixiJS |
| Data | Supabase (Postgres + RLS + Auth + Storage) via `@supabase/supabase-js` + tipe hasil `supabase gen types` — **tanpa Drizzle** |
| Validasi / form | Zod, React Hook Form |
| State / data | Zustand, TanStack Query |
| Test | Vitest, Playwright |
| Tooling | pnpm, ESLint, Prettier, Husky + lint-staged, Supabase CLI (devDependency) |

## Menjalankan

```bash
pnpm install
cp .env.example .env.local   # isi sesuai kebutuhan
pnpm dev                     # http://localhost:3000
```

Butuh Node 20+ dan pnpm 9+ (`corepack enable pnpm`, atau `npm i -g pnpm`).

## Skrip

| Skrip | Fungsi |
|---|---|
| `pnpm dev` | Dev server |
| `pnpm build` / `pnpm start` | Build & jalankan produksi |
| `pnpm lint` | ESLint (termasuk larangan `any`) |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Unit test Vitest |
| `pnpm test:e2e` | Playwright (mobile 390px + desktop) |
| `pnpm format` | Prettier |
| `pnpm db:push` | Migrasi ke Supabase (`supabase db push`) |
| `pnpm db:types` | Generate `src/types/database.types.ts` |

## Status fase

Sumber urutan kerja: `docs/TUGAS-AKTIF.md` (antrean aktif). Status rinci per fase ada di
`docs/PROGRESS.md`; rencana dan ketergantungan di `docs/ROADMAP.md`. Tabel di bawah mengikuti
keadaan `git log` per 2026-12-15, bukan rencana.

| Fase | Status | Ringkas |
|---|---|---|
| 0–3 | ✅ | setup, database & Auth + RLS, inti tema (`_core`), section `_shared` |
| 4–7 | ✅ | halaman publik & link personal, dashboard + editor, tamu (impor CSV/XLSX, WA per tamu), katalog & demo |
| 7x | ✅ | sinkronisasi dokumen & penomoran fase |
| 8A / 8B | ✅ | aktivasi + bukti transfer + approval admin; Midtrans Snap + webhook |
| 9 | ✅ | keluarga tema, varian warna, preset tata letak |
| 10A–10D | ✅ | 12 keluarga tema, 37 template, mockup |
| 11 | ✅ | katalog publik lengkap + detail tema |
| 12A–12C | ✅ | website marketing, halaman pendukung, SEO |
| 13A / 13B | ✅ | kerangka dashboard global + isi menu |
| 13C | ✅ | tur onboarding bertahap, asisten maskot orisinal, undo/redo 30 langkah, riwayat versi |
| 14A / 14B | ✅ | panel admin + kesiapan rilis |
| 15 | ✅ | vendor/reseller dasar |
| 16 | 🟡 sebagian | WA massal tanpa gateway: antrean wa.me, template, normalisasi 08xx→628xx, status kirim + filter, tandai belum terkirim. Sisa: tamu private, kunci desain vendor, versi per kelompok tamu, pengingat RSVP |
| 17 | ⬜ belum | bilingual ID/EN penuh |
| 18 | ⬜ belum | domain kustom |
| 19 | ⬜ belum | vendor lanjutan: level, poin, bundel |
| 20A | 🟡 sebagian | QR, tiket, check-in, PIN usher, antrean offline; layar sapa & PDF menyusul |
| 20B / 20C | ⛔ dibatasi | hanya dengan perintah pemilik proyek |
| 21 | 🔁 diganti | digantikan Fase 27 |
| 22 / 23 | ⛔ dibatasi | hanya dengan perintah pemilik proyek |
| 24 / 24A–24C | ✅ | hardening, LCP render server, roadmap riset lanjutan |
| 25A–25C | ✅ | detail tema, onboarding tanpa kata sandi, opsi demo |
| 26A–26D | ✅ | hero interaktif, kuis/bandingkan/favorit, kalkulator biaya, persiapan deploy |
| 27 / 28 | ⛔ dibatasi | hanya dengan perintah pemilik proyek |

## Autentikasi

Dua jalur, dipilih otomatis dari environment:

| Kondisi | Jalur | Catatan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` terisi | **Supabase Auth** (`@supabase/ssr`) | Produksi. Sesi di cookie `sb-<ref>-auth-token`, diperbarui middleware. |
| keduanya kosong, `NODE_ENV != production` | auth mock (cookie HMAC, user in-memory) | Hanya pengembangan lokal. |
| keduanya kosong, produksi (`VERCEL_ENV=production`/`ENV_STRICT=1`) | **gagal jelas** | `assertAuthMode()` melempar error; tidak ada sesi palsu. |

Yang tersedia lewat Supabase Auth: masuk dengan email+kata sandi, pendaftaran (konfirmasi email opsional), lupa/atur ulang kata sandi (`/lupa-kata-sandi`), dan callback konfirmasi di `/auth/callback`. Super admin **tidak** dibuat dari seed — pakai `pnpm admin:create`.

## Akun demo (hanya seed development)

| Email | Peran |
|---|---|
| `superadmin@undangan.test` | super_admin |
| `reseller@undangan.test` | reseller |
| `client@undangan.test` | client (undangan `laras-bima`) |
| `client2@undangan.test` | client (undangan `rina-dito`) |

Kata sandi semua akun: `Rahasia123!`. Akun ini **hanya dibuat oleh `supabase/seed.dev.sql`**, yang menolak berjalan bila koneksi bukan database lokal. Kotak kredensial demo di `/login` juga hanya tampil saat mode mock.

## Database

Dua berkas seed, dipisah menurut tujuan:

| Berkas | Isi | Dipakai |
|---|---|---|
| `supabase/seed.prod.sql` | Paket, tema, kata terlarang. Idempoten, **tanpa akun**. | Produksi: `pnpm db:seed:prod` |
| `supabase/seed.dev.sql` | Akun demo + undangan/tamu/ucapan contoh. Dijaga blok `do $$` yang menolak koneksi non-lokal. | Lokal: `supabase db reset` |

```bash
pnpm exec supabase start          # butuh Docker Desktop
pnpm db:reset                     # migrasi + seed.prod.sql + seed.dev.sql (lokal)
pnpm db:seed:prod                 # data awal produksi (butuh DATABASE_URL)
pnpm admin:create you@domain.com  # super admin pertama (kata sandi interaktif)
pnpm db:types                     # generate src/types/database.types.ts
pnpm exec supabase db execute --file supabase/tests/rls.test.sql   # uji RLS
```

Uji RLS (`supabase/tests/rls.test.sql`) memeriksa: client A tidak bisa baca/ubah data client B (undangan, tamu, ucapan), anon tidak bisa membaca tabel privat, anon tidak bisa menyisipkan ucapan tersembunyi, RPC `get_guest_by_code` / `submit_rsvp` / `public_invitation` berperilaku benar, dan super admin melihat semua.

> Catatan lingkungan: `supabase start` gagal di mesin ini karena containerd store Docker Desktop bersifat read-only. Perbaiki dengan reset Docker Desktop (Settings → Troubleshoot → Clean/Purge data atau reset virtual disk), lalu jalankan `pnpm db:reset`.

## Preview tema (dev)

`/dev/theme-preview?theme=<slug>&to=Nama+Tamu` menampilkan undangan data contoh (Laras & Bima) dengan tema pilihan, tanpa menyimpan apa pun (noindex). Tema tersedia: `minimal-mono` (fade), `rose-garden` (door), `burgundy-vintage` (envelope).

Screenshot 390px per tema: `docs/screenshots/fase2-<slug>-cover.png` dan `-hero.png`. Daftar aset asli yang dibutuhkan: `docs/ASET-TEMA.md`.

## Rate limit & moderasi

- RSVP & ucapan dilindungi `src/lib/rate-limit`: Upstash Redis (REST) bila `UPSTASH_REDIS_REST_URL/TOKEN` diisi, jika tidak **fallback in-memory** per-proses. Batas diatur `RATE_LIMIT_RSVP`, `RATE_LIMIT_RSVP_CODE`, `RATE_LIMIT_WISH`, `RATE_LIMIT_WISH_CODE`, `RATE_LIMIT_WINDOW`.
- Form publik punya field honeypot (`company`) tersembunyi; bot yang mengisinya mendapat respons sukses tanpa data tersimpan.
- Kata terlarang tersimpan di tabel `blocked_words` (migrasi `20260210090300_blocked_words.sql`, seed default 16 kata). Filter dinormalisasi (huruf besar, aksen, leet).
- Moderasi ucapan & editor galeri (kuota ditegakkan di server) ada di dasbor: `/configuration/{id}/wishes` dan `/configuration/{id}/gallery`.
- i18n: `src/lib/i18n/{id,en}.json`; switch bahasa hanya muncul untuk paket `eksklusif`/`luxury`. Semua label section lewat kunci (paritas kunci diuji unit).

## Catatan arsitektur

1. **Schema-first**: sampai kunci Supabase tersedia, UI berjalan di atas lapisan repository (interface + implementasi mock). Implementasi Supabase menggantikan mock tanpa mengubah UI.
2. **Tema = data + komponen**: konten undangan adalah JSON di database (`content`), tema hanya "kulit" yang membaca data itu lewat kontrak strict (`SectionDataMap` / `SectionProps<K>`). Ganti tema tidak pernah merusak konten.
3. **Mobile-first** 360–430px, animasi 60fps, `prefers-reduced-motion` dihormati.
4. **Keamanan**: RLS aktif di semua tabel, semua input divalidasi Zod di server, rahasia hanya di `.env`.
5. **Tema = manifest + token + section**: manifest & token statis, komponen section di-lazy import (chunk tema terpisah). Section yang tidak diimplementasikan tema otomatis memakai `_shared`.
6. **Batas tenant dua lapis**: RLS di database + `RepoActor` di repository mock (mode tanpa Supabase tetap tidak bisa membaca data tenant lain).

## Halaman undangan publik (Fase 4)

| URL | Isi |
|---|---|
| `/{slug}` | Undangan umum (tanpa nama tamu) |
| `/{slug}?to=Nama+Tamu` | Sapaan nama tanpa data tamu |
| `/{slug}/{kode-tamu}` | Link personal: nama tamu + `content_override` grupnya |
| `/api/og?slug={slug}` | OG image dinamis 1200×630 untuk preview WhatsApp |

- Slug / kode tamu tidak dikenal: kode tamu salah **tetap** menampilkan undangan umum tanpa nama; slug tidak ada atau undangan belum aktif menampilkan 404 elegan.
- Metadata: judul `The Wedding of {A} & {B}`, deskripsi (tanggal · venue · alamat), canonical, `robots: noindex` kecuali `is_indexable = true`.
- Data undangan di-cache 60 detik (`unstable_cache`); ucapan/RSVP tetap dibaca lewat server action sehingga selalu segar. Data tamu tidak pernah masuk cache.
- Kunjungan dicatat non-blocking ke `opened_at`/`open_count` (sekali per sesi browser, rate-limited), dan **tidak** dicatat saat pratinjau atau saat pemilik membuka undangannya.
- Desktop: undangan tampil di frame HP 430px dengan latar blur foto cover; mobile full-screen (safe-area iOS dihormati).

Contoh data seed: `/laras-bima`, `/laras-bima/budi-x5` (tamu), `/laras-bima/hendra-x8` (grup VIP → acara berbeda), `/tema-uji` (tema tidak dikenal → fallback `minimal-mono`), `/rina-dito`.

Membuka dari HP di WiFi yang sama: jalankan `pnpm dev --hostname 0.0.0.0`, cari IP lokal (`ipconfig` → IPv4 Address, mis. `192.168.1.10`), lalu buka `http://192.168.1.10:3000/laras-bima` di HP. Set `NEXT_PUBLIC_APP_URL` ke URL tersebut agar canonical/OG benar.

## Dashboard editor (Fase 5A)

| URL | Isi |
|---|---|
| `/configuration` | Daftar undangan (client: miliknya; reseller: semua kliennya) |
| `/configuration/new` | Buat undangan: pilih tema, nama mempelai, slug + cek ketersediaan |
| `/configuration/{id}` | Dasbor: kartu sambutan, status trial/aktif, persiapan n/3, 4 kartu statistik, versi undangan |
| `/configuration/{id}/appearance·guests·settings·extras·help` | Sub-halaman (kerangka; isi menyusul Fase 5B–6) |
| `/preview/{id}` | Pratinjau hidup (noindex, hanya pemilik/reseller/super admin) |

- **Kerangka**: sidebar ikon di desktop, bottom tab bar di HP (`src/components/dashboard/`). Aksen merah-pink `#e11d48 → #fb7185`, panel putih lembut radius 28.
- **Live preview**: iframe `/preview/{id}` dengan toggle HP/laptop di desktop dan tombol "Lihat pratinjau" layar penuh di HP. Iframe dipakai agar token CSS tema tidak bocor ke dashboard.
- **postMessage**: payload `{type:'ud:preview', version:1, content, design?, themeSlug?, sectionOrder?, sectionVisible?}` divalidasi **origin + Zod** lalu di-debounce 150 ms → tidak ada reload iframe (`src/lib/preview/message.ts`).
- **Draft store** (Zustand, `src/stores/draft-store.ts`) + autosave debounce 1200 ms dengan indikator "Menyimpan… / Tersimpan / Gagal"; konflik `updated_at` menampilkan pilihan "Muat versi terbaru" / "Simpan versi saya".
- **Edit cepat** di Dasbor (nama mempelai + tagline) memakai pipeline store/autosave/preview yang sama; form lengkap per section menyusul Fase 5B.
- Repository bertambah `saveContent`, `updateDesign`, `isSlugAvailable` (mock + Supabase) dan `ContentSaveResult` untuk deteksi konflik.

Uji: `tests/e2e/dashboard.spec.ts` (akses antar tenant 404, preview hanya pemilik, origin salah diabaikan, autosave tanpa reload, slug terlarang ditolak) + unit `src/lib/preview/message.test.ts`, `src/lib/invitations/draft.test.ts`.

## Editor konten & Tampilan (Fase 5B)

| URL | Isi |
|---|---|
| `/configuration/{id}/content` | Form per section (mempelai, acara, kutipan, love story, galeri, video, livestream, amplop, dresscode, penutup, cover) + preview langsung |
| `/configuration/{id}/appearance` | Katalog tema + filter, warna/font/motion + cek kontras WCAG, urutan & visibilitas section (dnd-kit), musik |
| `/configuration/{id}/settings` | Slug (cek ketersediaan), bahasa ID/EN, privasi noindex, zona waktu, duplikat, hapus dengan konfirmasi |
| `/configuration/{id}/wizard` | Wizard persiapan 3 langkah (mempelai → acara → foto) |

- **Satu pipeline**: semua form menulis ke Zustand draft → autosave (debounce 1,2 dtk) → server action → iframe `/preview/{id}` via `postMessage` (debounce 150 ms). Tidak ada reload preview.
- **Validasi server, bukan hanya form**: `saveDraftAction` memvalidasi Zod 16 section, gating fitur paket (`sanitizeContentForPlan`), kuota galeri, dan whitelist font. `saveSectionsAction` memaksa section terkunci tetap tersembunyi.
- **Upload**: `POST /api/upload` (wajib pemilik + rate limit) → whitelist JPG/PNG/WebP atau MP3 → `sharp` rotate (EXIF) + crop (foto mempelai 900×1200, cover 1080×1920, QRIS 720) + WebP (metadata dibuang) → storage adapter (`src/lib/storage`). Adapter lokal menulis ke `public/uploads/` (gitignored); Supabase Storage menyusul tanpa mengubah pemanggil. Musik sendiri: Premium+, MP3 ≤ 3 MB.
- **Tema**: ganti tema hanya mengubah `theme_slug` (konten utuh), tema di atas tier paket menampilkan 🔒. Warna memakai color picker + peringatan kontras AA; font dibatasi katalog `FONT_OPTIONS`; intensitas animasi low/medium/high disimpan di `design.motion`.
- **Section**: drag & drop dnd-kit (handle keyboard: Tab → Space → panah → Space), toggle tampil/sembunyi, auto-save 600 ms.
- **Pengaturan**: slug unik dengan peringatan link lama mati, bahasa EN hanya Eksklusif+, noindex default, zona waktu WIB/WITA/WIT (menulis ke semua acara), duplikat undangan, hapus wajib mengetik slug.

Dokumentasi aset: `docs/ASET-MUSIK.md` (MP3 pustaka) dan `docs/ASET-TEMA.md`.

## Katalog, demo & harga (Fase 7)

| URL | Isi |
|---|---|
| `/design` | Katalog tema: hero unggulan, filter kategori/paket/warna, "Coba langsung", "Info desain", CTA desain custom (WhatsApp) |
| `/design/coba/{slug}` | Demo tema dengan data contoh Laras & Bima + tombol "Gunakan desain ini" (membuat undangan baru bertema itu) |
| `/pricelist` | Harga & fitur paket, dibaca dari tabel `plans` |

`NEXT_PUBLIC_WA_ADMIN` (opsional, format 08xx/62xx) dipakai untuk tombol konsultasi desain; tanpa env, `wa.me` membuka pemilih kontak.
