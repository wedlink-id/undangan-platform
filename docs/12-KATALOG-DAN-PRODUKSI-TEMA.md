# 12 — Katalog Tema Banyak Pilihan & "Pabrik Tema"

Referensi tampilan: halaman /design our-wedding.link (hanya sebagai inspirasi struktur UI).
**ATURAN HUKUM:** jangan menyalin nama, ilustrasi, foto, atau tata letak persis dari situs referensi. Semua nama tema, aset, dan ilustrasi harus orisinal milik kita.

## 1. Tujuan
User bisa memilih dari BANYAK template (target 40+ dalam 3 bulan, 100+ jangka panjang) dengan cara termudah, dan kita bisa menambah template baru dengan usaha kecil.

## 2. Tampilan halaman katalog (/design)
1. **Header katalog**: judul "Desain undangan", tab `Pernikahan | Acara lain`, kolom cari ("Cari: jawa, tosca, minimalis") yang mencari di nama, tag, warna, deskripsi.
2. **Chip filter** (multi-pilih, bisa digabung): Semua · Desain fleksibel · Adat · Minimalis · Floral · Elegan · Islami · Vintage · Animasi & 3D · Game · Dark & moody · | · Basic · Premium · Eksklusif · Luxury. Filter tersimpan di URL (`?gaya=adat&paket=eksklusif&q=jawa`).
3. **Baris Top 10**: kartu dengan angka besar bergaya outline (1–10), dihitung dari jumlah undangan yang memakai tema itu 30 hari terakhir.
4. **Baris Baru rilis**: tema dengan `released_at` ≤ 30 hari.
5. **Baris per kategori**: Adat & tradisional, Minimalis, Floral & bunga, Elegan, Islami, Vintage, Game, Dark & moody, **Desain Luxury** (baris khusus, kartu lebih besar, judul font script).
6. Tiap baris: carousel horizontal (scroll-snap, tombol panah desktop, geser di HP), tautan "Lihat semua".
7. **Kartu tema**: gambar mockup (lihat bagian 5), badge `Desain fleksibel`, badge `Baru` / `Terlaris`, nama, tier (Basic/Premium/Eksklusif/Luxury), **titik warna varian** (klik titik → gambar kartu berganti ke warna itu). Klik kartu → halaman detail.
8. **Halaman detail tema** (`/design/[slug]`): galeri mockup, deskripsi, varian warna, daftar fitur, tombol **Coba langsung** (demo penuh `/design/coba/[slug]?varian=...`) dan **Buat undangan dengan desain ini**.
9. **Elemen pendukung**: banner melayang "Belum nemu desain yang cocok? Konsultasi desain custom" (bisa ditutup, ingat pilihan), tombol WhatsApp "Tanya kami", dan toast bukti sosial (opsional, dari data nyata saja, nama disamarkan).
10. Responsif: HP = kartu 2 kolom atau carousel, filter chip scroll horizontal.
11. Performa: gambar kartu WebP ≤60KB, lazy load, skeleton, baris di bawah layar dimuat saat mendekati viewport.

## 3. Konsep inti: Tema Keluarga + Varian (agar banyak tanpa ngoding ulang)
Satu **keluarga tema** (kode + aset utama) menghasilkan banyak **template** lewat tiga lapisan:

| Lapisan | Isi | Biaya membuat |
|---|---|---|
| **Keluarga** (`family`) | Komponen section, opening, animasi, aset ilustrasi utama | Besar (sekali per keluarga) |
| **Varian warna** (`colorways`) | Preset token warna + variasi aset (hue-shift/overlay) | Sangat kecil (data JSON) |
| **Preset tata letak** (`layouts`) | Pilihan gaya per section (mis. hero: foto-penuh / terbingkai / split; galeri: grid / masonry / carousel; couple: berdampingan / bertumpuk) | Kecil-sedang |

Satu keluarga × 4 varian warna × 2–3 preset tata letak = 8–12 template berbeda yang tampil di katalog. Inilah arti badge "Desain fleksibel": client bisa menukar varian dan tata letak sendiri di menu Tampilan.

