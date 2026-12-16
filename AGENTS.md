# AGENTS.md — Aturan tetap untuk OpenCode

Proyek: **Undangan Digital V2** — platform undangan pernikahan (Next.js, TypeScript, Supabase, pnpm). Kode sudah ada; tugasmu meningkatkan, bukan menulis ulang.

Balas dalam bahasa Indonesia yang sederhana.

## Awal setiap sesi
1. Baca `docs/v2/PROGRES.md`.
2. Baca hanya dokumen yang disebut pada prompt fase yang sedang dikerjakan.
3. Jika dokumen lama (`docs/00-*` sampai `docs/24-*`, `CLAUDE.md`, `TUGAS-AKTIF.md`) bertentangan dengan `docs/v2/`, **ikuti `docs/v2/`**.

## Cara kerja
- Satu fase per sesi. Jangan mengerjakan fase lain walau terlihat mudah.
- Sebelum menulis kode: tampilkan rencana singkat (berkas yang dibuat/diubah, risiko).
- Baca kode yang ada sebelum membuat yang baru. Pakai ulang komponen dan pustaka terpasang.
- Cek versi di `package.json` dan pakai API sesuai versi itu, bukan ingatan.
- Jika informasi penting tidak ada, tanyakan. Jangan mengarang.
- Selesai fase: laporkan, perbarui `PROGRES.md`, lalu **berhenti**.

## Aturan kode
- TypeScript strict, tanpa `any`, tanpa `@ts-ignore`.
- Validasi semua masukan dengan Zod di server.
- Server Component secara bawaan; `"use client"` hanya bila perlu.
- Animasi hanya `transform` dan `opacity`; hormati `prefers-reduced-motion`.
- Satu pustaka animasi saja (yang sudah terpasang).
- Teks pengguna tidak pernah dirender sebagai HTML.

## Aturan visual (tidak bisa ditawar)
- Ikuti `docs/v2/DESIGN-BRIEF.md`.
- **Dilarang membuat ilustrasi pengganti** dari kotak, lingkaran, gradasi, emoji, atau SVG buatan sendiri.
- Jika aset belum ada: berhenti, tulis daftar berkas yang kurang (nama, ukuran, sesuai `ASET.md`).
- Tidak ada layar kosong saat memuat, tidak ada bagian berlatar transparan, tidak ada tombol menindih menu.
- Jangan meniru nama tema, ilustrasi, atau teks situs lain.
- Jangan membuat testimoni, angka pengguna, atau notifikasi palsu.

## Database dan rahasia
- Ikuti `docs/v2/DATABASE.md`. Migrasi **hanya menambah**.
- Dilarang `drop`, `truncate`, `supabase db reset`, atau migrasi ke produksi tanpa izin tertulis.
- Jangan membaca, menampilkan, atau meng-commit nilai `.env*`. Cukup sebut nama variabelnya.
- `service_role` hanya di server.

## Verifikasi sebelum menyatakan selesai
```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```
Untuk perubahan tampilan: ambil tangkapan layar Playwright di 390×844 dan 1440×900 ke `test-results/visual/fase-N/`, periksa konsol bebas error.

Jangan menulis "selesai" bila ada perintah yang gagal atau belum dijalankan. Tulis apa adanya.

## Format laporan
1. Yang dikerjakan
2. Berkas berubah
3. Hasil lint / typecheck / test / build
4. Lokasi tangkapan layar
5. Yang belum atau butuh tindakan pemilik

## Git
Commit kecil: `feat(scope): …` / `fix(scope): …`. Jangan `push` tanpa diminta.
