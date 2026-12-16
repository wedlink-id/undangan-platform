# Panduan Aset — bagian yang paling menentukan hasil

OpenCode bisa menulis kode animasi, tetapi **tidak bisa melukis**. Selisih terbesar antara hasil sekarang dan pesaing ada di gambar. Siapkan aset **sebelum** meminta AI membuat tema.

## 1. Tiga sumber aset

| Sumber | Cocok untuk | Catatan |
|---|---|---|
| Generator gambar AI | latar, bunga, ornamen, pasangan ilustrasi | Baca syarat pemakaian komersial layanan yang dipakai |
| Stok berlisensi (foto/vektor) | tekstur, foto contoh | Cek lisensi komersial dan izin model; simpan buktinya |
| Ilustrator lepas | tema Eksklusif/Luxury | Paling unik; minta berkas berlapis dan hak pakai tertulis |

Dilarang: mengambil gambar, ornamen, atau musik dari situs pesaing; memakai foto pasangan asli tanpa izin tertulis.

Catat semua di `docs/v2/LISENSI.md`: nama berkas, sumber, tanggal, lisensi.

## 2. Daftar berkas per tema

Folder: `public/themes/{slug}/`

| Berkas | Ukuran (px) | Format | Maks. | Wajib |
|---|---|---|---|---|
| `bg.webp` latar jauh | 1080×1920 | WebP | 180 KB | ✓ |
| `mid.webp` bangunan/taman | 1080×1920 transparan | WebP | 200 KB | ✓ |
| `frame.webp` bingkai depan | 1080×1920 transparan | WebP | 200 KB | ✓ |
| `orn-top.webp`, `orn-bottom.webp` | 1080×500 transparan | WebP | 90 KB | ✓ |
| `orn-corner.webp` | 600×600 transparan | WebP | 50 KB | ✓ |
| `divider.svg` | vektor | SVG | 15 KB | ✓ |
| `particle-1..3.webp` | 96×96 transparan | WebP | 8 KB | ✓ |
| `couple.webp` contoh | 1000×1400 transparan | WebP | 150 KB | ✓ |
| `section-bg.webp` tekstur ulang | 1080×1080 | WebP | 80 KB | ✓ |
| `desk.webp` panel desktop | 1920×1200 | WebP | 280 KB | ✓ |
| `card.webp` kartu katalog | 1200×900 | WebP | 120 KB | ✓ (dibuat dari tangkapan layar) |
| `demo-1..6.webp` galeri contoh | 1080×1350 | WebP | 150 KB | ✓ |
| `cover.mp4` + `poster.webp` | 720×1280, 6–8 dtk | H.264 tanpa suara | 1,5 MB | Luxury |

Varian warna: subfolder `{varian}/` hanya untuk berkas yang berubah.

## 3. Resep prompt gambar

Kunci gaya: pakai **kalimat gaya yang sama persis** untuk semua berkas satu tema.

Pola:
```
[GAYA]. [OBJEK]. [KOMPOSISI]. Palette: [HEX]. No text, no letters, no watermark, no logo.
```

### Rose Garden (percontohan)
GAYA: `Soft hand-painted watercolor wedding illustration, delicate paper texture, airy morning light`

| Berkas | OBJEK + KOMPOSISI |
|---|---|
| bg | `pale dawn sky fading into a misty distant garden, vertical 9:16, large calm empty area in the upper half` |
| mid | `a white stone garden arch with climbing roses, centered, lower two thirds, plain solid white background for cutout` |
| frame | `lush rose bushes and leaves framing only the left, right and bottom edges, empty center, plain solid white background` |
| orn-top | `a horizontal garland of blush roses and eucalyptus hanging from the top, plain solid white background` |
| particle | `a single loose rose petal, plain solid white background` |
| couple | `bride and groom standing, full body, modest elegant Indonesian wedding attire, facing each other, plain solid white background` |
| desk | `wide view of the same rose garden with a path leading to the arch, 16:10, no people` |

Setelah dibuat: hapus latar (alat penghapus latar), periksa tepi halus, ubah ke WebP.

### Gaya untuk tema lain
| Tema | Kalimat GAYA |
|---|---|
| Javanese Batik | `Layered paper-cut diorama with fine Javanese carving detail, warm sunset light, soft drop shadows between layers` |
| Islami Geometric | `Elegant flat gouache illustration with gold-leaf linework, arabesque geometry, serene dawn light, no human figures in architecture` |
| Vintage Letter | `Top-down still life photography of aged paper, wax seal and lace, soft window light, muted film tones` |
| Royal Gold | `Cinematic dark velvet ballroom, warm gold rim light, shallow depth of field, fine gold dust` |
| Minimal Mono | `Black and white editorial fashion photography, hard directional light, generous negative space` |

Ornamen yang memuat motif adat (misalnya batik tertentu) sebaiknya dicek maknanya; sebagian motif tidak lazim dipakai untuk pernikahan.

## 4. Musik

Minimal 8 lagu instrumental dengan lisensi komersial, MP3 128 kbps, ≤ 2 MB, loop halus, dimuat setelah tombol "Buka Undangan". Jangan memakai lagu populer tanpa lisensi.

## 5. Manifest tema

`themes.manifest` (database) dan `public/themes/{slug}/manifest.json`:

```json
{
  "slug": "rose-garden",
  "version": 2,
  "fonts": { "display": "Great Vibes", "body": "Cormorant Garamond" },
  "variants": {
    "blush":    { "primary": "#A8324E", "bg": "#FBF4EE", "ink": "#3A2327" },
    "burgundy": { "primary": "#6E1F2A", "bg": "#F6EDEA", "ink": "#2E1A1D" },
    "sage":     { "primary": "#4E6348", "bg": "#F4F5EE", "ink": "#252B22" }
  },
  "layers": [
    { "src": "bg.webp",    "depth": 0.15 },
    { "src": "mid.webp",   "depth": 0.4 },
    { "src": "frame.webp", "depth": 0.8 }
  ],
  "particles": { "src": ["particle-1.webp"], "count": 18, "motion": "fall" },
  "opening": "split-gate"
}
```

Aturan terbit: status tema `published` hanya jika skrip `pnpm theme:check {slug}` lolos (semua berkas wajib ada dan di bawah batas ukuran).

## 6. Urutan kerja yang disarankan

1. Buat aset Rose Garden saja (±1–3 hari).
2. Jalankan fase tema percontohan di OpenCode.
3. Nilai di HP asli. Perbaiki sampai Anda puas.
4. Baru produksi 5 tema lain dengan pola yang sama.
