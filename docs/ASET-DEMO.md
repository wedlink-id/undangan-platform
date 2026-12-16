# ASET-DEMO — Foto contoh "Laras & Bima"

Halaman demo (`/design/coba/[slug]`), pratinjau tema, dan mockup katalog memakai
satu set foto contoh agar semua tema terlihat hidup. Semua foto dibaca dari
**`public/demo/`**; tidak ada gambar contoh dari situs lain.

## 1. Nama berkas yang dibaca

| Berkas (salah satu ekstensi) | Dipakai untuk | Rasio | Ukuran disarankan |
|---|---|---|---|
| `cover.webp` | latar halaman cover | 3:4 potret | 1080×1440 |
| `hero.webp` | foto pasangan di bagian hero, termasuk lengkung pratinjau HP di beranda | 4:5 potret | 1080×1350 |
| `bride.webp` | foto mempelai wanita | 3:4 potret | 900×1200 |
| `groom.webp` | foto mempelai pria | 3:4 potret | 900×1200 |
| `gallery-1.webp` | foto galeri pertama | 4:5 potret | 1080×1350 |
| `gallery-2.webp` | foto galeri kedua | 4:5 potret | 1080×1350 |

Ekstensi yang diterima, berurutan prioritas: `.webp`, `.avif`, `.jpg`, `.jpeg`, `.png`.
Berkas WebP kualitas 80–85 sudah cukup (≤ 250 KB per foto).

## 2. Cara menimpa

1. Simpan berkas dengan nama di atas ke `public/demo/`.
2. Muat ulang halaman demo (`/design/coba/rose-garden`). Tidak perlu build ulang,
   tidak perlu mengatur env.
3. Berkas yang belum ada otomatis memakai **seni pengganti prosedural**.

## 3. Lengkung pratinjau hero beranda

Pratinjau HP di hero beranda (`src/components/marketing/home/HeroSection.tsx`)
mengisi lengkung cover dengan **`hero.webp`** (nama berkas yang sama di tabel §1;
ekstensi .webp/.avif/.jpg/.jpeg/.png juga diterima). Berkas dibaca oleh
`demoPhotoPath('hero')` saat halaman dirender.

Selama `public/demo/hero.*` belum ada, lengkung diisi ilustrasi siluet pasangan
SVG buatan sendiri (`src/components/marketing/home/HeroCoverArt.tsx`) yang
warnanya mengikuti palet tema aktif — bukan kotak kosong. Cukup taruh
`hero.webp` di `public/demo/`, muat ulang beranda, dan foto langsung menggantikan
ilustrasi tanpa mengubah kode atau env.

## 4. Seni pengganti prosedural

`src/themes/_shared/DemoArt.tsx` menggambar langsung di SVG (tanpa permintaan
jaringan) sehingga warnanya selalu mengikuti token tema (`--c-primary`,
`--c-accent`, `--c-bg`). Tiga variasi:

- **scene** — dua siluet pasangan berhadapan dengan lengkung ornamen (hero foto).
- **portrait** — potret satu orang dengan veil dan monogram (kartu mempelai).
- **gallery** — lengkung ganda, kelopak, dan sulur (item galeri).

Karena seni ini hidup di dalam komponen `Photo`, ia juga muncul di tema yang
belum punya foto statis, dan tetap tampil bila URL foto gagal dimuat.

## 5. Catatan hak pakai

Foto demo ini adalah contoh internal: gunakan hanya untuk pratinjau produk dan
mockup katalog. Untuk undangan klien, foto asli diunggah lewat dashboard.
