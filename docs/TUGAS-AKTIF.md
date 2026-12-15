# TUGAS AKTIF — Antrean Kerja

> Berkas ini adalah **satu-satunya sumber urutan tugas**. Aturan pemakaian ada di `CLAUDE.md` §3.
> Kerjakan tugas pertama yang belum dicentang, satu per satu, sampai antrean habis atau ada
> instruksi berhenti. Tandai `[x]` setelah tugas benar-benar lulus lint, typecheck, tes terkait,
> build, commit, dan push.

Folder proyek: `D:/undangan digital resmi` (ada spasi — selalu pakai tanda kutip).
Remote: `https://github.com/wedlink-id/undangan-platform.git` (branch `main`).

## Aturan umum yang mengikat semua tugas

- Dilarang `git add -A`, `git add .`, `git reset`, `git checkout --`, `git stash`, `git clean`,
  force push, atau menulis ulang riwayat. Stage **per berkas**; periksa `git diff --stat` sebelum
  commit; push biasa.
- Jangan pernah menampilkan nilai kunci/rahasia di keluaran, log, atau pesan commit.
- **Jangan menyentuh produksi**: tidak ada perintah terhadap proyek Supabase produksi, Vercel,
  domain, atau pembayaran asli. Staging (`.env.local`) boleh dipakai untuk uji.
- **Status nyata per 2026-12-15**: Fase 0–15, 24–26D, 8A/8B, dan **20A (sebagian)** selesai.
  Yang **tidak boleh** dikerjakan tanpa perintah pemilik: **Fase 20B/20C, 22, 23, 27, 28**.
- Baca dokumen spesifikasi **satu kali** per tugas; jangan berulang-ulang.
- Tes unit dan e2e hanya pada area terdampak, `--workers=2`, log ke `tmp/`.
- Periksa ruang disk dan port 3000 sebelum menjalankan tes/build.
- Hapus `.next`, `test-results`, `playwright-report` setelah tiap tugas.
- Setelah tiap tugas: `pnpm lint`, `pnpm typecheck`, tes terkait, `pnpm build`, commit per bagian,
  push, centang di berkas ini, perbarui `docs/PROGRESS.md`, lalu langsung lanjut ke tugas berikutnya.
- Jika konteks hampir penuh atau kredit habis: selesaikan commit dengan state bersih, pastikan
  berkas ini mutakhir, lalu berhenti.

---

## [x] Q1 — Rapikan dokumen: centang T1–T4 dengan nama commit sebagai bukti, perbarui README.md bagian "Status fase" ke penomoran terkini (0–26D), selaraskan docs/ROADMAP.md dan PROGRESS.md.
> Selesai 2026-12-15. README memakai tabel fase 0–26D, ROADMAP punya kolom status + aturan
> pembatasan, PROGRESS mencatat Q1. Bukti T1–T4 ada di bagian **Arsip tugas selesai** di bawah.

## Arsip tugas selesai (antrean lama T1–T5)

- [x] **T1 — Kecepatan undangan publik** · bukti: `0ae41f1` *perf(invitation): render cover di
  server agar LCP di bawah 2,5 detik* + `7f9ac8b` *docs(progress): catat optimasi LCP cover Fase
  24A*. Cover (nama, tanggal, sapaan tamu, latar) dirender sebagai HTML server sebelum hidrasi.
- [x] **T2 — Fase 8B: pembayaran otomatis dengan adapter** · bukti: `cda4d86` *feat(payments):
  Midtrans Snap + webhook notifikasi (Fase 8B)* + `b03a05c` *docs(deploy): panduan Midtrans Snap +
  catat Fase 8B*. Jalur otomatis nonaktif tanpa kunci; transfer manual tetap jalan.
- [x] **T3 — Fitur pemasaran docs/22 tanpa akun luar** · bukti: `36ee291` *feat(katalog): kuis tema,
  bandingkan, dan favorit (Fase 26B)* + `c2208c1` docs, dan `e4445e0` *feat(beranda): kalkulator
  biaya, proses 4 langkah, jaminan, cuplikan vendor (Fase 26C)* + `35260cb` docs.
- [x] **T4 — Hero interaktif beranda sesuai docs/22** · bukti: `65e0780` *feat(hero): demo nama
  interaktif + rotasi tema otomatis (Fase 26A)* + `16ea4ec` docs.
- [ ] **T5 — Kirim WhatsApp massal tanpa gateway** → dipindahkan ke **Q2** (belum dikerjakan).

