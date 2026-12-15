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
- Di awal setiap sesi atau setelah compaction, baca `docs/TUGAS-AKTIF.md`, kerjakan tugas pertama yang belum dicentang, jangan menawarkan menu, jangan mengerjakan fase di luar berkas itu, dan centang tugas yang selesai.
- Kerjakan **per fase** sesuai `docs/09-PROMPTS.md`. Jangan loncat fase.
- **Kenyataan status (2026-12-15)**: Fase 0–15, 24–26D, 8A/8B, dan **20A (sebagian)** sudah selesai. **Fase 20B/20C, 22, 23, 27, dan 28 tidak boleh dikerjakan tanpa perintah eksplisit pemilik proyek.**
- Sebelum menulis kode: tampilkan rencana singkat (file yang dibuat/diubah).
- Setelah selesai: jalankan `pnpm lint && pnpm typecheck && pnpm test` dan laporkan hasilnya.
- Commit kecil, pesan commit format: `feat(scope): deskripsi` / `fix(scope): ...`.
- Bahasa UI: Indonesia (default) dan Inggris (opsional per undangan). Komentar kode: Indonesia/Inggris singkat.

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
| 09-PROMPTS | Prompt siap pakai tiap fase |
| 10-CHECKLIST-QA | Daftar uji sebelum rilis |
| 11-DEPLOY | Deploy, domain, pembayaran, monitoring |
| 12-KATALOG-DAN-PRODUKSI-TEMA | Katalog banyak pilihan, keluarga+varian, 37 template, pipa mockup |
| 13-FITUR-DAN-MATRIKS-PAKET | Daftar fitur lengkap, matriks paket, add-on, prioritas |
| 14-WEBSITE-MARKETING | Beranda 14 section, harga, portofolio, SEO |
| 15-DASHBOARD-SPEC | Detail tiap menu dashboard (Tampilan, Tamu, Pengaturan, Ekstra) |
| 16-STUDIO-DRAG-DROP | Editor visual gaya Canva (fase lanjutan) |
| 17-VENDOR-RESELLER | Program vendor, level, poin, white-label |
| 18-BUKU-TAMU-HARI-H | Aplikasi usher, layar sapa, QR, laporan, reveal date |
| 19-SPEK-TEMPLATE-PER-KELUARGA | Storyboard tampilan 12 keluarga tema |
| 20-RISET-LANJUTAN-DAN-PARITAS | Temuan riset terbaru, tabel paritas, larangan hak cipta |
| 21-HALAMAN-DETAIL-TEMA-DAN-ONBOARDING | Detail tema, panel opsi demo, buat undangan tanpa password |
| 22-BERANDA-DAN-DIFERENSIASI | Hero interaktif, kuis tema, bandingkan, kalkulator |
| 23-REVEAL-DATE-SPEK | Video save the date dirender di browser |
| 24-BUKU-TAMU-PAKET-DAN-ALUR | Paket layanan & alur usher rinci |

## 5. Aturan hak cipta (tambahan)
Dokumen 12–19 terinspirasi riset produk sejenis. DILARANG menyalin nama tema, ilustrasi, foto, teks, maskot, atau musik berhak cipta dari situs lain. Semua aset harus orisinal atau berlisensi komersial.
