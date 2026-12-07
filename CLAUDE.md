# CLAUDE.md — Aturan Utama Proyek "Undangan Digital Platform"

> File ini WAJIB dibaca Claude Code di awal setiap sesi. Baca juga `docs/01-PRD.md` s/d `docs/11-DEPLOY.md` sesuai kebutuhan tugas.

## 1. Apa yang kita bangun
Platform (SaaS) undangan pernikahan digital, seperti our-wedding.link:
- **Katalog tema** banyak pilihan (adat, islami, floral, minimalis, luxury, vintage, game, dll.), semua **full animasi**.
- **Dashboard editor**: owner/reseller (saya) membuat undangan untuk client, memilih tema, mengganti tema kapan saja **tanpa coding ulang**, mengedit konten, warna, font, musik, foto, dan **daftar tamu**.
- **Link personal per tamu**: `domain.com/{slug-undangan}/{kode-tamu}` → tampil "Kepada Yth. Bapak/Ibu Budi" + nama tamu di cover.
- RSVP, ucapan/doa, amplop digital, buku tamu, countdown, peta, galeri, musik, live streaming.

## 2. Prinsip tak boleh dilanggar
1. **Tema = data + komponen, BUKAN halaman hardcode.** Konten undangan disimpan di database (JSON), tema hanya "kulit" yang membaca data itu. Ganti tema = ganti `theme_id`, konten tidak hilang.
2. **Mobile-first** (360–430px adalah target utama; 90% tamu buka dari HP). Desktop tampil sebagai frame HP di tengah.
3. **Performa dulu**: LCP < 2.5 dtk di 4G, animasi 60fps, aset dioptimasi (lihat `docs/07`).
4. **Aksesibilitas animasi**: hormati `prefers-reduced-motion`.
5. **TypeScript strict**, tanpa `any`. Validasi semua input dengan Zod.
6. **Keamanan**: Row Level Security (RLS) Supabase aktif di semua tabel; tamu tidak bisa membaca data tamu lain.
7. Jangan membuat library baru jika sudah ada di `docs/02-TECH-STACK.md`.
8. Setiap fitur baru harus lolos `docs/10-CHECKLIST-QA.md`.

## 3. Cara kerja
- Kerjakan **per fase** sesuai `docs/09-PROMPTS.md`; urutan & prioritas fase mengikuti `docs/ROADMAP.md` (JANGAN kembali ke penomoran lama: Fase 8 = tema premium, 9 = pembayaran, dst sudah diganti). Jangan loncat fase.
- Sebelum menulis kode: tampilkan rencana singkat (file yang dibuat/diubah).
- Setelah selesai: jalankan `pnpm lint && pnpm typecheck && pnpm test` dan laporkan hasilnya.
- Commit kecil, pesan commit format: `feat(scope): deskripsi` / `fix(scope): ...`.
- Bahasa UI: Indonesia (default) dan Inggris (opsional per undangan). Komentar kode: Indonesia/Inggris singkat.

### Lingkungan kerja (WAJIB)
- **Windows + bash (Git Bash).** Jangan memakai `python`/`python3` atau path `/tmp`: keduanya tidak tersedia.
- Skrip bantu sementara: **Node `.mjs`** yang dijalankan `node <file>.mjs` dari root proyek, dan simpan berkas
  sementara (screenshot, log, data uji) di folder **`tmp/` di dalam proyek** (`tmp/` sudah masuk `.gitignore`).
- Jalankan perintah panjang (build, e2e, mockup) di latar belakang dengan log di `tmp/*.log`, lalu baca log itu.

## 4. Peta dokumen
| File | Isi |
|---|---|
| 01-PRD | Tujuan, user, fitur, paket/harga, alur |
| 02-TECH-STACK | Bahasa & library, alasan, versi |
| 03-DESIGN-SYSTEM | Token warna, font, spacing, komponen, 24+ tema |
| 04-STRUKTUR-FOLDER | Struktur proyek + skema database |
| 05-SECTIONS | Spesifikasi tiap section undangan |
| 06-ANIMASI | Library animasi, opening, partikel, aturan performa |
| 07-ASET-FOTO-VIDEO | Format, ukuran, kompresi, storage |
| 08-KONTEN | Template kalimat, ayat, doa, copywriting |
| 09-PROMPTS | Prompt siap pakai tiap fase (penomoran mengikuti ROADMAP) |
| 10-CHECKLIST-QA | Daftar uji sebelum rilis |
| 11-DEPLOY | Deploy, domain, pembayaran, monitoring |
| **ROADMAP** | **Sumber kebenaran urutan fase (7x → 8A → 9 → 10A …), prioritas P0/P1/P2, gap analysis** |
| 12 | Katalog & pabrik tema (keluarga + varian, pipa mockup, admin tema) |
| 13 | Matriks paket & fitur, alur status undangan, prioritas P0/P1/P2 |
| 14 | Website marketing: peta halaman, 14 section beranda, SEO |
| 15 | Spesifikasi dashboard per menu |
| 16 | Studio drag & drop (P2) |
| 17 | Program vendor/reseller |
| 18 | Buku tamu digital hari H + Reveal Date |
| **19** | **STORYBOARD WAJIB tiap tema baru** (12 keluarga, opening, gerak, preset tata letak, aset) |
| ASET-TEMA / ASET-MUSIK | Daftar aset yang harus disediakan pemilik proyek |
