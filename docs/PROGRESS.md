# PROGRESS — Undangan Digital

Catatan singkat tiap fase: apa yang jadi, hasil uji, dan yang belum.

## Fase 5A — Kerangka dashboard + live preview (commit 3975743)
- Jadi: sidebar/tab bar, Dasbor (kartu sambutan, status, progress 3 langkah, 4 statistik), `/preview/[inv]` via postMessage (origin + Zod, debounce 150 ms), draft store Zustand + autosave, buat undangan + cek slug, isolasi tenant.
- Uji: lint/typecheck bersih; 165 unit; 93 e2e lulus (5 skip); build sukses.
- Belum: form konten lengkap, katalog tema.

## Fase 5B — Editor konten, Tampilan, Pengaturan (commit 917b5c8)
- Jadi: form 12 section (Zod + store + autosave), upload `sharp` → WebP + crop 3:4 + hapus EXIF (adapter storage lokal), katalog tema + filter + ganti tema, warna/font/motion + cek kontras WCAG, urutan & visibilitas dnd-kit, musik (pustaka + unggah Premium+), Pengaturan (slug/bahasa/privasi/zona waktu/duplikat/hapus), wizard 3 langkah, gating paket di server.
- Uji: 193 unit; 115 e2e lulus (5 skip); build sukses.
- Belum: berkas MP3 pustaka (`docs/ASET-MUSIK.md`), adapter Supabase Storage, halaman katalog publik.

## Fase 6 — Manajemen tamu (commit menyusul)
- Jadi:
  - Tabel tamu dengan search, filter status/grup, sort, paginasi 25/halaman, **virtualisasi** (render ~12 baris dari 1000).
  - Tambah/edit/hapus, aksi massal (hapus, pindah grup, salin link), export CSV (BOM, aman untuk Excel).
  - Grup tamu + **versi isi per grup** (label cover & pilihan acara), override disimpan di server.
  - Impor CSV/XLSX (papaparse + SheetJS): pratinjau, validasi, deteksi duplikat dalam file & terhadap data lama, grup otomatis, batas 1000 baris.
  - Kode unik per tamu (acak, Luxury memakai slug nama), tombol "buat ulang kode".
  - Link personal + tombol WhatsApp dengan template editable (localStorage per undangan), normalisasi 08xx → 628xx.
  - Status: belum dibuka / dibuka / sudah RSVP / hadir / tidak / ragu.
  - Kuota tamu per paket divalidasi ulang di server action (bukan hanya UI).
- Uji: 211 unit; e2e `tests/e2e/guests.spec.ts` 7 lulus (desktop) & 6 lulus + 1 skip (mobile), termasuk impor 1000 tamu dan penolakan kuota Basic (50).
- Belum: QR check-in/scan (Fase 11), export PDF, pengiriman WhatsApp otomatis (tetap buka wa.me), deduplikasi berdasarkan nomor telepon (saat ini nama).
