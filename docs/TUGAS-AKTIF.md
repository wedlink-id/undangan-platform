# TUGAS AKTIF — Fase 16 sisa (tamu private, kunci desain, versi grup, pengingat RSVP)

> Sumber urutan tugas. Aturan umum: `CLAUDE.md` §3. Baca `docs/05` bagian **Link personal** &
> **Manajemen tamu**, `docs/13` (matriks paket), `docs/17` bagian 2.
> Selesai: commit per bagian, push, lapor, **berhenti**.

Folder proyek: `D:/undangan digital resmi` (ada spasi — selalu pakai kutip).
Remote: `https://github.com/wedlink-id/undangan-platform.git` (branch `main`).

## [x] 1 — Tamu private (Premium+)
> Selesai. RPC + trigger database, halaman netral tanpa nama, form Tamu → Private, gating Premium.
> Bukti: `2278b6b`, migrasi `20261215120000` (staging 22/22), e2e `private-guests`.
Hanya tamu terdaftar dengan **kode valid** yang bisa membuka undangan. Tanpa kode → halaman
netral "undangan ini privat" **tanpa** membocorkan isi atau nama. Ditegakkan di **server dan RPC**
(RLS/RPC, bukan hanya UI). Pengaturan per undangan di **Tamu → Private**.

## [x] 2 — Kunci desain oleh vendor
> Selesai. Ditola di tiga server action (draf desain, section, tema); UI menampilkan penjelasan
> dan mengunci area kontrol. Bukti: `ccffb8b`, e2e `design-lock`, unit `design-lock.test.ts`.
Vendor bisa melarang klien mengubah desain (`vendors.allow_client_design = false`). Ditegakkan di
**server action** (simpan desain/tema/section ditolak) dan **UI** menampilkan penjelasan.

## [x] 3 — Versi undangan per kelompok tamu (Luxury)
> Selesai. Override bahasa + section + acara, editor di Tamu → Versi, pratinjau lewat anggota
> grup, gating Luxury ditegakkan di server. Bukti: `15472c2`, e2e `group-versions`.
`content_override` sudah ada; lengkapi **jadwal (acara + tanggal)**, **bahasa**, dan
**visibilitas section** per kelompok, UI di **Tamu → Versi**, dan **pratinjau per kelompok**.
Gating **Luxury**.

## [x] 4 — Pengingat RSVP berbasis daftar
> Selesai. Filter tamu belum merespons → antrean WhatsApp yang sudah ada, tanpa kirim otomatis.
> Bukti: `b3f673b`.
Filter tamu yang **belum merespons** (`rsvp_status = pending`) lalu masukkan ke **antrean WhatsApp**
(komponen antrean yang sudah ada), tanpa pengiriman otomatis.

## [x] Uji wajib
> Selesai. RLS/server private diuji di repository mock (tanpa kode, kode salah, kode valid,
> client lain ditolak) + E2E lintas peran; tamu private staging belum diuji.

RLS + server untuk tamu private (**kode salah**, **tanpa kode**, **kode valid**) dan **lintas peran**
(pemilik, vendor, client lain, anon).

## Aturan mengikat
- Dilarang `git add -A`, `git add .`, `git reset`, `git checkout --`, `git stash`, `git clean`,
  force push. Stage per berkas, periksa `git diff --stat`, push biasa.
- Tidak menyentuh produksi (Supabase produksi, Vercel, domain, pembayaran asli). Staging boleh.
- Jangan menampilkan nilai kunci/rahasia.
- Migrasi lama tidak diubah; perubahan skema lewat migrasi baru.
- Setelah selesai: `pnpm lint`, `pnpm typecheck`, unit + e2e terkait, commit per bagian, push, lapor.
