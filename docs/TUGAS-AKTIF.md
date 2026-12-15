# TUGAS AKTIF — Antrean Kerja

> Berkas ini adalah **satu-satunya sumber urutan tugas**. Aturan pemakaian ada di `CLAUDE.md` §3.
> Kerjakan tugas pertama yang belum dicentang, satu per satu, sampai antrean habis atau ada
> instruksi berhenti. Tandai `[x]` setelah tugas benar-benar lulus lint, typecheck, tes terkait,
> build, commit, dan push.

Folder proyek: `D:/undangan digital resmi` (ada spasi — selalu pakai kutip).
Remote: `https://github.com/wedlink-id/undangan-platform.git` (branch `main`).

## Aturan umum yang mengikat semua tugas

- Dilarang `git add -A`, `git add .`, `git reset`, `git checkout --`, `git stash`, `git clean`,
  force push, atau menulis ulang riwayat. Stage **per berkas**; periksa `git diff --stat` sebelum
  commit; push biasa.
- Jangan pernah menampilkan nilai kunci/rahasia di keluaran, log, atau pesan commit.
- **Jangan menyentuh produksi**: tidak ada perintah terhadap proyek Supabase produksi, Vercel,
  domain, atau pembayaran asli. Staging (`.env.local`) boleh dipakai untuk uji.
- **Status nyata per 2026-12-15**: Fase 0–15, 24–26D, 8A/8B, 20A (sebagian), dan 13C selesai.
  Yang **tidak boleh** dikerjakan tanpa perintah pemilik: **Fase 20B/20C, 22, 23, 27, 28**.
- Baca dokumen spesifikasi **satu kali** per tugas; jangan berulang-ulang.
- Tes unit dan e2e hanya pada area terdampak, `--workers=2`, log ke `tmp/`.
- Periksa ruang disk dan port 3000 sebelum menjalankan tes/build.
- Hapus `.next`, `test-results`, `playwright-report` setelah tiap tugas.
- Setelah tiap tugas: `pnpm lint`, `pnpm typecheck`, tes terkait, `pnpm build`, commit per bagian,
  push, centang di berkas ini, perbarui `docs/PROGRESS.md`, lalu lanjut ke tugas berikutnya.
- Jika konteks hampir penuh atau kredit habis: selesaikan commit dengan state bersih, pastikan
  berkas ini mutakhir, lalu berhenti.

---

## [x] A — Rapikan dokumen

Centang T1–T4 lama dengan nama commit sebagai bukti (T1: `0ae41f1` + `7f9ac8b`, T2: `cda4d86`,
T3: `e4445e0`, T4: Fase 26A), perbarui `README.md` bagian **"Status fase"** ke penomoran terkini,
selaraskan `docs/ROADMAP.md` dan `docs/PROGRESS.md` dengan kenyataan di `git log`.

> Selesai 2026-12-15. Bukti tiap tugas dicek ulang dengan `git log -1`: **T1** `0ae41f1` +
> `7f9ac8b` · **T2** `cda4d86` · **T3** `e4445e0` (26C) + `36ee291`/`c2208c1` (26B) · **T4** `65e0780`
> (26A) + `16ea4ec`. README "Status fase" kini 0–26D dengan 13C ✅ dan 16 🟡; ROADMAP baris tabel,
> catatan status, bagian naratif 13C/16, dan tabel paritas diselaraskan; PROGRESS mencatat sesi ini.
> Commit: `c7d49a9` (README + ROADMAP) dan catatan PROGRESS di commit docs berikutnya.

## [x] B — Kirim WhatsApp massal tanpa gateway

Di Daftar tamu, pilih banyak tamu lalu tampilkan antrean dengan tombol Berikutnya yang membuka
`wa.me` satu per satu memakai template pesan yang bisa diedit (variabel sesuai `docs/08`,
normalisasi nomor `08xx` → `628xx`), menandai status terkirim per tamu (disimpan di database lewat
migrasi baru dengan RLS pemilik), mencegah kirim ganda, dengan opsi **"tandai belum terkirim"** dan
**filter status**. Tanpa API pihak ketiga. Uji unit dan e2e area tamu.

> Selesai 2026-12-15. Dasar fitur sudah ada (Q2: `f52199d`, `91698bd`, migrasi
> `20261215090000_guest_wa_status.sql` — sudah terpasang di staging). Ditambahkan: **filter status**
> (Semua/Belum/Sudah/Tidak terkirim + jumlah) dan **tandai belum terkirim** (status `belum` diterima
> server action; constraint DB sudah mengizinkannya, jadi tidak perlu migrasi baru). Commit:
> `0b57a9b`. Uji: unit **674 lulus**, e2e `wa-queue` + `guests` **21 lulus + 1 skip** (desktop +
> mobile 390), lint/typecheck/build bersih. E2E dijalankan pada repository mock, bukan staging.
