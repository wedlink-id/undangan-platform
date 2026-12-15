# TUGAS AKTIF — Verifikasi Staging (bukan produksi)

> Berkas ini sumber urutan tugas. Aturan umum ada di `CLAUDE.md` §3 dan di bagian bawah.
> Tandai `[x]` hanya setelah benar-benar lulus atau setelah dilaporkan gagal apa adanya.

Folder proyek: `D:/undangan digital resmi` (ada spasi — selalu pakai kutip).
Remote: `https://github.com/wedlink-id/undangan-platform.git` (branch `main`).

**Target HANYA staging.** Kunci ada di `.env.local`; URL Supabase harus ber-ref
`paksqeozpqruxzjosqff`. Jika ref berbeda (mis. produksi), **berhenti** dan laporkan.

## [x] 1 — Migrasi
Pastikan semua migrasi lokal (termasuk `storage_buckets`, `storage_buckets_fix`, `checkin_usher`,
`guest_wa_status`, `invitation_versions`) sudah diterapkan di staging. Terapkan yang belum lewat
`pnpm db:push` dengan konfirmasi. Migrasi lama yang sudah diterapkan tidak boleh diubah.

> Selesai 2026-12-15. `supabase migration list` → **20 lokal = 20 remote, 0 pending** (target
> `aws-1-ap-northeast-2.pooler.supabase.com`, ref `paksqeozpqruxzjosqff`). Tidak ada yang perlu
> di-`db:push`; tidak ada migrasi lama yang diubah dan tidak ada migrasi baru (tidak ada
> kegagalan yang berakar di skema).

## [ ] 2 — Uji terhadap database nyata
1. `pnpm test:integration` terhadap staging.
2. `tests/e2e/staging-real.spec.ts` terhadap staging, ditambah skenario baru:
   - onboarding `/design/buat` (buat undangan dari halaman publik),
   - antrean WhatsApp massal (pilih tamu → status kirim tersimpan → tidak ada kiriman ganda),
   - usher PIN + check-in tamu hari H,
   - unggah bukti bayar oleh client lalu persetujuan admin.
Laporkan hasil **tiap skenario apa adanya**. Kegagalan diperbaiki di akar masalahnya lewat
migrasi **baru** (jangan mengubah migrasi lama).

> Selesai 2026-12-15. `pnpm test:integration` → **12/12 lulus**. `staging-real.spec.ts` →
> **11/11 lulus** (build produksi lokal, `E2E_STAGING=1`, `--workers=1`). Skenario baru:
> antrean WhatsApp massal (status kirim tersimpan, normalisasi 08xx→628xx, tanpa kirim ganda,
> tandai belum terkirim) dan usher PIN + check-in (`checkin_events` 1 baris, PIN salah ditolak).
> Onboarding `/design/buat` dan bukti bayar + persetujuan admin sudah ada dan ikut lulus.
> Kegagalan awal berasal dari harness (host `127.0.0.1` vs `localhost`; selektor `usher-guest-`
> yang juga cocok dengan `usher-guest-list`) — bukan bug aplikasi, jadi tidak ada perubahan skema.

## [x] 3 — Bersih-bersih
Hapus semua data uji: akun `stg-*`, undangan uji, dan berkas storage yang dibuat selama uji.

> Selesai 2026-12-15 lewat `scripts/staging-cleanup.mjs` (`pnpm staging:cleanup`): **20 akun,
> 6 undangan, 12 berkas** dihapus. Verifikasi akhir: 0 akun uji, 0 undangan, 0 berkas storage,
> 0 baris `checkin_events`. Skrip menolak berjalan bila project ref bukan staging.

## [x] 4 — Dokumen
Perbarui `docs/DEPLOY-CHECKLIST.md` dengan temuan. Tidak boleh ada nilai rahasia di berkas mana pun.

> Selesai 2026-12-15. `docs/DEPLOY-CHECKLIST.md` §3c/§3d diperbarui dan §3e baru berisi hasil
> verifikasi (migrasi 20/20, integration 12/12, E2E 11/11, kebersihan data), syarat host
> `E2E_BASE_URL` = host `NEXT_PUBLIC_APP_URL`, catatan build `next/font`, dan cacat kosmetik
> onboarding (`*Nama & *`). Tidak ada kunci/rahasia yang ditulis.

## Aturan mengikat
- Dilarang `git add -A`, `git add .`, `git reset`, `git checkout --`, `git stash`, `git clean`,
  force push. Stage per berkas, periksa `git diff --stat`, push biasa.
- Tidak ada perintah terhadap Supabase **produksi**, Vercel, domain, atau pembayaran asli.
- Jangan pernah menampilkan nilai kunci/rahasia (URL boleh, kunci tidak).
- Setelah selesai: `pnpm lint`, `pnpm typecheck`, tes terkait, commit per bagian, push, laporkan
  jujur apa yang lulus terhadap database nyata dan apa yang tidak, lalu **berhenti**.
