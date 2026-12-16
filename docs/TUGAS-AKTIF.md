# TUGAS AKTIF — Poles hero beranda (visual saja) — SEDANG DIKERJAKAN

> Aturan: `CLAUDE.md` §3. Jangan mengubah fitur atau arsitektur.
> Selesai: commit, push, lapor jujur, **BERHENTI**.

Folder: `D:/undangan digital resmi` (pakai kutip). Remote `wedlink-id/undangan-platform`, `main`.

## [ ] 1 — Judul hero
- Font serif display (Cormorant/Playfair yang sudah ada) + satu kata kunci script berwarna aksen, ukuran responsif.
- Judul baru: "Undangan pernikahan digital, cantik dan personal untuk setiap tamu" (kata kunci script: "personal").
- Subjudul tetap jelas dan singkat.

## [ ] 2 — Pratinjau HP di hero
- Hilangkan teks nama ganda (hanya satu nama pasangan di cover).
- Ornamen tidak terpotong di tepi bingkai.
- Tambah kedalaman: bayangan lembut, kilau halus.

## [ ] 3 — Foto mempelai / lengkung
- Bila ada foto di `public/demo/`, pakai sebagai foto mempelai (lengkung diisi foto).
- Bila kosong, isi lengkung dengan ilustrasi siluet pasangan SVG buatan sendiri yang halus, warna sesuai tema.
- Dokumentasikan nama berkas penimpa di `docs/ASET-DEMO.md`.

## [ ] 4 — Kontras & saturasi pratinjau
- Sesuaikan kontras/saturasi pratinjau agar tidak pucat tanpa mengubah tema aslinya (hanya bingkai & latar hero).

## [ ] 5 — Mobile & reduced-motion
- HP 360, 390, 430px: tanpa overflow, pratinjau proporsional, CTA terlihat tanpa gulir.
- Reduced-motion dihormati.

## [ ] 6 — Verifikasi & rilis
- `pnpm lint && pnpm typecheck`, tes terkait, Lighthouse mobile beranda (≥ 90, LCP < 2,5 dtk).
- Commit per berkas, push, lapor.

## Aturan mengikat
- Dilarang `git add -A`, `git add .`, `git reset`, `git checkout --`, `git stash`, `git clean`, force push. Stage per berkas, periksa `git diff --stat`.
- Tidak menyentuh produksi (Supabase produksi, Vercel, domain, pembayaran asli).
- Jangan menampilkan nilai rahasia; sebut nama variabel saja.
- Jangan menandai lulus tanpa bukti; tulis "tidak terverifikasi" bila alatnya tidak ada.
