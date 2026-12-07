# 09 — Prompt Siap Pakai (untuk Claude Code)

Cara pakai: buka proyek di Claude Code, pastikan `CLAUDE.md` & folder `docs/` ada, lalu tempel prompt **satu per satu berurutan**. Tunggu hasil lolos sebelum lanjut.

---
## FASE 0 — Setup
```
Baca CLAUDE.md dan semua file di docs/. Lalu inisialisasi proyek sesuai docs/02-TECH-STACK.md dan docs/04-STRUKTUR-FOLDER.md:
- Next.js 15 App Router + TypeScript strict + Tailwind 4 + pnpm
- shadcn/ui, Framer Motion (motion), GSAP, Lenis, Zod, React Hook Form, Zustand, TanStack Query
- Supabase JS client + `supabase` CLI sebagai devDependency (bukan global)
- ESLint, Prettier, Husky, Vitest, Playwright
- buat struktur folder lengkap (folder kosong beri .gitkeep), .env.example, README singkat
Tampilkan rencana dulu, lalu kerjakan. Akhiri dengan pnpm lint && pnpm typecheck.
```

## FASE 1 — Database & Auth
```
Implementasikan skema database di docs/04-STRUKTUR-FOLDER.md sebagai migrasi Supabase (supabase/migrations), termasuk tabel `plans` dan enum `plan_tier` tanpa `trial`. Tambahkan:
- RLS lengkap sesuai bagian "RLS ringkas"
- RPC public_invitation(slug) dan get_guest_by_code(invitation_id, code)
- seed.sql: 1 super_admin, 1 reseller, 1 client, 1 undangan contoh (Laras & Bima) dengan 10 tamu
- Supabase Auth (email+password, Google), middleware proteksi route dashboard/admin berdasarkan peran
- generate tipe TypeScript (`supabase gen types`) dan zod schema lengkap untuk `content` 16 section + `content_override` (docs/05), semua field opsional dengan default aman
- lapisan repository (interface + implementasi mock) supaya UI jalan tanpa kunci Supabase; implementasi Supabase menyusul tanpa mengubah UI
Tulis unit test untuk zod schema.
```

## FASE 2 — Inti sistem tema
```
Bangun themes/_core sesuai kontrak di docs/04 (ThemeManifest, ThemeTokens, SectionProps):
1. registry.ts dengan lazy import tema
2. ThemeRenderer: ambil invitation, muat tema via dynamic import, injeksi CSS variables dari tokens + invitation.design, render section sesuai section_order & section_visible, fallback ke _shared jika section tidak ada
3. Hook motion di themes/_core/motion (useReveal, useParallax, useScrollLock, usePageVisibility, Particles, LottieOrnament) sesuai docs/06
4. Mode preview (isPreview) yang menonaktifkan submit nyata
5. Tiga tema awal sebagai bukti ganti tema: "minimal-mono", "rose-garden", "burgundy-vintage" (aset placeholder dulu; opening burgundy memakai SVG/CSS)
Tes: ganti theme_slug pada undangan contoh → konten tetap, tampilan berubah.
```

## FASE 3 — Section generik (_shared)
```
Implementasikan semua 16 section di themes/_shared sesuai docs/05-SECTIONS.md dengan gaya netral yang membaca CSS variables. Pastikan: Cover dengan nama tamu & tombol Buka Undangan (memulai musik), Countdown, Events + Simpan ke Kalender (.ics & Google), Location, Gallery + Lightbox, RSVP (Zod + server action + rate limit Upstash), Wishes (pagination, moderasi), Gift (salin rekening), MusicFab, language switch ID/EN. Semua responsif 360–430px dan menghormati prefers-reduced-motion. Tulis test Playwright untuk alur RSVP dan ucapan.
```

## FASE 4 — Halaman publik & link personal
```
Buat route /[slug] dan /[slug]/[guestCode]:
- ISR/SSR, ambil via RPC, 404 elegan jika slug tidak ada, kode tamu salah → undangan umum
- generateMetadata: title "The Wedding of {A} & {B}", OG image dinamis via /api/og (nama + tanggal + foto)
- catat opened_at/open_count lewat server action non-blocking
- dukung ?to=Nama sebagai fallback
- desktop: tampil sebagai frame HP di tengah dengan latar blur
Optimasi: next/image, font preload hanya cover, lazy chunk tema.
```

## FASE 5 — Dashboard
```
Bangun dashboard di app/(dashboard)/configuration/[inv] meniru layout referensi (docs/01 bagian "Temuan"):
- Sidebar: Dasbor, Tampilan, Tamu, Pengaturan, Ekstra, Bantuan
- Dasbor: kartu sambutan + link undangan (salin/buka) + Bagikan + Ganti desain; banner status trial/aktif + tombol Aktifkan; progress "Persiapan undangan n/3"; kartu statistik (Konfirmasi hadir, Doa & ucapan, Buku tamu, Hadiah); kartu Versi undangan
- Panel kanan: live preview (iframe + postMessage, update real-time saat mengetik, debounce 150ms) dengan toggle HP/laptop
- Form per section memakai React Hook Form + Zod, autosave (debounce) + indikator "Tersimpan"
- Tampilan: pilih tema (grid katalog + filter), ganti warna/font, urutan & visibilitas section (drag & drop dengan dnd-kit), upload musik
- Pengaturan: slug (cek ketersediaan), bahasa, domain
Gating fitur per paket sesuai docs/01 (tampilkan ikon kunci + CTA upgrade).
```

