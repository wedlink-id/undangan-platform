# TUGAS AKTIF — Poles hero beranda (visual saja) — SELESAI

> Aturan: `CLAUDE.md` §3. Jangan mengubah fitur atau arsitektur.
> Selesai: commit, push, lapor jujur, **BERHENTI**.

Folder: `D:/undangan digital resmi` (pakai kutip). Remote `wedlink-id/undangan-platform`.
Catatan: saat tugas ini berjalan, pemilik proyek membuat branch `v2` dan melakukan dua commit
(`9d6160c`, `961036b`) yang ikut menyimpan sebagian perubahan hero ini. Sisa perubahan
final di-commit terpisah di branch `v2`.

## [x] 1 — Judul hero
- H1 memakai serif display proyek (Playfair Display) + kata kunci script (Great Vibes)
  berwarna aksen (`text-primary`), ukuran fluid `clamp(1.9rem, 8.4vw, 3.15rem)`.
- Bunyi judul: "Undangan pernikahan digital, cantik dan *personal* untuk setiap tamu"
  (`HERO.title`, `HERO.titleAccent: 'personal'`, `HERO.titleTail` di `src/lib/marketing/copy.ts`).
- Subjudul (`HERO.lead`) tidak diubah.
- Catatan teknis: token `--f-display`/`--f-script` di `:root` siklik dengan `@theme inline`
  (Tailwind) sehingga `font-display`/`font-script` jatuh ke font sistem. Tidak mengubah token
  global (menghindari efek samping ke seluruh situs); hero memakai kelas `.hero-title-font` dan
  `.hero-script-font` di `src/app/globals.css`.

## [x] 2 — Pratinjau HP di hero
- Nama pasangan kini hanya satu (`data-testid="hero-name-preview"`) di kartu cover;
  overlay nama ganda dihapus.
- Bingkai ponsel: bezel gradasi gelap dengan ring highlight tipis, bayangan berlapis,
  halo warna tema di belakang ponsel, gloss diagonal halus di layar.
- Lengkung & ornamen berada di dalam margin aman (`HeroCoverArt` viewBox 300×380,
  sprig di dalam lengkung) — tidak terpotong tepi bingkai.

## [x] 3 — Foto mempelai / lengkung
- `src/app/page.tsx` membaca `demoPhotoPath('hero')` dan mengopernya ke `HeroSection`
  (`heroPhoto`); bila ada, lengkung diisi `<Image>` foto tersebut.
- `public/demo/` kosong → lengkung diisi ilustrasi siluet pasangan SVG buatan sendiri
  (`src/components/marketing/home/HeroCoverArt.tsx`), warnanya dari palet tema aktif
  (`heroPalette()` di `src/lib/marketing/featured.ts`).
- `docs/ASET-DEMO.md`: bagian baru §3 "Lengkung pratinjau hero beranda" menyebut
  `hero.webp` (dan ekstensi lain) sebagai berkas penimpa; §4–§5 bergeser nomornya.
- Diuji dengan menaruh sementara `public/demo/hero.webp` → `hasImg: 1, hasArt: 0`
  (berkas uji dihapus lagi; `public/demo/` kembali hanya `README.txt`).

## [x] 4 — Kontras & saturasi pratinjau
- Latar hero: gradasi krem-pink lembut + dua wash radial (pink & emas), bukan satu glow.
- Layar pratinjau memakai palet tema (`primary`, `accent`, `bg`, `onBg`) dengan cucian
  warna; lapisan foto/ilustrasi diberi `saturate(1.14) contrast(1.06)`. Aset tema asli
  tidak diubah.
- Tema 2 warna ([primary, bg]) mendapat aksen turunan (campur putih) agar ornamen tidak
  jadi bidang gelap pekat.

## [x] 5 — Mobile & reduced-motion
- Tanpa overflow horizontal di 360, 390, 430, 1280 (`scrollWidth === clientWidth`).
- Pratinjau proporsional: lebar 248px (360/390) / 264px (430) / 288px (desktop),
  rasio bingkai ±0,575 konsisten; kartu nama tetap di dalam layar untuk nama panjang.
- CTA utama & sekunder terlihat tanpa gulir di 360×640, 390×844, 430×932, 1280×900.
- Reduced-motion: rotasi tema berhenti (diuji 7 dtk tetap "Minimal Mono"), parallax
  `transform: none`, sheen animasi dihapus (gloss statis). Rotasi normal tetap jalan
  ("Minimal Mono" → "Rose Garden" setelah 6 dtk).

## [x] 6 — Verifikasi & rilis
- `pnpm lint` exit 0 (1 warning lama `src/app/api/cron/cleanup-drafts/route.test.ts:77`).
- `pnpm typecheck` exit 0.
- `pnpm test` **765 lulus / 78 berkas**, exit 0.
- E2E terkait `tests/e2e/marketing-site.spec.ts` + `tests/e2e/seo.spec.ts` (dua project):
  **108 lulus**, exit 0.
- Lighthouse mobile beranda (median 3×): **99 / 96 / 100** (median 99),
  LCP **1,37 / 1,41 / 1,43 dtk**, CLS **0,000**, A11y/BP/SEO 100.
- Catatan CLS: percobaan awal dengan font swap menimbulkan CLS 0,107 di lebar 412px
  (Playfair/Great Vibes jatuh ke fallback yang lebarnya beda → judul pindah baris).
  Diperbaiki dengan `@font-face` fallback terukur (`Hero Title Fallback` 112,92%,
  `Hero Script Fallback` 61,65%) + `pr-2.5 lg:pr-0` pada H1; LH kembali CLS 0,000.
- Commit per berkas di branch `v2` (lihat di bawah), push.

## Aturan mengikat
- Dilarang `git add -A`, `git add .`, `git reset`, `git checkout --`, `git stash`, `git clean`, force push. Stage per berkas, periksa `git diff --stat`.
- Tidak menyentuh produksi (Supabase produksi, Vercel, domain, pembayaran asli).
- Jangan menampilkan nilai rahasia; sebut nama variabel saja.
- Jangan menandai lulus tanpa bukti; tulis "tidak terverifikasi" bila alatnya tidak ada.
