# 07 — Aset: Foto, Video, Audio, Ilustrasi

## 1. Format & batas
| Jenis | Format | Ukuran maks | Catatan |
|---|---|---|---|
| Foto galeri | WebP/AVIF | lebar 1600px, ≤ 250KB | Auto-konversi via sharp saat upload |
| Foto mempelai | WebP | 1000×1400, ≤ 180KB | Crop rasio 3:4 di editor |
| Background section | WebP/AVIF | 1080×1920, ≤ 200KB | Mobile-first |
| Ornamen/ilustrasi tema | WebP transparan / SVG | ≤ 120KB/lembar | Layer terpisah untuk parallax |
| Lottie | .lottie/.json | ≤ 150KB | Hindari efek berat |
| Video cover | WebM (VP9) + MP4 (H.264) | ≤ 4MB, 6–10 dtk, 720×1280, tanpa suara | Wajib poster WebP |
| Video biasa | YouTube/Vimeo embed | — | Lazy |
| Musik | MP3 128kbps | ≤ 3MB | Loop mulus |
| OG image | JPG 1200×630 | ≤ 200KB | Dibuat otomatis (`/api/og`) |

## 2. Pipeline upload
1. Client unggah → validasi tipe & ukuran (maks 10MB/foto asli).
2. Server (route handler) → `sharp`: auto-rotate EXIF, resize, hapus metadata GPS, konversi WebP + varian (400/800/1600).
3. Simpan ke Storage `invitations/{id}/{kind}/{uuid}.webp`; catat di tabel `media`.
4. Hasilkan **blurhash/LQIP** untuk placeholder.
5. Tampilkan via `next/image` + CDN. Hapus file lama saat diganti.

## 3. Kuota per paket
Basic 2 foto, Premium 10, Eksklusif/Luxury 20 (galeri). Musik unggah sendiri: Premium+. Cover video: Luxury.

## 4. Aset tema (untuk Anda/desainer)
Tiap tema butuh paket aset: `cover-bg`, `layer-*` (PNG/WebP transparan untuk parallax), `ornamen-sudut`, `divider`, `lottie-*`, `thumbnail` (portrait 4:5), `og-default`. Penamaan: `public/themes/{slug}/{section}-{nama}.webp`.

### Membuat ilustrasi tema dengan AI
Gunakan generator gambar (Midjourney, Flux, Imagen, dsb.) lalu bersihkan di Photoshop/Photopea/Figma. Prompt ada di `09-PROMPTS.md` bagian "Aset". Wajib: pastikan lisensi komersial, hindari karakter/IP berhak cipta, tidak meniru wajah orang nyata.

## 5. Keamanan & privasi
- Bucket publik hanya untuk aset tampil; foto selfie check-in → bucket privat (signed URL).
- Hapus metadata EXIF.
- Batasi tipe MIME; tolak SVG dari user (XSS) kecuali disanitasi.
- Hapus semua data undangan saat client minta (hak hapus).