## FASE 6 — Manajemen tamu
```
Implementasikan fitur Tamu lengkap (docs/05 bagian "Manajemen tamu"):
tabel dengan search/filter/sort/paginasi, tambah/edit/hapus, grup, impor CSV/XLSX (papaparse/xlsx, preview + validasi + deteksi duplikat), generate kode unik (8 char; Luxury: slug nama), salin link, tombol Kirim WhatsApp dengan template di docs/08 (editable), aksi massal, export CSV, status (belum dibuka / dibuka / RSVP). Uji dengan 1000 tamu — tabel harus tetap lancar (virtualisasi).
```

## FASE 7 — Katalog & demo tema
```
Buat halaman /design (katalog) meniru referensi: hero tema unggulan, grid kartu (sampul, badge, judul, deskripsi, tombol "Coba langsung" ke /design/coba/[slug] dan "Info desain"), filter kategori/gaya/warna/paket, bagian "Desain custom" dengan tombol WhatsApp. Halaman demo memuat data contoh Laras & Bima dan banner "Gunakan desain ini" → buat undangan dengan tema tersebut.
```

## FASE 8 — Membuat satu tema premium (ulangi per tema)
```
Buat tema "{slug}" sesuai docs/03 (bagian katalog) dan docs/06:
- manifest.ts, tokens.ts, sections/*, assets
- Opening bertipe "{opening}": {deskripsi efek}
- Animasi per section sesuai docs/06 (intensitas medium; high hanya partikel/3D yang di-lazy load)
- Palet: {warna}; font: {font display/script/body}
- Aset dari public/themes/{slug}/ (jika belum ada, buat placeholder dan daftar aset yang harus saya sediakan beserta ukuran)
Checklist wajib: docs/03 bagian 7 + docs/10. Tampilkan screenshot Playwright di 390px.
```
Contoh isian: `javanese-3d` → opening "gate": "gerbang candi membelah, zoom masuk, kabut & kupu-kupu Lottie"; `burgundy-vintage` → "envelope": "segel pecah, flap terbuka, surat naik jadi layar"; `isometric-village` → "character-select" dengan PixiJS.

## FASE 9 — Pembayaran & paket
```
Integrasikan Midtrans Snap: pilih paket (Basic/Premium/Eksklusif/Luxury) per undangan, harga dari konfigurasi (bukan hardcode), biaya admin Rp5.500 untuk pembayaran otomatis, transfer manual dengan upload bukti + approval admin, webhook /api/webhooks/midtrans (verifikasi signature, idempotent), update status undangan → active, aktif selamanya. Trial 3 hari. Gating fitur dari plan.
```

## FASE 10 — Admin & reseller
```
Panel /admin: CRUD tema (publish/unpublish, tier, urutan), kelola paket & harga, user & reseller, semua undangan, pesanan, daftar kata terlarang. Reseller hanya melihat undangan miliknya/kliennya. Tambahkan fitur "Duplikat undangan" dan "Pindahkan kepemilikan ke client".
```

## FASE 11 — Fitur lanjutan
```
Implementasikan berurutan (satu PR per item): (1) versi undangan per grup tamu, (2) QR tiket + halaman scan check-in (html5-qrcode) + layar sapa realtime Supabase, (3) domain kustom via Vercel Domains API, (4) cover video, (5) live streaming embed, (6) statistik kunjungan & grafik di Dasbor, (7) bilingual ID/EN, (8) kamera sekali pakai.
```

## FASE 12 — Hardening & rilis
```
Jalankan docs/10-CHECKLIST-QA.md penuh: audit Lighthouse mobile, a11y, keamanan RLS (coba akses lintas tenant), rate limit, uji E2E Playwright (daftar → buat undangan → tamu → RSVP), Sentry, lalu siapkan deploy sesuai docs/11-DEPLOY.md. Laporkan temuan & perbaiki.
```

---
## PROMPT BANTU

### Debug/perbaikan
```
Bug: {deskripsi + langkah reproduksi}. Cari akar masalah dulu (jangan langsung tambal), jelaskan, perbaiki minimal, tambahkan test regresi.
```
### Review performa tema
```
Audit tema {slug}: ukur bundle, LCP/CLS, jumlah layer animasi, fps dengan CPU throttle 4×. Berikan daftar perbaikan berprioritas dan terapkan yang aman.
```
### Menulis Love Story dengan AI (fitur di editor)
```
Kamu penulis undangan pernikahan Indonesia. Tulis {n} bagian love story hangat, sopan, singkat (2–3 kalimat per bagian) dari data: nama {A} & {B}, bertemu {tahun/cara}, momen penting {…}, gaya {islami/umum/lucu}. Keluaran JSON [{"date":"","title":"","text":""}]. Jangan mengarang fakta di luar data.
```
### Aset ilustrasi (generator gambar)
```
Ilustrasi pintu gerbang candi Jawa berukir kayu jati dari depan, simetris, gaya digital painting hangat, detail ukiran emas, kabut lembut, bunga melati & anggrek di bawah, latar transparan terpisah per layer (pintu kiri, pintu kanan, latar candi), portrait 9:16, tanpa teks, tanpa orang, resolusi tinggi
```
```
Amplop vintage warna burgundy dengan segel lilin emas, renda halus, tekstur kertas, foto-foto hitam putih tersebar, tampak atas, flat lay, 9:16, tanpa teks
```
```
Taman rumah kaca gaya cat air (watercolor), air mancur, bunga hydrangea & mawar, pastel lembut, tanpa orang, 9:16, ruang kosong di tengah untuk teks
```
Selalu minta **layer terpisah / latar transparan** agar bisa di-parallax.

### Prompt "tema baru cepat" (variasi warna tanpa ngoding)
```
Buat 5 varian token warna & font untuk tema {slug} (romantis, sage, navy-gold, dusty-rose, monokrom) sebagai preset di manifest. Pastikan kontras teks ≥ 4.5:1.
```
