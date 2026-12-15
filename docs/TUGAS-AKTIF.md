# TUGAS AKTIF — Fase 17 (bilingual ID/EN)

> Sumber urutan tugas. Aturan umum: `CLAUDE.md` §3. Baca `docs/08` bagian 11 dan `docs/ROADMAP.md`
> Fase 17. Selesai: tes terkait, commit per bagian, push, lalu **BERHENTI** dan laporkan URL
> untuk memeriksa tampilan EN.

Folder proyek: `D:/undangan digital resmi` (ada spasi — selalu pakai kutip).
Remote: `https://github.com/wedlink-id/undangan-platform.git` (branch `main`).

## [~] 1 — UI lewat i18n ID/EN (belum 100%)
> Sebagian. Pemindai + ratchet ada (`node scripts/i18n-scan.mjs`, tes
> `src/lib/i18n/hardcoded.test.ts`); panel Versi grup sudah lewat kunci. Sisa **331**
> kemunculan di 101 berkas (jalur tema undangan 0). Bukti: `8ed2239`.
Pindahkan string Indonesia yang masih hardcode ke `src/lib/i18n/{id,en}.json`; paritas kunci dijaga
tes. Prioritas: dashboard (kerangka + panel) dan area tamu, lalu halaman publik yang paling sering
dibuka. Tambahkan pemindai agar jumlah string hardcode **tidak bertambah**.

## [x] 2 — Field EN opsional per section
> Selesai. Field EN + fallback Indonesia, gating Eksklusif+ di `sanitizeContentForPlan`.
> Bukti: `a0aec90`.
Nama mempelai, kutipan, cerita, acara, dan penutup punya field EN. Undangan tampil EN bila bahasa
EN dipilih **dan** field EN terisi; kosong → fallback ke ID. Gating **Eksklusif+** ditegakkan di
server (field EN dibuang untuk paket tanpa `bilingual`).

## [x] 3 — Tombol "Terjemahkan" (adapter nonaktif tanpa kunci)
> Selesai. Adapter nonaktif tanpa kunci, mock deterministik, action hanya mengisi field EN.
> Bukti: `972985c`. Adapter nyata belum diuji ke layanan asli.
`TranslationProvider` dengan env `TRANSLATE_PROVIDER` + kunci. Tanpa kunci → **nonaktif** dengan
pesan jelas, tanpa panggilan layanan luar. Mock deterministik dipakai di tes. Hasil hanya mengisi
field EN, bisa diedit sebelum disimpan.

## [x] 4 — Bahasa, OG, dan metadata
> Selesai. locale/alternate/content-language + konten OG sesuai bahasa. Bukti: `9981742`.
Pilihan bahasa (ID/EN) di Pengaturan + penanganan `lang` pada metadata & Open Graph (locale,
alternate), tanpa dobel konten.

## Aturan mengikat
- Dilarang `git add -A`, `git add .`, `git reset`, `git checkout --`, `git stash`, `git clean`,
  force push. Stage per berkas, periksa `git diff --stat`, push biasa.
- Tidak menyentuh produksi (Supabase produksi, Vercel, domain, pembayaran asli). Staging boleh.
- Jangan menampilkan nilai kunci/rahasia.
- Migrasi lama tidak diubah; perubahan skema lewat migrasi baru.
- Jangan menandai fitur "terverifikasi" tanpa bukti terhadap layanan nyata.
- Setelah selesai: `pnpm lint`, `pnpm typecheck`, unit + e2e terkait, commit per bagian, push, lapor.
