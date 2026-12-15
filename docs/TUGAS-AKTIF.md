# TUGAS AKTIF — Fase 18 (domain kustom)

> Sumber urutan tugas. Aturan umum: `CLAUDE.md` §3. Dibaca: `docs/17` bagian 7,
> `docs/11` bagian 3, `docs/ROADMAP.md` Fase 18. Selesai: commit, push, lapor (jelaskan apa
> yang baru terbukti lewat mock), lalu **BERHENTI**.

Folder proyek: `D:/undangan digital resmi` (ada spasi — selalu pakai kutip).
Remote: `https://github.com/wedlink-id/undangan-platform.git` (branch `main`).

## [x] 1 — Adapter DomainProvider
> Selesai (mock terbukti; Vercel hanya diuji dengan fetch tiruan). Bukti: `94ebc2f`.
Tambahan/cek/hapus domain lewat Vercel Domains API. **NONAKTIF** tanpa
`VERCEL_API_TOKEN` + `VERCEL_PROJECT_ID` (tanpa panggilan keluar). Ada mock deterministik untuk
tes.

## [x] 2 — UI Ekstra → Custom domain
> Selesai. Status, instruksi DNS + salin, Cek ulang, Hapus, gating server, migrasi unik.
> Bukti: `0a1aa4b`, `9155106`.
Input domain, instruksi DNS (A `76.76.21.21`, CNAME `cname.vercel-dns.com`) yang mudah dibaca
dan bisa disalin, status (menunggu DNS, terverifikasi, SSL aktif, gagal), tombol **Cek ulang**
dan **Hapus**. Gating paket ditegakkan di server (Premium berbayar, Luxury termasuk). Validasi
domain ketat: bukan IP, bukan domain platform sendiri, tidak duplikat → migrasi baru dengan
constraint unik.

## [x] 3 — Middleware host → undangan
> Selesai. Rewrite ke `/domain/{host}`, 404 netral, canonical/OG domain kustom.
> Bukti: `7ff1c0a`.
Header host dipetakan ke `invitations.custom_domain`; undangan dirender di domain itu. Host tak
dikenal → 404 netral. Domain utama tetap normal. Canonical dan OG memakai domain kustom bila
aktif.

## [x] 4 — Fallback
> Selesai + diuji: domain pending/gagal/dihapus tidak dipetakan, undangan tetap di domain utama.
Domain nonaktif/kedaluwarsa: undangan tetap bisa dibuka lewat domain utama.

## Aturan mengikat
- Dilarang `git add -A`, `git add .`, `git reset`, `git checkout --`, `git stash`, `git clean`,
  force push. Stage per berkas, periksa `git diff --stat`, push biasa.
- Tidak menyentuh produksi. Migrasi lama tidak diubah; perubahan skema hanya lewat migrasi baru.
- Jangan menampilkan nilai token. Jangan menandai terverifikasi tanpa bukti.
- Uji unit untuk pemetaan host + validasi, e2e area terdampak.
- Setelah selesai: `pnpm lint`, `pnpm typecheck`, unit + e2e, commit per bagian, push, lapor.
