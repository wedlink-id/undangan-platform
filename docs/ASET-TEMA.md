# Aset Tema — Daftar File yang Dibutuhkan (Fase 2)

Semua tema saat ini memakai **placeholder** (gradien CSS + inisial + ornamen SVG),
jadi tidak ada gambar biner di repo. Daftar di bawah adalah aset asli yang perlu
kamu/desainer sediakan agar tema terlihat sesuai desain. Patuhi `docs/07`
(format, ukuran, lisensi komersial).

Penamaan mengikuti `docs/07 §4`: `public/themes/{slug}/{section}-{nama}.webp`.

---

## 1. `minimal-mono` (Minimal Mono — editorial hitam-putih)

| File | Ukuran | Deskripsi |
|---|---|---|
| `public/themes/minimal-mono/thumbnail.webp` | 800×1000, ≤120KB | Kartu katalog: tipografi besar, latar putih tulang |
| `public/themes/minimal-mono/cover-bg.webp` | 1080×1920, ≤180KB | Opsional: tekstur kertas halus / bayangan lembut, monokrom |
| `public/images/placeholder/hero.webp` → ganti `public/images/couple-editorial-01.webp` | 1000×1400, ≤180KB | Foto pasangan hitam-putih, ruang negatif lebar |
| `public/images/gallery-minimal-{1..4}.webp` | 1200×1200, ≤200KB | 4 foto persegi, kontras tinggi, monokrom |
| `public/themes/minimal-mono/og-default.jpg` | 1200×630, ≤200KB | OG image cadangan |

Catatan: tema ini **tidak** butuh ornamen/Lottie. Font sudah via `next/font`.

---

## 2. `rose-garden` (Rose Garden — taman romantis)

| File | Ukuran | Deskripsi |
|---|---|---|
| `public/themes/rose-garden/thumbnail.webp` | 800×1000, ≤120KB | Kartu katalog: arch bunga + nama script |
| `public/themes/rose-garden/arch-frame.webp` | 900×1200, ≤150KB | Lengkung arch (PNG/WebP transparan di luar lengkung) untuk bingkai hero |
| `public/themes/rose-garden/ornamen-botani-kiri.webp` | 600×600, ≤100KB | Rangkaian daun/mawar sudut kiri, transparan (untuk parallax) |
| `public/themes/rose-garden/ornamen-botani-kanan.webp` | 600×600, ≤100KB | Versi cermin untuk sudut kanan |
| `public/themes/rose-garden/divider-mawar.webp` | 800×120, ≤60KB | Pembatas antar-section |
| `public/themes/rose-garden/petals.lottie` (opsional) | ≤150KB | Kelopak jatuh Lottie (pengganti canvas bila diinginkan) |
| `public/images/couple-garden-01.webp` | 1000×1400, ≤180KB | Foto mempelai, latar taman |
| `public/images/gallery-garden-{1..10}.webp` | 1200×1200, ≤200KB | Galeri (kuota Premium = 10) |
| `public/themes/rose-garden/og-default.jpg` | 1200×630, ≤200KB | OG image |

---

## 3. `burgundy-vintage` (Burgundy Vintage — surat tua)

| File | Ukuran | Deskripsi |
|---|---|---|
| `public/themes/burgundy-vintage/thumbnail.webp` | 800×1000, ≤120KB | Kartu katalog: amplop marun + segel emas |
| `public/themes/burgundy-vintage/paper-texture.webp` | 1080×1920, ≤160KB | Tekstur kertas tua (tileable), sangat halus |
| `public/themes/burgundy-vintage/envelope-base.webp` | 900×600, ≤120KB | Badan amplop (SVG/CSS dipakai sekarang; aset ini untuk versi foto-realistis) |
| `public/themes/burgundy-vintage/wax-seal.webp` | 300×300, ≤40KB | Segel lilin emas (PNG transparan, untuk animasi segel pecah) |
| `public/themes/burgundy-vintage/ornamen-flourish-gold.webp` | 600×600, ≤80KB | Ornamen emas sudut (transparan) |
| `public/themes/burgundy-vintage/divider-gold.webp` | 800×80, ≤40KB | Garis emas ganda |
| `public/images/couple-vintage-01.webp` | 1000×1400, ≤180KB | Foto sepia/bernada hangat |
| `public/images/gallery-vintage-{1..8}.webp` | 1200×1200, ≤200KB | Galeri bernuansa film |
| `public/themes/burgundy-vintage/og-default.jpg` | 1200×630, ≤200KB | OG image |

---

## 4. Aset global (semua tema)

| File | Ukuran | Deskripsi |
|---|---|---|
| `public/music/{slug}-theme.mp3` | ≤3MB, 128kbps | Musik latar per tema (royalty-free / lisensi komersial). Sekarang memakai `/music/placeholder.mp3` yang belum ada → FAB musik otomatis tersembunyi sampai file diisi |
| `public/fonts/*` | — | Tidak perlu: font memakai `next/font` (self-host otomatis) |

## 5. Cara memakai aset setelah tersedia

1. Taruh file sesuai path di atas.
2. Isi `content.hero.photo`, `content.gallery[].url`, `content.couple.*.photo`, dan
   `content.cover.backgroundImage` di dashboard/seed.
3. Untuk bingkai arch/ornamen yang dipakai komponen tema: ganti blok gradien di
   `src/themes/{slug}/sections.tsx` dengan `next/image` + file aset.
4. Music: isi `invitations.music.url` (Premium+ boleh unggah sendiri).