## [x] Q2 — T5 Kirim WhatsApp massal tanpa gateway: di Daftar tamu pilih banyak tamu lalu tampilkan antrean dengan tombol Berikutnya yang membuka wa.me satu per satu memakai template pesan yang bisa diedit (variabel sesuai docs/08), menandai status terkirim per tamu (disimpan di database lewat migrasi baru, RLS pemilik), mencegah kirim ganda, dan memberi opsi "tandai tidak terkirim". Unit dan e2e area tamu.
> Selesai 2026-12-15. Migrasi `20261215090000_guest_wa_status.sql`, `lib/guests/queue.ts`,
> `setGuestWaStatusAction`, panel antrean di tab WhatsApp. Unit 664 lulus, e2e `wa-queue` 8 lulus,
> `guests` 13 lulus + 1 skip.

## [x] Q3 — Verifikasi staging: pastikan 3 migrasi terbaru (storage_buckets, storage_buckets_fix, checkin_usher) dan migrasi baru Q2 sudah diterapkan di staging; jalankan pnpm test:integration dan tests/e2e/staging-real.spec.ts terhadap STAGING saja (tolak produksi). Laporkan hasil apa adanya, perbaiki akar masalah lewat migrasi baru. Hapus data uji sesudahnya.
> Selesai 2026-12-15. 19/19 migrasi terpasang (0 pending), integration 12/12 lulus, staging E2E 9/9 lulus,
> data uji (5 akun, 1 undangan, 2 berkas) dihapus.

## [x] Q4 — Fase 13C: tur onboarding bertahap (Lanjut/Cukup, sekali per fitur, bisa diulang dari Bantuan), asisten bantuan dengan maskot ORISINAL berupa SVG sederhana buatan sendiri (bukan burung hantu referensi), undo/redo minimal 20 langkah untuk aksi desain, riwayat versi sederhana (snapshot saat aktivasi dan manual, pulihkan versi). Aksesibilitas keyboard, kontras AA, reduced-motion, mobile 360–430px tanpa overflow. >>> BERHENTI dan lapor setelah Q4 karena saya harus memeriksa tampilan.
> Selesai 2026-12-15. Commit: `9d7cf76` (riwayat versi + migrasi), `35aaab0` (undo/redo 30 langkah),
> `3c9108b` (tur + asisten + maskot orisinal), `3f3c853` (e2e 14/14), `a827acf` (PROGRESS).
> Unit 671 lulus, e2e `onboarding-assistant` 14/14, `dashboard-frame` 33 lulus + 1 skip. Migrasi
> `20261215100000_invitation_versions.sql` terpasang di staging. **BERHENTI di sini** menunggu pemeriksaan tampilan.

## [ ] Q5 — Fase 16 sisa: tamu private (hanya terdaftar yang bisa membuka, ditegakkan di server), kunci desain oleh vendor, versi undangan per kelompok tamu lengkap (jadwal, bahasa, section), dan pengingat RSVP berbasis daftar (tanpa kirim otomatis, hanya antrean WhatsApp seperti Q2).

## [ ] Q6 — Fase 17 bilingual: UI 100% lewat i18n ID/EN, field EN opsional per section, tampilan EN, tombol "Terjemahkan" lewat adapter yang NONAKTIF tanpa kunci LLM dan memakai mock di tes. >>> BERHENTI dan lapor setelah Q6.

## [ ] Q7 — Fase 18 domain kustom: adapter Vercel Domains API (nonaktif tanpa VERCEL_API_TOKEN), UI instruksi DNS dan status verifikasi/SSL di Ekstra, pemetaan host ke undangan di middleware, fallback ke domain utama, uji dengan mock.

## [ ] Q8 — Fase 19 vendor lanjutan: tabel level, diskon, poin (ledger idempoten), kuota bundel, alur aktivasi oleh vendor (kuota, poin, bayar), kalkulator keuntungan di /vendor dari konfigurasi (angka di docs/17 hanya contoh), RLS lintas vendor. Uji lintas peran.

## [ ] Q9 — Hardening akhir: jalankan penuh lint, typecheck, test, e2e (--workers=2), themes:check, build produksi dengan env palsu (dan kontrol negatif tanpa Supabase), Lighthouse mobile pada beranda, /design, /pricelist, satu undangan publik; audit a11y ulang pada halaman baru; perbarui docs/DEPLOY-CHECKLIST.md dan PROGRESS.md. >>> BERHENTI dan lapor. Jangan mengerjakan apa pun setelah Q9.
