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

- [x] **Fase 0 — Setup** (struktur, tooling, lint/typecheck/test hijau)
- [x] **Fase 1 — Database & Auth** (migrasi + RLS + RPC + seed, Zod 16 section, repository mock + Supabase, auth mock, proteksi route)
- [x] Fase 2 — Inti tema (`_core`, registry lazy, ThemeRenderer, hook motion, 3 tema)
- [ ] Fase 3 — Section `_shared`
- [ ] Fase 4 — Halaman publik & link personal
- [ ] Fase 5 — Dashboard
- [ ] Fase 6 — Manajemen tamu
- [ ] Fase 7 — Katalog & demo
- [ ] Fase 8 — Tema premium (per tema)
- [ ] Fase 9 — Pembayaran
- [ ] Fase 10 — Admin & reseller
- [ ] Fase 11 — Fitur lanjutan
- [ ] Fase 12 — Hardening & rilis

## Akun demo (data seed / mock)

| Email | Peran |
|---|---|
| `superadmin@undangan.test` | super_admin |
| `reseller@undangan.test` | reseller |
| `client@undangan.test` | client (undangan `laras-bima`) |
| `client2@undangan.test` | client (undangan `rina-dito`) |

Kata sandi semua akun: `Rahasia123!`. Login memakai **auth mock** (cookie HMAC, user in-memory) sampai kunci Supabase dikirim; ganti isi `src/lib/auth/*` ke Supabase Auth tanpa mengubah halaman.

## Database

```bash
pnpm exec supabase start          # butuh Docker Desktop
pnpm db:reset                     # jalankan migrasi + seed.sql
pnpm db:types                      # generate src/types/database.types.ts
pnpm exec supabase db execute --file supabase/tests/rls.test.sql   # uji RLS
```

Uji RLS (`supabase/tests/rls.test.sql`) memeriksa: client A tidak bisa baca/ubah data client B (undangan, tamu, ucapan), anon tidak bisa membaca tabel privat, anon tidak bisa menyisipkan ucapan tersembunyi, RPC `get_guest_by_code` / `submit_rsvp` / `public_invitation` berperilaku benar, dan super admin melihat semua.

> Catatan lingkungan: `supabase start` gagal di mesin ini karena containerd store Docker Desktop bersifat read-only. Perbaiki dengan reset Docker Desktop (Settings → Troubleshoot → Clean/Purge data atau reset virtual disk), lalu jalankan `pnpm db:reset`.

## Preview tema (dev)

`/dev/theme-preview?theme=<slug>&to=Nama+Tamu` menampilkan undangan data contoh (Laras & Bima) dengan tema pilihan, tanpa menyimpan apa pun (noindex). Tema tersedia: `minimal-mono` (fade), `rose-garden` (door), `burgundy-vintage` (envelope).

Screenshot 390px per tema: `docs/screenshots/fase2-<slug>-cover.png` dan `-hero.png`. Daftar aset asli yang dibutuhkan: `docs/ASET-TEMA.md`.

## Catatan arsitektur

1. **Schema-first**: sampai kunci Supabase tersedia, UI berjalan di atas lapisan repository (interface + implementasi mock). Implementasi Supabase menggantikan mock tanpa mengubah UI.
2. **Tema = data + komponen**: konten undangan adalah JSON di database (`content`), tema hanya "kulit" yang membaca data itu lewat kontrak strict (`SectionDataMap` / `SectionProps<K>`). Ganti tema tidak pernah merusak konten.
3. **Mobile-first** 360–430px, animasi 60fps, `prefers-reduced-motion` dihormati.
4. **Keamanan**: RLS aktif di semua tabel, semua input divalidasi Zod di server, rahasia hanya di `.env`.
5. **Tema = manifest + token + section**: manifest & token statis, komponen section di-lazy import (chunk tema terpisah). Section yang tidak diimplementasikan tema otomatis memakai `_shared`.
6. **Batas tenant dua lapis**: RLS di database + `RepoActor` di repository mock (mode tanpa Supabase tetap tidak bisa membaca data tenant lain).