### Perubahan model data
- `ThemeManifest` ditambah: `family: string`, `colorways: {id,name,swatches[],tokens}[]`, `layouts: Record<SectionKey, string[]>`, `tags: string[]`, `releasedAt: string`, `flexible: boolean`, `eventTypes: ('pernikahan'|'ulang-tahun'|'khitan'|'aqiqah'|'lainnya')[]`, `mockups: {colorwayId:string; images:string[]}[]`.
- `invitations.design` ditambah: `colorwayId`, `layouts: Record<SectionKey,string>`.
- Tabel `themes` ditambah kolom `family`, `tags text[]`, `released_at`, `flexible bool`, `event_types text[]`, `usage_count_30d int` (diperbarui job harian untuk Top 10).
- **Ganti tema/varian/tata letak tidak boleh mengubah konten.**

### Tipe event
Dukung `event_type` di `invitations` (pernikahan default). Tab "Acara lain" menampilkan tema ulang tahun, khitan, aqiqah, dll. (label & section menyesuaikan). Tahap lanjutan, setelah pernikahan stabil.

## 4. Rencana jumlah tema (urutan produksi)
| Tahap | Target | Isi |
|---|---|---|
| M1 (sudah) | 3 keluarga | minimal-mono, rose-garden, burgundy-vintage (nama orisinal kita) |
| M2 | 10 keluarga → ±30 template | tambah: islami-minimal, masjid-dawn, jawa-keraton, sunda-asri, bali-pura, korean-studio, royal-gold |
| M3 | 20 keluarga → ±70 template | tambah adat lain (minang, batak, bugis, betawi), dark-moody, film-roll, starry-night, forest-fairy, scandi-sage, rustic-wood |
| M4+ | 30+ keluarga, 100+ template | game (isometric), 3D (javanese-3d), glass-greenhouse, acara lain |

Tiap tema wajib punya tag: gaya, warna dominan, suasana. Contoh: `["adat","jawa","gold","hangat"]`.

## 5. Pipa mockup kartu (gambar 3 HP)
- Skrip `pnpm themes:mockups` memakai Playwright: untuk tiap keluarga × varian, buka `/design/coba/[slug]?varian=...&mockup=1` pada 390×844, ambil 3 screenshot (cover, hero/mempelai, section kunci), lalu susun ke satu gambar 3 HP (bingkai HP SVG, bayangan, latar gradasi lembut) → WebP ≤60KB (kartu) dan 1200px (detail).
- Disimpan di `public/themes/{slug}/mockups/{varian}.webp`.
- Data demo konsisten: pasangan fiktif "Laras & Bima".
- Jalankan otomatis tiap tema/varian baru; CI gagal bila mockup tidak ada.

## 6. Panduan membuat tema baru dengan cepat (SOP "Pabrik Tema")
1. Tentukan keluarga: konsep, tag, opening, animasi khas.
2. Siapkan aset: lihat docs/07 + docs/ASET-TEMA.md (layer terpisah, transparan).
3. Salin `themes/_template/` (kerangka keluarga) → isi manifest, tokens, sections.
4. Definisikan 3–5 `colorways` dan 2–3 `layouts` per section penting.
5. Jalankan `pnpm themes:check` (validasi kontrak, kontras WCAG semua varian, kelengkapan aset, bobot bundle).
6. Jalankan `pnpm themes:mockups`.
7. QA docs/10 bagian B, set `is_published=true` lewat admin, beri badge Baru 30 hari.
Target: tema baru dari aset siap → 1 sesi agen.

## 7. Aset: bagaimana mendapatkan banyak ilustrasi
- Gunakan generator gambar AI dengan prompt konsisten per keluarga (lihat docs/09, bagian aset); minta layer terpisah/latar transparan.
- Gunakan 1 gaya visual per keluarga agar terlihat profesional dan konsisten.
- Varian warna dibuat dengan **CSS filter/hue-rotate atau overlay blend** pada layer ilustrasi bila memungkinkan, agar tidak menggandakan aset.
- Pastikan lisensi komersial dan tidak meniru IP/karakter berhak cipta atau wajah nyata.
- Boleh kerja sama desainer lepas untuk ilustrasi inti; kode tetap dikerjakan agen.

## 8. Admin tema
Di /admin/themes: daftar keluarga & varian, publish/unpublish, atur tier, badge manual (Terlaris), urutan baris, unggah mockup, lihat statistik pemakaian, tombol "Pratinjau" per varian.

