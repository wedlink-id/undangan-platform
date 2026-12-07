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
- [ ] Fase 1 — Database & Auth (migrasi, RLS, Zod `content`, repository mock)
- [ ] Fase 2 — Inti tema (`_core`, 3 tema)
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

## Catatan arsitektur

1. **Schema-first**: sampai kunci Supabase tersedia, UI berjalan di atas lapisan repository (interface + implementasi mock). Implementasi Supabase menggantikan mock tanpa mengubah UI.
2. **Tema = data + komponen**: konten undangan adalah JSON di database (`content`), tema hanya "kulit" yang membaca data itu lewat kontrak strict (`SectionDataMap` / `SectionProps<K>`). Ganti tema tidak pernah merusak konten.
3. **Mobile-first** 360–430px, animasi 60fps, `prefers-reduced-motion` dihormati.
4. **Keamanan**: RLS aktif di semua tabel, semua input divalidasi Zod di server, rahasia hanya di `.env`.
