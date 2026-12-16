# Undangan Digital

Platform undangan pernikahan digital: katalog tema beranimasi, editor dengan pratinjau langsung, tautan pribadi per tamu, RSVP, ucapan, dan amplop digital.

## Teknologi

Next.js · TypeScript · Supabase (Auth, Postgres, Storage) · pnpm · Vitest · Playwright · Vercel.
Versi pasti ada di `package.json`.

## Menjalankan di komputer

Butuh Node.js LTS, pnpm, dan proyek Supabase (atau Supabase lokal dengan Docker).

```bash
pnpm install
cp .env.example .env.local     # PowerShell: copy .env.example .env.local
# isi nilai di .env.local, jangan di-commit
pnpm dev                       # http://localhost:3000
```

Migrasi database ada di `supabase/migrations/`. Jangan jalankan reset pada database berisi data.

Jika demo error `MODULE_NOT_FOUND` setelah ganti berkas: hentikan server, hapus folder `.next`, jalankan `pnpm dev` lagi.

## Perintah

| Perintah | Guna |
|---|---|
| `pnpm dev` | server pengembangan |
| `pnpm build` | build produksi |
| `pnpm lint` / `pnpm typecheck` | pemeriksaan kode |
| `pnpm test` | tes unit |
| `pnpm theme:check <slug>` | cek kelengkapan aset tema (dibuat di Fase 4) |

## Struktur

```
src/              aplikasi
supabase/         migrasi database
public/themes/    aset tiap tema
tests/            tes
scripts/          skrip bantu
docs/v2/          dokumen acuan V2
```

## Dokumen

| Berkas | Isi |
|---|---|
| [PRD](docs/v2/PRD.md) | kebutuhan produk dan hasil bedah rekaman |
| [Scope](docs/v2/SCOPE.md) | apa yang dikerjakan dan tidak |
| [Design Brief](docs/v2/DESIGN-BRIEF.md) | tampilan, gerak, 6 tema |
| [Aset](docs/v2/ASET.md) | cara menyiapkan gambar, video, musik |
| [User Flow](docs/v2/USER-FLOW.md) | alur pengguna |
| [Database](docs/v2/DATABASE.md) | skema, RLS, SQL |
| [Progres](docs/v2/PROGRES.md) | status fase |
| [AGENTS.md](AGENTS.md) | aturan tetap untuk OpenCode |
| [Prompt OpenCode](PROMPT-OPENCODE.md) | prompt per fase |

## Mulai mengerjakan V2

1. `git add -A && git commit -m "chore: simpan kondisi sebelum V2"` lalu `git checkout -b v2`.
2. Buka [PROMPT-OPENCODE.md](PROMPT-OPENCODE.md), mulai dari Fase 0.
3. Selagi Fase 0–4 berjalan, siapkan aset Rose Garden mengikuti [ASET.md](docs/v2/ASET.md).