## 9. Kriteria selesai katalog
- [ ] Filter + pencarian + URL state bekerja, hasil kosong menampilkan saran.
- [ ] Top 10 dihitung dari data pemakaian; Baru rilis otomatis.
- [ ] Titik warna mengganti gambar kartu dan demo.
- [ ] Ganti varian/tata letak dari dashboard tanpa kehilangan konten.
- [ ] 12 template (3 keluarga × varian) di rilis awal katalog, lalu bertambah.
- [ ] Lighthouse mobile halaman /design ≥ 85; gambar lazy; tidak ada CLS.

---
# ADENDUM — Target Rilis Awal: 12 Keluarga, 37 Template

Target resmi katalog rilis awal diganti: **minimal 30 template (target 37) dari 12 keluarga**. Menggantikan tabel M1/M2 di bagian 4 dan angka "12 template" di bagian 9.

| # | Keluarga (slug orisinal) | Opening | Gaya & animasi pembeda | Varian warna | Jml |
|---|---|---|---|---|---|
| 1 | minimal-mono | fade | editorial, tipografi besar, garis tipis | Mono, Sage, Sand, Navy | 4 |
| 2 | rose-garden | door | kelopak jatuh, arch bunga SVG | Blush, Burgundy, Peach, Lavender | 4 |
| 3 | vintage-letter | envelope | segel lilin, kertas, debu emas | Burgundy, Navy-Ivory, Forest, Sepia | 4 |
| 4 | islami-geometric | door (arabesque) | pola geometris SVG berputar pelan, ayat Arab | Emerald-Gold, Navy-Gold, Cream, Black-Gold | 4 |
| 5 | javanese-batik | door (gebyok) | pola batik SVG (parang/kawung), gunungan | Soga, Gold-Black, Indigo, Maroon | 3 |
| 6 | bali-ornament | gate (candi bentar) | ukiran SVG, canang, kelopak | Gold-Green, Sunset, White | 3 |
| 7 | royal-gold | curtain | tirai beludru, kilau emas, partikel | Gold-Black, Ivory-Gold, Burgundy-Gold | 3 |
| 8 | dark-moody | fade/spotlight | film grain, tipografi besar, kontras tinggi | Noir, Forest-Dark, Wine | 3 |
| 9 | korean-polaroid | polaroid drop | foto polaroid berjatuhan, bersih | Grey, Pink, Cream | 3 |
| 10 | starry-night | scroll/fade | bintang canvas, bintang jatuh | Navy, Purple | 2 |
| 11 | beach-sunset | fade + ombak | gelombang SVG bergerak, gradien senja | Sunset, Aqua | 2 |
| 12 | rustic-wood | scroll | tekstur kayu CSS, lampu string | Natural, White-wash | 2 |
| | **Total** | | | | **37** |

Tahap berikut (setelah rilis awal): game (isometric), 3D (gerbang candi), glass-greenhouse, adat lain (minang, batak, bugis, sunda, betawi), acara lain.

## Aturan agar tiap template benar-benar berbeda
Setiap KELUARGA wajib berbeda pada minimal 4 dari 5 hal: (1) opening, (2) tipografi (pasangan font), (3) bentuk ornamen/pola, (4) gaya gerakan, (5) tata letak section utama. Varian dalam keluarga berbeda pada warna + aset warna + minimal 1 preset tata letak. Tidak boleh ada dua keluarga yang hanya beda warna.

## Aset tanpa ilustrasi eksternal (agar 37 template bisa jadi sekarang)
Gunakan generator prosedural di `themes/_shared/ornaments/`: pola batik/arabesque/ukiran/bunga/daun sebagai SVG parametrik (warna dari token), tekstur kertas/kayu/grain via SVG feTurbulence + CSS, bintang/kelopak/kunang-kunang via canvas, gelombang via SVG animate. Ilustrasi raster/AI asli menyusul dan menggantikan lapisan ornamen tanpa mengubah kode tema (slot aset di manifest).

## Kriteria selesai
- [ ] 12 keluarga, ≥30 template tampil di katalog dengan mockup, filter, dan demo.
- [ ] pnpm themes:check lulus semua (kontras WCAG tiap varian, bundle tiap keluarga ≤ budget).
- [ ] Setiap keluarga lolos docs/10 bagian B (360/390/430px, nama panjang, tanpa foto).
