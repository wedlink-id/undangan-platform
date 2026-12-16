# Scope — V2

Terkait: [PRD](PRD.md) · [Prompt OpenCode](../../PROMPT-OPENCODE.md)

## Titik awal

Proyek yang sudah ada: Next.js + TypeScript + Supabase, pnpm, Vitest, Playwright, Vercel. V2 **memperbaiki dan meningkatkan**, bukan menulis ulang. Kode yang berfungsi dipertahankan.

## Rilis 1 — "Indah dan bisa dijual" (P0)

**Masuk:**
- Perbaikan bug dari rekaman.
- Token desain dan komponen dasar.
- Mesin tema berlapis + 6 tema unggulan (boleh rilis dengan minimal 3 tema yang sudah lolos).
- Demo undangan dan tampilan desktop baru.
- Beranda dan katalog baru.
- Buat instan, editor dengan pratinjau langsung.
- Tamu, tautan bernama, kirim WhatsApp.
- RSVP, ucapan, amplop digital.
- Pesan paket (transfer manual) + verifikasi admin.
- Performa, keamanan (RLS), tes, deploy.

**Sembunyikan sementara** (kode boleh tetap ada, tautan dan menu dimatikan lewat feature flag): Reveal Date, Buku Tamu (menu), Acara lain, label "Segera hadir", tema yang asetnya belum lengkap.

## Rilis 2 — "Nyaman dikelola" (P1)

Impor Excel/CSV, ekspor rekap, riwayat versi, dua bahasa, payment gateway, kolaborator, tema tambahan (target 12).

## Rilis 3 — "Hari-H dan reseller" (P2)

Buku tamu QR + layar sapa + antre offline, program vendor penuh, denah meja.

## Di luar lingkup V2

- Studio drag-and-drop bebas seperti Canva (mahal; nilai lagi setelah rilis 2). Jika sudah ada sebagian, bekukan.
- Photobooth AI, disposable camera, video Reveal Date otomatis.
- Aplikasi native.
- WhatsApp blast otomatis lewat API (rilis 1 memakai tautan `wa.me` satu per satu).

## Batasan

- Tidak menambah pustaka baru jika fungsi sudah dipenuhi pustaka terpasang.
- Tidak menghapus tabel, kolom, atau data yang ada. Migrasi hanya menambah.
- Tidak meniru aset, nama tema, atau teks pesaing.

## Definisi selesai (berlaku untuk semua fase)

1. `pnpm lint`, `pnpm typecheck`, `pnpm test` lulus.
2. `pnpm build` berhasil.
3. Diuji di 390×844 dan 1440×900, tangkapan layar tersimpan.
4. Tidak ada error di konsol.
5. `docs/v2/PROGRES.md` diperbarui.
6. Commit kecil dengan format `feat(scope): …` / `fix(scope): …`.

## Kebutuhan dari pemilik (tidak bisa dikerjakan AI)

| Butuh | Sebelum fase |
|---|---|
| Aset Rose Garden | 5 |
| Aset 5 tema lain | 6 |
| Musik berlisensi | 6 |
| Nomor rekening & nomor WhatsApp admin | 14 |
| Domain, akun Vercel & Supabase produksi | 17 |
