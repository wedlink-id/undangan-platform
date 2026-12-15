# TUGAS AKTIF — Fase 13C (tur, asisten, undo/redo, riwayat versi)

> Sumber urutan tugas. Aturan umum: `CLAUDE.md` §3. Baca `docs/15` bagian 1 & 8 dan `docs/ROADMAP.md`
> Fase 13C. Selesai: tes terkait, commit per bagian, push, **BERHENTI** dan laporkan URL untuk
> diperiksa tampilannya.

Folder proyek: `D:/undangan digital resmi` (ada spasi — selalu pakai kutip).
Remote: `https://github.com/wedlink-id/undangan-platform.git` (branch `main`).

## [x] 1 — Tur onboarding bertahap
> Selesai. Titik langkah (6), Lanjut/Cukup/Selesai, Esc menutup, status per **pengguna**
> dan per **fitur** (`src/lib/dashboard/tour.ts`), mulai dari langkah yang belum dilihat,
> diulang dari Bantuan. Bukti: `d857a65`, `14c0a1c`, `917e2f1`.
Balon dengan **titik langkah**, tombol **Lanjut** dan **Cukup**; muncul **sekali per fitur**,
status disimpan **per pengguna**, bisa diulang dari menu Bantuan.

## [x] 2 — Asisten bantuan
> Selesai. Pojok kanan bawah, maskot orisinal SVG (amplop bersayap daun), balon sapaan sekali
> per akun di Dasbor (menyingkir saat tur terbuka), "Diam dulu" diingat
> (`src/lib/dashboard/assistant.ts`). Bukti: `d857a65`, `14c0a1c`.
Pojok **kanan bawah**, maskot **ORISINAL** (SVG sederhana buatan sendiri, bukan burung hantu /
karakter referensi), **balon sapaan**, tombol **"Diam dulu"** yang diingat.

## [x] 3 — Undo/redo
> Selesai. 30 langkah untuk desain **dan konten** (tombol, Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z),
> aman terhadap autosave (guard `revision`) dan konflik `updated_at` (tombol nonaktif + pesan).
> Bukti: `14c0a1c`, uji e2e `917e2f1`.
Minimal **20 langkah** untuk aksi desain **dan konten** (Ctrl+Z, Ctrl+Y, tombol di bilah bawah),
tidak menabrak autosave dan penanganan konflik `updated_at`.

## [x] 4 — Riwayat versi sederhana
> Selesai. Snapshot aktivasi + "Simpan versi", daftar di Pengaturan → Lainnya, pulihkan dengan
> konfirmasi, RLS pemilik, **batas 20 versi** lewat migrasi baru
> `20261215110000_invitation_versions_cap.sql` (diterapkan di staging, 21/21).
> Bukti: `abad653`.
Snapshot **otomatis saat aktivasi** dan saat pemilik menekan **"Simpan versi"**; daftar versi di
**Pengaturan → Lainnya**; **pulihkan versi dengan konfirmasi**; **migrasi baru**, **RLS pemilik**,
**batas 20 versi per undangan**.

## [x] 5 — Aksesibilitas & i18n
> Selesai. Teks komponen baru lewat i18n ID/EN (497 kunci, tes paritas), tap target ≥44px,
> `motion-reduce`, aria-label berhitung langkah, uji overflow 360px & 430px.
> Bukti: `d857a65`, `14c0a1c`, `917e2f1`.
Keyboard, kontras **AA**, tap target **44px**, **reduced-motion**, mobile **360–430px** tanpa
overflow. **Teks lewat i18n** (`src/lib/i18n`, ID + EN).

## Aturan mengikat
- Dilarang `git add -A`, `git add .`, `git reset`, `git checkout --`, `git stash`, `git clean`,
  force push. Stage per berkas, periksa `git diff --stat`, push biasa.
- Tidak menyentuh produksi (Supabase produksi, Vercel, domain, pembayaran asli). Staging boleh
  dipakai untuk uji.
- Jangan menampilkan nilai kunci/rahasia.
- Migrasi lama yang sudah diterapkan **tidak boleh diubah**; perubahan skema lewat migrasi baru.
- Setelah selesai: `pnpm lint`, `pnpm typecheck`, tes terkait, commit per bagian, push, lalu
  **BERHENTI** dan laporkan daftar URL + apa yang sudah/belum lulus.
