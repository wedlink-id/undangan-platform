# ASET-DEMO — Foto contoh "Laras & Bima"

Halaman demo (`/design/coba/[slug]`), pratinjau tema, dan mockup katalog memakai
satu set foto contoh agar semua tema terlihat hidup. Semua foto dibaca dari
**`public/demo/`**; tidak ada gambar contoh dari situs lain.

## 1. Nama berkas yang dibaca

| Berkas (salah satu ekstensi) | Dipakai untuk | Rasio | Ukuran disarankan |
|---|---|---|---|
| `cover.webp` | latar halaman cover | 3:4 potret | 1080×1440 |
| `hero.webp` | foto pasangan di bagian hero | 4:5 potret | 1080×1350 |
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

## 3. Seni pengganti prosedural

`src/themes/_shared/DemoArt.tsx` menggambar langsung di SVG (tanpa permintaan
jaringan) sehingga warnanya selalu mengikuti token tema (`--c-primary`,
`--c-accent`, `--c-bg`). Tiga variasi:

- **scene** — dua siluet pasangan berhadapan dengan lengkung ornamen (hero foto).
- **portrait** — potret satu orang dengan veil dan monogram (kartu mempelai).
- **gallery** — lengkung ganda, kelopak, dan sulur (item galeri).

Karena seni ini hidup di dalam komponen `Photo`, ia juga muncul di tema yang
belum punya foto statis, dan tetap tampil bila URL foto gagal dimuat.

## 4. Catatan hak pakai

Foto demo ini adalah contoh internal: gunakan hanya untuk pratinjau produk dan
mockup katalog. Untuk undangan klien, foto asli diunggah lewat dashboard.
