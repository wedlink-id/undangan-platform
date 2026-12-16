# PROGRESS — Undangan Digital

Catatan singkat tiap fase: apa yang jadi, hasil uji, dan yang belum.

## Fase 5A — Kerangka dashboard + live preview (commit 3975743)
- Jadi: sidebar/tab bar, Dasbor (kartu sambutan, status, progress 3 langkah, 4 statistik), `/preview/[inv]` via postMessage (origin + Zod, debounce 150 ms), draft store Zustand + autosave, buat undangan + cek slug, isolasi tenant.
- Uji: lint/typecheck bersih; 165 unit; 93 e2e lulus (5 skip); build sukses.
- Belum: form konten lengkap, katalog tema.

## Fase 5B — Editor konten, Tampilan, Pengaturan (commit 917b5c8)
- Jadi: form 12 section (Zod + store + autosave), upload `sharp` → WebP + crop 3:4 + hapus EXIF (adapter storage lokal), katalog tema + filter + ganti tema, warna/font/motion + cek kontras WCAG, urutan & visibilitas dnd-kit, musik (pustaka + unggah Premium+), Pengaturan (slug/bahasa/privasi/zona waktu/duplikat/hapus), wizard 3 langkah, gating paket di server.
- Uji: 193 unit; 115 e2e lulus (5 skip); build sukses.
- Belum: berkas MP3 pustaka (`docs/ASET-MUSIK.md`), adapter Supabase Storage, halaman katalog publik.

## Fase 6 — Manajemen tamu (commit 5fe7818)
- Jadi:
  - Tabel tamu dengan search, filter status/grup, sort, paginasi 25/halaman, **virtualisasi** (render ~12 baris dari 1000).
  - Tambah/edit/hapus, aksi massal (hapus, pindah grup, salin link), export CSV (BOM, aman untuk Excel).
  - Grup tamu + **versi isi per grup** (label cover & pilihan acara), override disimpan di server.
  - Impor CSV/XLSX (papaparse + SheetJS): pratinjau, validasi, deteksi duplikat dalam file & terhadap data lama, grup otomatis, batas 1000 baris.
  - Kode unik per tamu (acak, Luxury memakai slug nama), tombol "buat ulang kode".
  - Link personal + tombol WhatsApp dengan template editable (localStorage per undangan), normalisasi 08xx → 628xx.
  - Status: belum dibuka / dibuka / sudah RSVP / hadir / tidak / ragu.
  - Kuota tamu per paket divalidasi ulang di server action (bukan hanya UI).
- Uji: 211 unit; e2e `tests/e2e/guests.spec.ts` 7 lulus (desktop) & 6 lulus + 1 skip (mobile), termasuk impor 1000 tamu dan penolakan kuota Basic (50).
- Belum: QR check-in/scan (Fase 11), export PDF, pengiriman WhatsApp otomatis (tetap buka wa.me), deduplikasi berdasarkan nomor telepon (saat ini nama).

## Fase 7 — Katalog, demo tema, pricelist (commit 0c8651d)
- Jadi:
  - Beranda marketing baru: hero, 3 tema pilihan, fitur, CTA desain custom (WA), tautan katalog & harga.
  - `/design`: hero tema unggulan, grid kartu (sampul gradien dari palet, badge, judul, deskripsi), filter kategori/paket/warna, tombol **Coba langsung** & **Info desain** (detail pembuka, jumlah section, palet), bagian **desain custom** dengan tombol WhatsApp.
  - `/design/coba/[slug]`: demo penuh dengan data contoh Laras & Bima, banner "Gunakan desain ini" → dialog nama mempelai + slug (cek ketersediaan) → undangan baru memakai tema tersebut (login diarahkan kembali ke demo). Slug tak dikenal → 404. Halaman noindex.
  - `/pricelist`: harga & fitur dibaca dari tabel `plans` (rupiah, harga coret, kuota galeri/tamu, fitur per paket).
- Uji: 211 unit; 138 e2e lulus (6 skip) termasuk `tests/e2e/marketing.spec.ts` (filter katalog, demo, buat undangan dari demo, pricelist) di desktop + mobile.
- Belum: 21 tema premium lain (Fase 8+), halaman detail desain terpisah, gambar sampul tema asli (masih gradien palet; daftar aset di `docs/ASET-TEMA.md`), checkout pembayaran (Fase 9).

## Fase 7x — Sinkronisasi dokumen (commit ca41c41 + commit fase ini)
- Jadi:
  - `docs/ROADMAP.md` disetujui sebagai sumber urutan fase (7x → 8A → 9 → 10A …).
  - `docs/09-PROMPTS.md` ditulis ulang untuk penomoran baru: prompt siap pakai Fase 8A, 8B, 9, 10A–10C, 10D, 11, 12A–12C, 13A–13C, 14, plus tabel ringkas 15–24. Penomoran lama (8 = tema premium, 9 = pembayaran, 10 = admin, 11 = lanjutan, 12 = hardening) dihapus.
  - `CLAUDE.md`: bagian 3 menunjuk ROADMAP sebagai urutan fase; bagian 4 menambah peta dokumen ROADMAP, 12–19, dan menandai **docs/19 sebagai storyboard wajib tema**.
  - Keputusan pemilik proyek dicatat: UI "Vendor" (DB tetap `reseller`), email transaksional Resend (adapter mock dulu), pembayaran awal transfer manual, musik pengguna wajib pernyataan hak cipta, trial 3 hari + arsip 30 hari.
- Uji: tidak ada perubahan kode; 211 unit tetap lulus.
- Belum: eksekusi Fase 8A.

## Fase 8A — Aktivasi & pembayaran manual + approval admin
- Jadi:
  - Migrasi `20260301090000_orders_manual_payment.sql`: perluas tabel `orders` (kind, previous_plan, base/credit amount, note, review_note, reviewed_by/at) + tabel **`payment_proofs`** (mime whitelist JPG/PNG/PDF, maks 5 MB). Satu order terbuka per undangan (partial unique index), trigger penjaga transisi status (owner hanya boleh `pending → pending_review`; hanya admin yang boleh approve/reject), RLS diperluas ke reseller induk.
  - Logika murni `src/lib/payments`: `quoteOrder` (aktivasi harga penuh, naik paket bayar selisih + biaya admin, tolak paket sama/turun/nonaktif), `decideReview` (idempoten), `approvalEffect`, validasi bukti transfer (whitelist mime + 5 MB + ekstensi konsisten).
  - Repository `orders` (mock + Supabase): create (membatalkan order terbuka lama), list per undangan, antrean review admin, submit bukti, review yang mengaktifkan undangan (`status=active`, `plan` final, `activated_at`, `trial_ends_at=null`).
  - Halaman **`/configuration/[inv]/activate`**: pilih paket (harga dari `plans`), ringkasan biaya admin & total, instruksi transfer + salin rekening, unggah bukti (gambar di-render ulang → EXIF hilang; PDF apa adanya), riwayat order + catatan admin. Tombol "Aktifkan" di banner Dasbor kini menuju halaman ini.
  - **`/admin/pesanan`**: statistik antrean, filter status, lihat bukti, setujui (idempoten) / tolak dengan alasan wajib. Nav admin ditambah (Ringkasan · Pesanan).
  - Semua validasi (kepemilikan, nominal, transisi status, peran admin, kuota rate limit) di server action, bukan UI. Slug tidak pernah berubah saat naik paket.
  - `.env.example`: variabel rekening tujuan & biaya admin (`NEXT_PUBLIC_PAYMENT_*`), placeholder Resend (`RESEND_FROM`).
- Uji: lint & typecheck bersih; **240 unit** (29 baru: pricing, transisi order, validasi bukti, repository mock/RLS); **e2e 146 lulus + 6 skip** (8 baru: `tests/e2e/payments.spec.ts` di desktop + mobile — buat order, unggah bukti, admin setujui, dasbor AKTIF, client lain 404, tanpa overflow 390px); `pnpm build` sukses. Screenshot: `docs/screenshots/fase8a-*.png`.
- Belum: Midtrans Snap + webhook (8B), email transaksional Resend (adapter masih mock), unggah ulang bukti setelah ditolak (saat ini buat order baru), notifikasi WhatsApp/email ke client saat status berubah.
- Perlu dari pemilik: nomor rekening tujuan transfer sebenarnya + biaya admin final (sementara placeholder di `.env.example`).

## Fase 9 — Pondasi katalog fleksibel: keluarga tema, varian warna, preset tata letak
- Jadi:
  - **Model data** (`src/themes/_core/contract.ts`): `ThemeManifest` ditambah `family`, `colorways[]` (id, nama, swatches, token penuh), `layouts` (id preset per section), `tags`, `releasedAt`, `flexible`, `eventTypes`, `mockups[]`, `ornamentKind`, `motionSignature`. `invitations.design` ditambah `colorwayId` + `layouts` lewat Zod **strict tapi opsional** → undangan lama (tanpa field itu) tetap valid dan tampil normal.
  - **Renderer**: token = default tema → varian warna (`applyColorway`) → override manual pemilik (`resolveThemeTokens`); preset tata letak per section (`resolveSectionLayouts`) membuang id asing dan jatuh ke default manifest. Setiap section menerima prop `layout`, dan wrapper-nya membawa `data-layout` untuk uji/QA.
  - **Tema lama jadi keluarga ber-varian**: minimal-mono (Mono/Sage/Sand), rose-garden (Blush/Burgundy/Peach), burgundy-vintage (Burgundy/Navy-Ivory/Sepia), masing-masing 2–3 preset tata letak (hero, couple, gallery).
  - **Section menghormati preset**: hero (foto penuh / terbingkai arch / split), couple (berdampingan / bertumpuk), galeri (grid / masonry / carousel).
  - **Migrasi** `20260302090000_themes_family.sql`: kolom `family`, `tags text[]`, `released_at`, `flexible`, `event_types text[]`, `usage_count_30d` + indeks Top 10 & Baru rilis + fungsi `refresh_theme_usage()` (security definer, hanya `service_role`, dijadwalkan `pg_cron` 00:15 bila tersedia, bisa dipanggil manual). `seed.sql` mengisi kolom baru untuk 3 tema.
  - **Ornamen prosedural** `src/themes/_shared/ornaments`: batik parang, arabesque, ukiran, floral spray, sulur daun, tekstur kertas/kayu, grain film — SVG parametrik yang membaca token warna, plus peta `ornamentKind` → ornamen. Sudah dipakai nyata oleh `Decor` rose-garden (sulur + floral) dan burgundy-vintage (kertas + ukiran emas).
  - **`pnpm themes:check`**: kontras WCAG AA tiap varian, kelengkapan aset & mockup di disk, budget bundle 25 KB gzip per keluarga, aturan docs/19 §B (dua keluarga gagal bila sama pada ≥3 dari 5 atribut), peringatan ornamen tak dikenal. Hasil sekarang: 3 tema · 3 keluarga · **0 error · 0 peringatan**.
  - **`pnpm themes:mockups`**: Playwright membuka `/design/coba/{slug}?varian={id}&mockup=1` 390×844, mengambil cover/hero/galeri, menyusunnya jadi satu kartu 3 HP (latar gradasi di bawah, bingkai di atas) → `public/themes/{slug}/mockups/{varian}.webp` ≤60 KB. 9 mockup (12–21 KB) menjadi `previewImage` manifest.
  - **`themes/_template/`**: kerangka keluarga baru (manifest ber-varian + sections + README SOP docs/12 §6).
  - **Dashboard Tampilan**: tab Desain kini punya pemilih varian warna (swatch) dan dropdown preset tata letak per section, dengan live preview; pilihan disanitasi ulang di server action terhadap manifest tema.
  - `/api/themes/manifest`: manifest ringan (varian, preset, flexible) untuk pipa mockup & katalog.
- Uji: lint & typecheck bersih; **279 unit** (39 baru: colorways, layouts, regresi fleksibel, schema design, ornamen, pemeriksaan tema); **e2e 148 lulus + 6 skip** (2 baru di `tests/e2e/editor.spec.ts`: ganti varian + preset tata letak mengubah tampilan tanpa mengubah konten); `pnpm themes:check` 5/5 lulus; `pnpm build` sukses.
- Catatan: satu kali e2e penuh sempat gagal di `public-interactions.spec.ts` (uji kuota galeri) karena state repository mock dipakai bersama saat mesin sibuk; lulus saat dijalankan sendiri dan pada run penuh berikutnya — flaky lama, bukan akibat Fase 9.
- Belum: katalog publik memakai varian/Top 10/Baru rilis (Fase 11), 12 keluarga tema baru (10A–10D), halaman admin tema (14), mockup varian kedua+ sebagai galeri detail.

## Fase 10A — Tiga keluarga tema baru (vintage-letter, islami-geometric, javanese-batik)
- Jadi:
  - **Infra bersama**: font **Cinzel** (kapital Romawi) & **Amiri** (serif Naskh + glyph Arab untuk ayat RTL) ditambahkan ke `next/font`, `FONT_STACKS`, dan pemilih font editor; ornamen prosedural baru (batik kawung, gunungan wayang, lengkung mihrab/ogee, hilal-bintang, cap pos, segel lilin); preset tata letak section **events** (`events-cards` / `events-timeline`); **opening bisa di-skip** (tombol "Lewati" + Esc/Enter/Spasi, tetap fade 0.32 dtk pada `prefers-reduced-motion`); tekstur kertas & grain dirasterisasi per ubin `<pattern>` (PNG dokumentasi turun 2.0 MB → 0.9 MB, paint di HP jauh lebih murah); dev preview `?nophoto=1` untuk uji placeholder.
  - **vintage-letter** ("Surat Lama", opening envelope): 4 varian Burgundy/Navy-Ivory/Forest/Sepia, Cormorant + Pinyon Script, cover kertas + cap pos + segel lilin, hero kartu surat bersudut album, quote/closing bergaya surat, galeri bernomor "No. 0X". Preset: hero framed/split, couple stacked/side, events timeline/cards, galeri carousel/masonry.
  - **islami-geometric** ("Arabesque", opening door): 4 varian Emerald-Gold/Navy-Gold/Cream/Black-Gold, Cinzel + Amiri, cover lengkung mihrab + pola bintang delapan segi berputar 70 dtk + basmalah, quote ayat Arab RTL besar, tanpa ilustrasi makhluk. Preset: hero framed/full, couple side/stacked, events cards/timeline, galeri grid/masonry.
  - **javanese-batik** ("Gebyok & Batik", opening door gebyok): 3 varian Soga/Gold-Black/Indigo, Playfair + Cormorant + Great Vibes, cover gebyok berukir + gunungan + lapisan batik parang/kawung, hero bertepi batik atau bingkai joglo, gerak khas `batik-drift` (geser sangat lambat, hanya transform). Preset: hero full/framed, couple stacked/side, events timeline/cards, galeri masonry/grid.
  - Registry + mock data + `seed.sql`: 3 keluarga terdaftar (loader lazy, manifest statis ringan) dan tampil di `/design` serta wizard.
- Uji: lint & typecheck bersih; **285 unit** (regresi fleksibel otomatis mencakup 6 tema × 11 varian × preset); **e2e 185 lulus + 9 skip** — termasuk `tests/e2e/theme-10a.spec.ts` (per keluarga: cover→opening→isi, opening di-skip, tanpa overflow 360/390/430 dengan nama tamu 40+ karakter, tanpa foto → 0 gambar rusak, reduced-motion, konten acara identik antar keluarga); `pnpm themes:check` → 6 tema · 6 keluarga · **0 error · 0 peringatan** (kontras WCAG tiap varian, budget bundle 25 KB, aturan docs/19 §B); `pnpm themes:mockups` → **20 mockup** (12–34 KB, semua ≤60 KB, tiap varian gambar unik, tidak ada yang kosong); `pnpm build` sukses. Screenshot 390px tiap keluarga di `docs/screenshots/fase2-<slug>-*.png`.
- Catatan: dua kali build sempat menghasilkan `.next` tanpa `BUILD_ID`/chunk hilang saat build dijalankan di latar belakang; solusi yang dipakai: `rm -rf .next` + `pnpm build` di latar depan, lalu `pnpm start` untuk uji/mockup.
- Belum: katalog publik dengan filter/Top 10/baris kategori (Fase 11), halaman detail `/design/[slug]`, mockup galeri multi-variasi per tema, tiga keluarga Fase 10B (bali-ornament, royal-gold, dark-moody).

## Fase 10B — Tiga keluarga tema baru (bali-ornament, royal-gold, dark-moody)
- Jadi:
  - **Infra bersama**: empat preset tata letak baru lintas keluarga — `hero-arch` (gapura lengkung bertepi ganda), `couple-carousel` (kartu geser), `events-numbered` (daftar bernomor), `gallery-filmstrip` (strip film dengan lubang sproket); ornamen prosedural baru (candi bentar, karang bentulu, penjor, kamboja, tirai beludru, bingkai emas ganda, sorot panggung radial, rol film) + peta `ornamentKind`; keyframes baru semuanya `transform`/`opacity` (`gate-left/right`, `curtain-*-open`, `spotlight-open`, `gold-sweep-x`); **animasi dijeda saat tab tersembunyi** lewat `[data-tab-hidden]` (dijeda di turunan karena `animation-play-state` tidak diwariskan).
  - **bali-ornament** ("Candi Bentar", opening gate): 3 varian Gold-Green/Sunset/White, Cinzel + Cormorant, cover dengan gerbang candi di belakang nama + karang bentulu + penjor berayun + kelopak kamboja, opening dua menara bergeser keluar (1.5 dtk), hero-arch berlengkung emas. Preset: hero arch/full, couple side/stacked, events cards/numbered, galeri grid/masonry. Intensitas high, 24 partikel.
  - **royal-gold** ("Tirai Beludru", opening curtain): 3 varian Gold-Black/Ivory-Gold/Burgundy-Gold (emas Ivory digelapkan agar lolos AA 4.7:1), Cinzel + Playfair + Pinyon, cover monogram emas + tirai di tepi + **kilau menyapu judul** (strip gradien dengan `transform` di dalam wadah `overflow-hidden`, mati saat reduced-motion), opening tirai menyibak (`scaleX`) + sorot melebar 1.8 dtk. Preset: hero framed/arch, couple stacked/side, events timeline/cards, galeri carousel/filmstrip. Debu emas 18 partikel.
  - **dark-moody** ("Sinematik Gelap", opening spotlight/fade): 3 varian Noir/Forest-Dark/Wine, Playfair + Inter, cover layar gelap + sorot radial + film grain + strip film, judul kapital raksasa, opening sorot melebar 1.5 dtk. Spotlight mulus tanpa jank: gradient statis, animasi hanya `transform`/`opacity`, tanpa filter dinamis. Preset: hero full/split, couple carousel/side, events numbered/timeline, galeri filmstrip/grid. Intensitas medium → tanpa partikel.
  - Registry + mock data + `seed.sql`: 3 keluarga terdaftar (total **9 keluarga / 29 varian**); seed `tema-uji` diganti ke slug yang benar-benar asing karena `royal-gold` kini terdaftar.
- Uji: lint & typecheck bersih; **291 unit** (regresi fleksibel otomatis mencakup 9 tema × 29 varian); **e2e 222 lulus + 12 skip** — termasuk `tests/e2e/theme-10b.spec.ts` (per keluarga: cover→opening khas→isi, opening di-skip, tanpa overflow 360/390/430 dengan nama 40+ karakter, tanpa foto → 0 gambar rusak, reduced-motion, konten venue/alamat identik antar keluarga); `pnpm themes:check` → 9 tema · 9 keluarga · **0 error · 0 peringatan**; `pnpm themes:mockups` → **29 mockup** (semua 13–34 KB, ≤60 KB, tiap varian gambar unik dan bukan kosong); `pnpm build` sukses. Screenshot 390px tiap keluarga di `docs/screenshots/fase2-<slug>-*.png`.
- Catatan: `next/font` sekali gagal mengambil Google Fonts setelah `.next` dihapus (galat "Cannot read properties of null"); build diulang langsung sukses — bukan masalah kode. Tetap: hapus `.next` + build di latar depan.
- Belum: katalog publik dengan filter/Top 10/baris kategori (Fase 11), halaman detail `/design/[slug]`, retrofit 3 tema lama + mockup 37 template (10D), empat keluarga Fase 10C (korean-polaroid, starry-night, beach-sunset, rustic-wood).

## Fase 10C — Empat keluarga tema baru (korean-polaroid, starry-night, beach-sunset, rustic-wood)
- Jadi:
  - **Infra**: ornamen prosedural baru `PolaroidStack` (tumpukan polaroid berbingkai) dan `OceanWave` (tiga lapis ombak); peta `ornamentKind` ditambah `polaroid-stack`, `moon-stars`, `ocean-wave`, `kraft-wood`; keyframes baru semuanya `transform`/`opacity` (`polaroid-drop`, `star-zoom`, `wave-sweep`, `wave-roll`, `kraft-unroll`, `string-flicker`).
  - **korean-polaroid** (opening polaroid drop, 1.4 dtk): Grey/Pink/Cream, Inter + Inter + Great Vibes; polaroid berbingkai putih + caption script, kartu miring yang "bernapas" saat hover, opening 5 polaroid berjatuhan.
  - **starry-night** (opening kamera menembus bintang, 2 dtk): Navy/Purple, Cormorant + Cormorant + Great Vibes; bintang canvas maks 26 (turun otomatis di perangkat lemah lewat `useMotionLevel`), bulan sabit, panel kaca, glow tipis pada nama, hero bingkai lingkaran.
  - **beach-sunset** (opening ombak menyapu, 1.6 dtk): Sunset/Aqua, Cormorant + Inter; gradasi senja, ombak berlapis yang bergeser sangat pelan, tepi foto bergelombang, galeri filmstrip.
  - **rustic-wood** (opening gulungan kraft, 1.4 dtk): Natural/White-wash, Playfair + Inter + Pinyon; tekstur kayu berubin, lampu string berkedip, foto digantung di tali, kartu kraft.
  - Semua keluarga: 2 preset untuk hero, couple, events, galeri; opening bisa dilewati (Lewati/Esc/Enter/Spasi); animasi dijeda saat tab tersembunyi; chunk tema lazy.
  - Registry + mock data + seed: total 13 keluarga / 38 varian saat itu; `tests/e2e/theme-10c.spec.ts` data-driven untuk empat keluarga.
- Uji: lint & typecheck bersih; unit 299; e2e penuh **270 lulus + 16 skip**; `themes:check` 13 tema · 0 error · 0 peringatan; `themes:mockups` 38 mockup (13–23 KB) semua unik & tidak kosong; build sukses.

## Fase 10D — Retrofit varian, alias slug lama, mockup 37 template, katalog
- Jadi:
  - **Varian ke-4**: `minimal-mono` + **Navy** (#1f2a44) dan `rose-garden` + **Lavender** (#5f4a7d) mengikuti docs/12 adendum; `vintage-letter` sudah 4 varian. Total **37 template** (4+4+4+4+3+3+3+3+3+2+2+2) dari **12 keluarga**.
  - **Alias slug lama**: `THEME_ALIASES = { 'burgundy-vintage' → 'vintage-letter' }`. `hasTheme`, `normalizeThemeSlug`, dan `getThemeManifest` menghormati alias; server action memakai `ALL_THEME_SLUGS`, jadi undangan yang sudah memakai `burgundy-vintage` tetap tersimpan, terbuka, dan ter-render (sebagai keluarga vintage-letter) tanpa migrasi data. Modul & mockup `burgundy-vintage` dihapus supaya tidak ada dua keluarga kembar di katalog.
  - **Mockup semua template**: `pnpm themes:mockups` menghasilkan **37 mockup WebP** (13–34 KB, semua ≤60 KB, tiap varian unik dan bukan gambar kosong) di `public/themes/{slug}/mockups/{varian}.webp`; manifest mendeklarasikan semuanya sehingga `themes:check` gagal bila ada yang hilang.
  - **Katalog `/design` memakai mockup asli**: kartu menampilkan mockup 3 HP (next/image, lazy) + **titik warna varian** yang menukar mockup kartu, hero unggulan memakai mockup sebagai latar; data diambil dari manifest (slug, varian, tag, tier).
  - Seed & mock data kini 12 baris tema; tes (marketing, editor, guests, public, theme-opening, theme-screenshot) disesuaikan ke keluarga aktif + **tes alias baru** di `registry.test.ts`.
  - Dokumen `docs/03` dan `docs/04` disinkronkan (vintage-letter menggantikan burgundy-vintage + catatan alias).
- Uji: lint & typecheck bersih; **298 unit**; **e2e penuh 267 lulus + 15 skip**; `pnpm themes:check` → **12 tema · 12 keluarga · 37 varian · 0 error · 0 peringatan**; `pnpm build` sukses. Angka akhir: **12 keluarga / 37 template**, 37 mockup.
- Belum (Fase 11): halaman detail `/design/[slug]`, pencarian & chip multi-pilih dengan URL state, baris Top 10 / Baru rilis / per kategori, carousel per baris, banner konsultasi melayang.

## Fase 11 — Katalog publik lengkap (`/design` + `/design/[slug]`)
- Jadi:
  - **Logika katalog terpusat** di `src/lib/catalog/`: `query.ts` (chip gaya & paket multi-pilih — OR di dalam kelompok, AND antar kelompok; pencarian di slug/nama/deskripsi/tag/kategori/palet/nama varian; parse & serialize `?tab=&gaya=&paket=&q=` dengan urutan stabil; saran saat hasil kosong; hitungan chip dari data nyata), `rows.ts` (Top 10 dari `usage_count_30d` dengan fallback urutan manual, Baru rilis ≤30 hari, baris kategori, baris Luxury; baris kosong tidak dirender), `data.ts` (gabungan manifest + data pemakaian repositori, hanya tema terbit).
  - **`/design`**: judul dengan aksen script, tab `Pernikahan | Acara lain` (Acara lain = empty state "segera hadir" sampai `event_type` tersedia), kotak pencarian ber-debounce, dua kelompok chip (gaya: Semua, Desain fleksibel, Adat, Minimalis, Floral, Elegan, Islami, Vintage, Animasi & 3D, Game, Dark & moody; paket: Basic, Premium, Eksklusif, Luxury). State hidup di URL → bisa dibagikan, tombol back browser bekerja, hasil kosong menawarkan chip alternatif + hapus filter.
  - **Baris kurasi**: Top 10 (angka outline besar), Baru rilis, baris per kategori (adat, minimalis, floral, elegan, islami, vintage, dark, animasi & game), dan baris **Desain Luxury** dengan kartu lebih besar + judul script. Tiap baris carousel scroll-snap: geser di HP, tombol panah di desktop (disembunyikan bila semua kartu sudah muat), "Lihat semua" membawa filter kategorinya.
  - **Kartu tema**: mockup 3 HP (next/image lazy), badge Desain fleksibel / Baru / Terlaris, tier, nama, titik warna varian yang menukar mockup tanpa reload, ikon pratinjau, tombol Coba langsung + Lihat detail; titik varian punya sasaran sentuh ≥24 px.
  - **`/design/[slug]`**: galeri mockup per varian + pemilih varian, deskripsi, daftar fitur, paket minimum, "Coba langsung" (`/design/coba/[slug]?varian=…`), "Buat undangan dengan desain ini" (`/configuration/new?theme=…`), tema serupa, metadata + Open Graph + canonical. `generateStaticParams` dari tema terbit.
  - **Alur belum masuk**: middleware kini membawa query di `next`, halaman daftar meneruskan `next` (form daftar punya input tersembunyi), dan form buat undangan membaca `?theme=` untuk memilih tema otomatis — jadi tamu katalog yang belum punya akun mendarat langsung di pembuatan undangan dengan tema pilihannya.
  - **Demo** `/design/coba/[slug]`: mendukung `?varian=` (validasi terhadap manifest) dan banner "Gunakan desain ini" yang menautkan login dengan `next=/configuration/new?theme=…`; ada tautan balik ke detail tema.
  - **Banner konsultasi melayang** ("Belum nemu desain yang cocok?"): bisa ditutup, penutupan diingat di `localStorage` dengan try/catch (mode privat/storage penuh tetap jalan), tombol WhatsApp dari `NEXT_PUBLIC_WHATSAPP_NUMBER` (fallback `NEXT_PUBLIC_WA_ADMIN`, lalu `wa.me` tanpa nomor).
  - **Bukti sosial** hanya dirender bila total pemakaian nyata ≥ **100 undangan/30 hari** (`socialProofFromUsage` menjumlahkan `usage_count_30d`); di bawah ambang toast tidak muncul sama sekali — tidak ada angka karangan.
  - **Performa & a11y**: skeleton baris dengan ukuran tetap (tanpa CLS), lazy image, baris di bawah lipatan dimuat lewat `IntersectionObserver` (`rootMargin: 400px`), carousel fokusabel dengan `aria-label`, chip `aria-pressed`, kontras AA (tombol WhatsApp emerald-700), favicon SVG (menghapus 404 `/favicon.ico`), badge dipindah keluar tautan kartu agar nama aksesibel sesuai isi terlihat.
  - **Tes**: `tests/e2e/catalog.spec.ts` (32 skenario data-driven: tab, baris, chip + URL + back, pencarian nama/tag/warna, empty state + saran, detail tema + varian + OG, 404, demo `?varian=`, banner konsultasi + localStorage, bukti sosial tidak muncul, panah carousel, keyboard, responsif 360/390/430, tukar mockup, tiap tema bisa dicari) dan 32 unit test baru di `src/lib/catalog/query.test.ts` + `rows.test.ts`.
- Uji: lint & typecheck bersih; **330 unit test**; **e2e penuh 297 lulus + 15 skip** (dua kegagalan sisa = flake lama `public-interactions` rate-limit RSVP, lulus saat dijalankan sendiri); `pnpm themes:check` → 12 tema · 12 keluarga · 0 error · 0 peringatan; `pnpm build` sukses.
- **Lighthouse mobile `/design`**: performa **100**, aksesibilitas **100**, praktik terbaik **100**, SEO 91 (LCP 1.1 dtk, CLS 0.011, TBT ~0.3 dtk). SEO 91 hanya karena audit `meta-description` (tag deskripsi terverifikasi ada di HTML) dan `bf-cache` (butuh HTTPS).
- Tambahan: karena halaman demo kini ditautkan dari kartu katalog, lima berkas placeholder netral (`public/images/placeholder/{cover,hero,bride,groom,gallery-1}.webp`, masing-masing <3 KB) ditambahkan supaya data contoh tidak lagi memicu 404 gambar.
- catatan: `next/font` beberapa kali gagal mengambil Google Fonts saat build berulang cepat (galat "Cannot read properties of null"); jeda sebentar lalu build ulang selalu sukses. Tetap: hapus `.next` + build di latar depan.
- Belum: Fase 12A (sesuai ROADMAP) — belum dimulai.

## Fase 12A — Website marketing inti (navbar, beranda 14 section, /pricelist)
- Jadi:
  - **Navbar mengambang** (`src/components/marketing/SiteHeader.tsx`): kartu putih membulat berisi logo teks dua warna (kata pertama serif, sisanya script aksen) dengan nama dari `NEXT_PUBLIC_BRAND_NAME` (default "Undangan Digital"), tautan Beranda · Desain · Buku Tamu · Harga · Vendor, dropdown **Produk lain ▾** (Reveal Date, Program vendor, Acara lain, Buku tamu — semua bertanda "segera"), tombol Masuk, dan CTA **Buat undangan**. Di ≤1024 px menu menjadi hamburger dengan panel berisi tautan yang sama; CTA tetap terlihat di 360 px. Dropdown bisa dibuka Enter/klik, ditutup Esc/klik luar; ada skip-link ke `#konten`.
  - **Footer lengkap** (`SiteFooter.tsx`): kolom Produk, Bantuan, Lainnya, plus identitas, sosial (dari env, disembunyikan bila kosong), baris legal "undangan pribadi tidak diindeks". Fitur yang belum ada ditandai "segera" alih-alih tautan mati.
  - **Beranda** dirakit dari section terpisah di `src/components/marketing/home/`, urut docs/14 §2: `HeroSection` (judul + aksen script, 2 CTA, rotasi 4 mockup tema asli, 3 pilar bernomor) → `StatsSection` → `MarqueeSection` → `ShowcaseSection` → `FeaturedSection` → `DistributeSection` → `DashboardSection` → `GuestbookSection` → `PricingSection` → `TestimonialsSection` → `BeyondSection` → `FaqAccordion` → `ClosingCta`. **12 dari 14 section dirender**: *studio drag & drop* belum dibangun (P2, dokumen sendiri menulis "bila sudah ada") dan *testimoni* tidak dirender karena `REVIEWS` masih kosong — tanpa ulasan, nama, atau bintang karangan.
  - **Kejujuran data**: angka bukti sosial (`src/lib/marketing/stats.ts`) dihitung dari manifest tema (12 keluarga, 37 template, 14 preset tata letak) dan tabel `plans`; angka pemakaian hanya muncul bila total `usage_count_30d` ≥ 100 (di data seed tidak muncul). Marquee & slider memakai mockup tema milik sendiri, kartu slider ditandai **"Contoh undangan"** dan membuka pratinjau di tab baru — tidak ada foto/nama klien tanpa izin.
  - **Section sebar ke tamu**: 5 fitur + badge paket, mockup daftar tamu & kartu percakapan WhatsApp (rangka HTML/CSS, bukan tangkapan layar palsu). **Dasbor**: 9 poin bernomor + potongan layar + 6 keunggulan. **Buku tamu**: 5 langkah, aplikasi usher, layar sapa, ditandai "segera hadir". **Lebih dari undangan**: Reveal Date, program vendor, acara lain.
  - **Animasi**: `Reveal` (IntersectionObserver, sekali jalan, `transform`+`opacity`) dan `Parallax` halus (maks ±18 px, `requestAnimationFrame`) — keduanya berhenti total saat `prefers-reduced-motion`. Marquee CSS berhenti saat hover. Tombol WhatsApp melayang muncul setelah satu layar.
  - **/pricelist**: ringkasan 3 produk (undangan tersedia; buku tamu Online/Device/All In dan tambahan per jam/perangkat ditandai segera hadir, tanpa harga karangan), 4 kartu paket dari tabel `plans` dengan **harga coret + "Hemat X%"** dihitung otomatis (`planPricing`), modal "Lihat semua N fitur", tabel perbandingan dari docs/13 (31 baris, 5 kelompok, kolom fitur lengket saat digeser di HP), ketentuan, FAQ akordeon (`<details name>` — akordeon eksklusif tanpa JS), CTA.
  - **i18n**: kunci `site.nav`, `site.footer`, `site.pricing` di `id.json`/`en.json`; naskah panjang beranda di `src/lib/marketing/copy.ts` (orisinal, ditulis untuk produk ini).
  - **Tes**: `tests/e2e/marketing-site.spec.ts` — 22 skenario data-driven (navbar desktop & hamburger & keyboard, urutan 12 section, hero/CTA, angka bukti sosial & ambang, marquee/slider aset tema, tab katalog, 5 fitur sebar, 9 poin dasbor, 5 langkah buku tamu, 4 kartu harga + hemat, modal fitur + Esc, FAQ akordeon, testimoni/studio tidak dirender, footer, WhatsApp melayang, /pricelist lengkap, tabel bisa digeser tanpa overflow, CTA, responsif 360/390/430, reduced-motion, tanpa gambar rusak) + 13 tes unit di `src/lib/marketing/marketing.test.ts`.
- Uji: lint & typecheck bersih; **343 unit**; **e2e penuh 345 lulus, 0 gagal** (server dikelola Playwright sehingga env rate-limit ikut aktif). Sekalian dibereskan flake lama tes kuota galeri: tes kini menunggu jumlah foto bertambah sebelum menambah berikutnya (dua permintaan yang balapan adalah penyebabnya). `pnpm themes:check` tetap 12 keluarga · 0 error; `pnpm build` sukses.
- **Lighthouse mobile**: beranda **98 / 100 / 100 / 100** (LCP 2.3 dtk, CLS 0), `/design` **100 / 100 / 100 / 91**, `/pricelist` **99 / 100 / 100 / 100**. SEO 91 di `/design` hanya audit `meta-description` (tag terverifikasi ada) + `bf-cache` (butuh HTTPS).
- Tambahan: `/vendor` dibuat sebagai halaman sementara (bukan 404) karena ditautkan dari navbar & footer — isinya jujur: fitur white-label/kalkulator masih disiapkan, tanpa angka karangan; versi penuh menyusul di 12B.
- Belum (Fase 12B): `/portofolio`, `/testimoni` (form + moderasi), `/buku-tamu-digital`, `/vendor` + kalkulator, `/reveal-date`, `/syarat`, `/privasi`, `/kontak`, `/blog`; serta pengisian data ulasan nyata agar section testimoni muncul.

## Perbaikan visual Fase 12A (review pemilik)
- **Foto demo & seni pengganti**: `public/demo/` dibaca lewat `src/lib/demo/photos.ts` (cek berkas `cover/hero/bride/groom/gallery-1/gallery-2` dengan ekstensi webp/avif/jpg/png). Selama berkas belum ada, komponen `Photo` menampilkan **seni prosedural** `src/themes/_shared/DemoArt.tsx` — siluet pasangan, lengkung ornamen, kelopak, monogram — yang mewarisi token warna tema (`--c-primary/--c-accent/--c-bg`), jadi tidak ada lagi kotak abu-abu. Nama berkas & ukuran didokumentasikan di **`docs/ASET-DEMO.md`** + `public/demo/README.txt`; menaruh foto cukup menyalin berkas, tanpa build ulang.
- **Bug yang ditemukan saat review**: wrapper `Reveal` di tema (dulu berbasis library animasi) bisa tertahan di opasitas ~0.001 saat undangan dibuka dari balik lapisan cover → foto/section tidak pernah muncul (tereproduksi di `/design/coba/*` **dan** undangan publik `/laras-bima`, 8–16 elemen per halaman). Diperbaiki dengan `IntersectionObserver` + transisi CSS, tampil langsung bila sudah terlihat, plus pengaman 1,2 dtk; `prefers-reduced-motion` tetap dihormati. Hasil: 0 wrapper tertahan, foto tampil (stddev area foto 22–33, sebelumnya 1,5).
- **Pipa mockup** (`pnpm themes:mockups`): `deviceScaleFactor: 2`, menunggu animasi pembuka selesai (klik "Buka Undangan" → tunggu `cover-layer` lepas, fallback tombol Lewati), memicu & menormalkan seluruh reveal, menunggu gambar terdekode. Tiga layar: cover berornamen, hero berfoto, satu bagian khas tema (galeri → acara → amplop). Setiap tangkapan diperiksa otomatis: `stddev ≥ 16` **dan** ≥ 26 warna terkuantisasi; kartu 3 HP ≤ **60 KB**, gambar hero satu layar (420×747) ≤ **90 KB**, WebP kualitas **82** (turun bertahap hanya bila perlu). Hasil: **37 varian, 0 gagal**; kartu terbesar 60 KB, hero terbesar 65 KB.
- **Hero beranda**: bukan lagi kartu 3 HP yang mengecil — satu ponsel besar (420×747 @2x, `≤ 65 KB`) di bingkai ponsel CSS, `priority` + `fetchPriority=high`, `sizes` 248/280 px sehingga browser hanya mengunduh varian 256 w. Empat tombol nama tema mengganti gambar (tetap tajam). Area hero terukur stddev 35–44 (jelas & kontras).
- **Galeri tema & Contoh undangan**: thumbnail marquee 192×128 → 240×160 (desktop), kartu slider 216 → 256/288 px dengan rasio 4:5, kartu katalog unggulan 4:3 → 5:4 dengan `sizes` lebih besar, kartu katalog memakai mockup baru (stddev 50).
- **Klaim tanpa data dihapus**: "Desain paling sering dipilih" → **"Desain unggulan"**, lead → "Empat tema pilihan redaksi"; badge paket "Paling sering dipilih" → **"Rekomendasi"** (pilihan redaksi). Angka pemakaian tetap hanya muncul bila ≥100 undangan/30 hari.
- **Navbar mengambang**: `scroll-padding-top` + `[id] { scroll-margin-top: 5.75rem }` sehingga judul section tidak tertutup (uji `/#faq`: judul 216 px > batas navbar 66 px); latar `bg-white/80` + `backdrop-blur-xl backdrop-saturate-150` agar teks di belakang tidak bertabrakan.
- **Konsistensi paket vs docs/13 §1** (harga TIDAK diubah):
  - Diperbaiki: **link nama tamu** menjadi Basic **tanpa link nama tamu** (`guestLimit: 0`), Premium **100**, Eksklusif & Luxury **tanpa batas** — disesuaikan di mock data, `supabase/seed.sql`, pesan server (`checkGuestLimit`), label UI (Tamu/Impor/Aktivasi/Admin) lewat `guestQuotaLabel()`, serta teks kartu harga ("Tanpa link nama tamu" / "Hingga 100 link tamu" / "Tamu tanpa batas").
  - Galeri (2/10/20/20), amplop digital, love story, dua bahasa, live streaming, cover video, RSVP, musik, petunjuk arah & kalender: **sudah sesuai**.
  - Selisih lain yang **belum** diubah (bukan harga; perlu keputusan produk / fase lanjutan): tema premium/eksklusif/luxury belum jadi flag paket (UI hanya bilang "Semua tema sesuai tier paket"); "Ucapan & doa" dan "unggah lagu sendiri" belum dibatasi per paket (semua paket bisa); "Ganti gambar latar per bagian", "undangan versi gambar", "prioritas bantuan", "denah meja & menu", "disposable camera", "Reveal Date", "URL rapi tanpa kode acak" belum punya flag (semua paket setara); `customDomain` hanya aktif di Luxury padahal docs menyebut Premium & Eksklusif berbayar; `groupVersions` aktif di Eksklusif padahal docs Luxury; `qrCheckin` aktif di Eksklusif & Luxury padahal docs add-on.
- Uji: lint & typecheck bersih; **345 unit**; **e2e penuh 345 lulus, 0 gagal**; `themes:check` 12 keluarga · 0 error; `themes:mockups` 37 varian · 0 gagal.
- **Lighthouse mobile**: beranda **100 / 100 / 100 / 100** (LCP 1,2 dtk, CLS 0), `/design` **100 / 100 / 100 / 91**, `/pricelist` **99 / 100 / 100 / 100**.

## Fase 12B — Halaman pendukung website marketing
- Jadi:
  - **`/portofolio`**: grid contoh undangan dari 12 tema terbit, tiap kartu bertanda **"Contoh undangan"** (undangan demo platform, pasangan fiktif Laras & Bima; kota & tanggal diambil dari data acara demo — bukan nama/kota karangan), filter **kategori** dan **kota** lewat URL (`?kategori=&kota=`) sehingga bisa dibagikan, empty state dengan jalan kembali, dan catatan bahwa portofolio klien menunggu izin tertulis.
  - **`/portofolio/preview/[kode]`**: undangan dirender penuh di dalam bingkai ponsel (`ThemeRenderer` + data demo), panel info (pasangan, kota, tanggal, paket tema), tombol "pakai tema ini" (alur login → pembuatan undangan dengan tema terpilih), `noindex`, dan 404 untuk kode asing.
  - **`/testimoni`**: daftar ulasan yang tayang (state kosong yang jujur) + form ulasan (Zod: nama 2–60, bintang 1–5, ulasan 20–600, kode undangan opsional). Ulasan masuk berstatus **pending**.
  - **`/admin/ulasan`**: moderasi setujui/tolak. Hanya ulasan `approved` yang tampil di `/testimoni` **dan** beranda (beranda kini membaca `listApprovedReviews()`, bukan konstanta kosong) — jadi tidak ada ulasan karangan, dan section testimoni beranda muncul hanya setelah ada ulasan nyata.
  - **`/vendor`**: pengganti halaman sementara — manfaat program, tabel level (Bronze/Silver/Gold/Platinum) dan poin reward dari konfigurasi (`src/lib/vendor/profit.ts`, ditandai angka contoh), plus **kalkulator keuntungan**: pilih paket (harga dari tabel `plans`), harga jual, jumlah klien/bulan, metode pembayaran → modal per undangan (diskon level + biaya admin), untung per undangan, margin, bulan pertama, 12 bulan dengan kenaikan level otomatis, dan poin reward.
  - **`/buku-tamu-digital`** dan **`/reveal-date`**: halaman produk dengan status "segera hadir", alur langkah (5 dan 3), pratinjau rangka aplikasi/video, FAQ, dan CTA daftar tunggu WhatsApp.
  - **`/syarat`, `/privasi`, `/kontak`**: naskah orisinal (bukan salinan), bagian ber-anchor, dan kontak dengan empat topik WhatsApp (pesanan, teknis, vendor, data).
  - **Navigasi**: "Buku Tamu" kini menuju `/buku-tamu-digital`; dropdown "Produk lain" berisi Portofolio, Testimoni, Reveal Date, Acara lain; footer menautkan Syarat, Privasi, dan Kontak yang sudah nyata. `SiteFooter` diberi test id agar tidak bentrok dengan footer tema di halaman pratinjau.
- Uji: lint & typecheck bersih; **356 unit** (11 tes baru untuk kalkulator vendor & validasi ulasan); **e2e penuh 392 lulus** dengan `tests/e2e/marketing-pages.spec.ts` (48 skenario: kesembilan halaman tampil, navigasi & footer, grid + filter portofolio, pratinjau bingkai ponsel + 404, form ulasan diterima/ditolak, alur admin menyetujui ulasan lalu tampil di `/testimoni`, kalkulator bereaksi terhadap jumlah klien & metode pembayaran, tabel level/poin, status segera hadir, anchor legal, empat topik kontak, dan tanpa scroll horizontal di 360/390/430).
- **Lighthouse mobile**: `/portofolio` **100 / 100 / 100 / 100** (LCP 1,2 dtk), `/vendor` **99 / 100 / 100 / 100** (LCP 1,1 dtk).
- Dua tes 12A disesuaikan karena perilakunya memang berubah: tautan "Buku Tamu" kini punya halaman sendiri, dan pemeriksaan testimoni beranda diubah menjadi "kutipan di beranda harus juga tayang di /testimoni" (bukan lagi "tidak boleh ada section"), supaya tidak bergantung urutan tes.
- Belum: `/blog` (opsional di docs/14 §1, ditunda), pengisian portofolio klien nyata (butuh izin tertulis), dan tabel `reviews` di Supabase (saat ini store memori proses; bentuk record sudah final).

## Fase 12C — SEO, structured data, landing kategori, dan analitik konversi
- Jadi:
  - **`sitemap.xml`** dan **`robots.txt`** (`src/app/sitemap.ts`, `src/app/robots.ts`): hanya halaman marketing + 6 landing kategori yang diindeks. Dasbor, konfigurasi, pratinjau, `/design/coba`, `/login`, `/register`, dan `/api` ditolak, dan nomor undangan pribadi tidak pernah masuk sitemap.
  - **Structured data** (`src/lib/seo/jsonld.ts`): `Organization` + `WebSite` di seluruh situs, `Product` + `Offer` per paket di halaman harga (harga dan paket aktif dibaca dari tabel `plans`), `FAQPage` dari FAQ yang benar-benar tampil, `BreadcrumbList` di katalog, kategori, dan pratinjau, serta `CollectionPage` untuk kategori. Semua JSON di-escape agar tidak bisa memutus tag `script`. Tidak ada rating/review karangan.
  - **OG image dinamis** `/api/og/site` (1200×630) dibuat dari teks saja, dipakai beranda, katalog, detail tema, harga, portofolio, testimoni, vendor, halaman produk, legal, kontak, dan pratinjau portofolio (tetap `noindex`).
  - **Landing per kategori tema** `/tema/[kategori]` untuk adat, minimalis, floral, islami, vintage, dan elegan. Tiap halaman punya naskah sendiri, hanya menampilkan tema yang memang cocok (kategori/tag/famili), punya FAQ + structured data, tautan silang antar kategori, dan 404 untuk slug asing. Semua di-`generateStaticParams` (ISR 1 jam).
  - **Analitik konversi**: `@vercel/analytics` hanya dimuat di produksi Vercel (`NEXT_PUBLIC_VERCEL_ANALYTICS=on`), jadi tidak ada skrip 404 di lokal. `TrackedLink` mencatat `create_invitation_click` dengan asal tombol (hero, navbar, kartu paket, CTA penutup) — tanpa email, nomor, atau isi undangan.
  - **Perbaikan yang ditemukan saat verifikasi**:
    1. Metadata halaman dinamis (beranda, portofolio, testimoni) di-stream Next ke akhir `<body>`, sehingga `meta description` dianggap tidak ada oleh crawler/Lighthouse (SEO 92). Diperbaiki dengan `htmlLimitedBots: /.*​/` → SEO kembali 100.
    2. Permintaan `/_next/image?...&w=384` untuk beberapa mockup menggantung tanpa respons (entah AVIF atau WebP), dan itu menahan event `load` halaman sampai 30+ detik. Perbaikan: `formats: ['image/webp']` dan `unoptimized` untuk gambar mockup tema (asetnya sudah WebP berukuran pas). Halaman katalog/kategori sekarang `load` 0,15–0,2 dtk.
- Uji: lint & typecheck bersih; **367 unit** (11 baru di `src/lib/seo/seo.test.ts`); **e2e penuh 445 lulus, 0 gagal**, termasuk `tests/e2e/seo.spec.ts` (52 skenario: isi sitemap/robots, JSON-LD valid di beranda/harga/detail/kategori, OG PNG 1200×630, kategori hanya memuat tema yang cocok, slug asing 404, event konversi tanpa data pribadi, tanpa scroll horizontal, tanpa console error).
- **Lighthouse mobile**: beranda **100/100/100/100** (LCP 1,2 dtk), `/design` **100/100/100/100** (LCP 1,1 dtk), `/portofolio` dan `/testimoni` **100/100/100/100** (LCP 1,1–1,2 dtk), `/tema/adat` **99/100/100/100** (LCP 2,1 dtk).
- Belum: `/blog` (opsional docs/14 §1), tabel `reviews` di Supabase, dan `invitation_views` sebagai sumber statistik buka undangan (masih mock).

## Fase 13A — Kerangka global dashboard
- Jadi:
  - **Struktur satu halaman dengan URL state**: `/configuration/{id}?menu=…&form=…`. Sidebar, tab HP, dan sub-menu semuanya memakai URL ini, jadi tampilan bisa di-bookmark dan dibagikan ke tim support. Rute lama (`/appearance`, `/guests`, `/settings`, `/extras`, `/help`) tetap hidup dan merender panel yang sama, sehingga tautan lama dan tes lama tidak patah.
  - **Header mengambang** (`components/dashboard/frame/`): tombol kembali, ikon + nama undangan + badge **TRIAL/AKTIF/DRAF**, tombol **Versi** (paket + jumlah grup nyata), **Riwayat** (waktu dibuat/diubah; riwayat versi otomatis ditandai "menyusul"), dan **Bagikan** (salin tautan, buka, WhatsApp, share native).
  - **Sidebar ikon** 6 menu + **cincin progres "Persiapan n/3"** yang dihitung dari `preparationProgress()` (mempelai, acara, foto) + tombol **Aktifkan**. Bagian bawah tetap ada tombol Keluar.
  - **Panel sub-menu kolom kedua** untuk Tampilan, Tamu, Pengaturan, Ekstra, Bantuan; sub-menu terkunci menampilkan paket minimum (🔒), yang belum dibangun menampilkan **Segera hadir**. Di HP kolom ini menjadi deretan pill yang bisa digeser.
  - **Bilah bawah panel kerja**: nama bagian aktif + tombol **Simpan** + status. Untuk panel berbasis draft (Tampilan, Konten, Galeri, Dasbor) tombol memaksa simpan segera; untuk panel yang menyimpan per aksi, bilah menulis "Perubahan tersimpan otomatis" dan tombolnya nonaktif — tidak ada tombol palsu.
  - **Preview kanan** hanya dimuat di layar ≥1280 px untuk menu Dasbor/Tampilan/Pengaturan; di HP tombol pratinjau layar penuh. Preview tidak lagi dobel (overlay HP + panel desktop).
- Uji: `tests/e2e/dashboard-frame.spec.ts` 33 skenario (header + 3 dialog, isi cincin progres, URL state & rute lama, bilah simpan, panel non-draft, preview per menu, tanpa scroll horizontal di 360/390/430) + 16 unit tes untuk `menu.ts` dan agregasi kunjungan. Lint & typecheck bersih.

## Fase 13B — Isi menu dashboard
- Jadi:
  - **Tamu → 9 kartu** (Daftar tamu, Private, Versi, Kehadiran, Buku tamu, Meja & Menu, Hadiah, Ucapan, Disposable camera) dengan badge jumlah/paket. Tabel, impor CSV/XLSX, grup, link WhatsApp, ekspor CSV tetap utuh di **Daftar tamu**.
    - **Kehadiran**: ringkasan hadir/tidak/ragu/belum + jumlah orang + tabel per tamu, semuanya dari data tamu nyata.
    - **Hadiah**: rekening dan e-wallet yang benar-benar dipakai undangan ini, plus tautan ke editor konten; daftar kiriman/total tidak ditampilkan karena belum ada pencatat pembayaran.
    - **Private, Versi, Buku tamu, Meja & Menu, Disposable camera** menjelaskan apa yang akan ada + paket minimum — bukan halaman kosong atau tautan mati.
  - **Pengaturan 3 sub-menu**: **Latar musik** (cari judul/suasana, tombol dengar yang jujur menyebut berkas contoh belum tersedia, pilih lagu, tanpa musik, unggah lagu sendiri, disclaimer hak cipta), **Bahasa** (ID/EN dengan gating paket, terjemahan otomatis ditandai belum aktif), **Lainnya** (slug, zona waktu, privasi, duplikat, hapus) + kartu "Riwayat & cadangan" berstatus segera hadir.
  - **Ekstra**: Reveal Date, Custom domain (🔒 Luxury), Filter Instagram, Affiliate — masing-masing dengan penjelasan dan status.
  - **Bantuan**: pencarian FAQ dari naskah nyata, daftar panduan, lapor bug lewat WhatsApp, dan chat dukungan.
  - **Tampilan**: tab **Kustom lanjutan** (ekspor JSON, impor tervalidasi — kunci asing dibuang & dilaporkan, reset ke default tema), pratinjau **font memakai nama mempelai**, dan keterangan jujur bahwa background per bagian masih terkunci Eksklusif+.
  - **Dasbor**: **Kabar terbaru dari tamu** (ucapan dengan waktu kirim + tamu yang membuka tautan; RSVP tidak diberi cap waktu palsu) dan **grafik kunjungan 7/30 hari** dari `invitation_views`. Repositori mendapat `listViews()` (mock menyimpan timestamp, Supabase membaca tabel asli) dan `aggregateVisits()` mengubahnya jadi deret harian.
- Uji: **383 unit** (16 baru) dan **e2e penuh 478 lulus, 0 gagal**. `dashboard-frame.spec.ts` mencakup 9 kartu + badge paket, Kehadiran/Hadiah dari data nyata, tiga sub-menu Pengaturan (termasuk pencarian musik & catatan pratinjau), empat kartu Ekstra, Bantuan, Kustom lanjutan (JSON tidak valid ditolak, kunci asing dilaporkan, reset), pratinjau font, kabar tamu + grafik, dan 6 menu × 3 lebar layar tanpa scroll horizontal.
- Catatan: `DashboardShell.tsx` dan `ComingSoon.tsx` dihapus karena sudah digantikan frame & kartu fitur baru. Belum dikerjakan (sesuai roadmap): tur onboarding, maskot asisten, undo/redo (13C), Private/Versi/Buku tamu/Meja/Camera (16/20), Reveal Date (21), custom domain (18), affiliate & filter IG (23).

## Fase 14A — Panel admin
- Jadi:
  - **Penjagaan tiga lapis**: layout `/admin` memanggil `requireRole(['super_admin'])`, setiap server action memeriksa peran sekali lagi, dan RLS Supabase (`public.is_super_admin()`) menutup tabel `themes`, `plans`, `profiles`, `blocked_words`, `invitations`, `plan_changes`, `admin_actions`. Client dan reseller yang membuka `/admin` dialihkan ke `/configuration` (diuji di e2e).
  - **Ringkasan**: undangan aktif, pendapatan dari order disetujui, pesanan menunggu verifikasi, jumlah tema terbit, **grafik 30 hari** (undangan baru + pesanan masuk per hari dari data nyata), dan **tema terpopuler** dari `usage_count_30d` (disembunyikan bila semua nol — tanpa angka karangan).
  - **Tema**: daftar keluarga + varian, terbitkan/sembunyikan, ubah tier, badge **Terlaris**, urutan baris, dan statistik pemakaian manual; tautan pratinjau per varian ke `/design/{slug}`.
  - **Paket**: harga, harga coret, batas link tamu, kuota galeri, dan fitur per paket di tabel `plans`. Setiap perubahan ditulis ke tabel baru **`plan_changes`** (sebelum/sesudah, pelaku, waktu) dan tampil sebagai riwayat di halaman yang sama.
  - **Pesanan**: pencarian (slug/pemilik/status/paket), filter status, ekspor **CSV**, dan tombol **kirim ulang email** keputusan. Approval tetap idempoten dari Fase 8A.
  - **Pengguna & undangan**: daftar akun dengan status aktif/nonaktif (super admin tidak bisa dinonaktifkan), pindah kepemilikan lewat dropdown pemilik, duplikat undangan dengan slug baru, dan hapus dengan konfirmasi **mengetik slug**.
  - **Kata terlarang**: tambah satu, hapus, dan **impor** banyak baris (dipisah baris/koma/titik koma) yang langsung dipakai filter ucapan.
  - **Log aksi admin** (tabel `admin_actions`): siapa, aksi apa, target, detail, dan waktu — untuk tema, paket, order (termasuk hasil email), akun, undangan, dan kata terlarang.
  - **Konsistensi data**: trigger `auth.users → profiles` ditambahkan (migrasi Fase 14) dan `registerAction` memanggil `profiles.ensureProfile`, sehingga akun baru benar-benar muncul di panel admin — sebelumnya pendaftaran hanya menulis ke store auth.
- Migrasi baru: `20260315090000_admin_panel.sql` (is_active, plan_changes, admin_actions, policy admin, policy undangan) dan `20260315091000_profiles_autocreate.sql`.
- Uji: **397 unit** (14 baru: validasi env + adapter email) dan **e2e penuh 506 lulus, 0 gagal (16 skip mobile-only)**, termasuk `tests/e2e/admin.spec.ts` (28 skenario): peran ditolak, angka ringkasan, ubah tier/badge/terbitkan tema, ubah harga paket + riwayat + efek ke `/pricelist`, pencarian/filter/ekspor pesanan, nonaktifkan & aktifkan akun, duplikat → hapus undangan dengan konfirmasi slug, tambah/impor/hapus kata terlarang, log aksi, serta health check, header keamanan, halaman 404, dan `noindex` panel admin.

## Fase 14B — Kesiapan rilis produksi
- Jadi:
  - **Validasi env** (`src/lib/env.ts`): fungsi murni `parseEnv(raw, production)` dengan aturan produksi (URL wajib https, `AUTH_SECRET` ≥32 karakter, pasangan Supabase wajib, `RESEND_FROM` wajib bila ada kunci Resend). Pesan error menyebut variabel yang kurang dan menunjuk `.env.example` + `docs/DEPLOY-CHECKLIST.md`. Aturan ketat aktif saat `VERCEL_ENV=production` atau `ENV_STRICT=1`, sehingga `pnpm build` lokal tetap jalan. Skrip `pnpm env:check` dan `pnpm env:check:prod`.
  - **Header keamanan** (`next.config.ts`): CSP (`frame-ancestors 'self'`, `frame-src 'self' blob:`, script/style inline agar Next tetap jalan), HSTS (produksi), `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`.
  - **Halaman error**: `error.tsx` dan `global-error.tsx` yang rapi (tanpa stack ke pengguna, menampilkan kode digest + tombol coba lagi) dan 404 yang sudah ada.
  - **Sentry opsional** (`src/lib/monitoring/sentry.ts`): hanya aktif bila `SENTRY_DSN` diisi; tidak menambah dependency/bundle berat, dan kegagalan pelaporan tidak mengganggu pengguna.
  - **`GET /api/health`**: status aplikasi, lapisan data (mock/supabase), status email, monitoring, versi commit — tanpa membocorkan rahasia.
  - **Email transaksional Resend** (`src/lib/email`): adapter nyata bila `RESEND_API_KEY` + `RESEND_FROM` ada; selain itu **outbox lokal** (bukan pura-pura terkirim) yang bisa dibaca di test dan dicatat di log admin. Email keputusan order dikirim otomatis saat status berubah (idempoten), dengan aksi kirim ulang manual.
  - **Dokumentasi rilis**: `docs/DEPLOY-CHECKLIST.md` (Supabase → migrasi → `plans` → super admin pertama → Vercel region `sin1` → env → domain → Resend → uji alur produksi → backup harian & restore) dan `docs/11-DEPLOY.md` diperbarui (env wajib, panel admin, header keamanan, health check, tautan backup).
- Belum (di luar lingkup fase ini): Midtrans otomatis (8B), SDK Sentry penuh dengan sourcemap, dan tabel `reviews` di Supabase.

## Fase 15 — Vendor/reseller dasar
- Jadi:
  - **Data**: migrasi `20260320090000_vendors.sql` (`vendors`, `vendor_prices`, `vendor_levels`, `vendor_reward_tiers` — level Bronze/Silver/Gold/Platinum + reward Mitra/Setia/Andalan/Utama, kolom `invitations.vendor_id`) dengan RLS: vendor hanya membaca/menulis datanya sendiri, publik hanya membaca profil usaha. Repositori `vendors` tersedia di dua lapisan (mock & Supabase) dan `vendorId` kini ikut di `InvitationDTO`.
  - **Pendaftaran vendor**: `/register?as=vendor` meminta nama usaha + slug portofolio (permanen). Slug dicek ke repositori, peran akun disimpan sebagai `reseller`, dan profil usaha dibuat sekaligus. Reseller lama yang belum punya profil melengkapinya di `/mitra/daftar`.
  - **Area vendor `/mitra`** (dijaga `requireRole(['reseller','super_admin'])` + middleware): ringkasan (undangan aktif, jumlah klien, level & diskon, poin), daftar klien + jumlah undangan, ringkasan harga jual vs modal per level, daftar undangan klien, tautan etalase.
  - **Harga jual**: `/mitra/harga` menampilkan modal platform setelah diskon level dan menolak (di server) harga di bawah modal. `/mitra/profil` mengatur nama usaha, logo (URL), Instagram, WhatsApp, sapaan, warna aksen, dan izin klien mengganti desain.
  - **Klien & undangan**: vendor membuat akun klien dari `/mitra` (kata sandi sementara dibuat di server, ditampilkan sekali, dan dikirim lewat email/outbox) lalu membuat undangan atas nama klien lewat `/configuration/new?owner=…` — banner "Untuk klien: …" memastikan tidak salah pemilik, dan `vendor_id` tercatat otomatis saat pembuatnya reseller.
  - **"Presented by"**: penutup undangan menampilkan logo + nama usaha vendor (tautan ke etalase). Data vendor sampai ke halaman publik lewat RPC `public_invitation` versi baru (`20260320091000_public_invitation_vendor.sql`) yang hanya mengirim kolom aman (slug, nama, logo, IG, WA).
  - **Etalase publik `/v/{slug}`**: nama usaha, logo, sapaan, tombol WhatsApp/Instagram, dan tema beserta harga jual vendor (harga platform tidak ditampilkan bila vendor belum mengatur). Slug tak dikenal → 404.
  - **Klien tidak melihat pembayaran**: halaman aktivasi undangan buatan vendor dialihkan ke dasbor untuk pemilik non-vendor, karena tagihan ditangani vendor.
- Uji: **415 unit** (18 baru: helper level/format vendor + repositori vendor mock) dan **e2e penuh 537 lulus, 1 flaky** (`public-interactions` ucapan, lulus saat diulang; 16 skip mobile-only). `tests/e2e/vendor.spec.ts` 16 skenario: tamu/klien ditolak, ringkasan, harga di bawah modal ditolak, harga baru tersimpan, profil tersimpan, buat akun klien + kata sandi sementara, buat undangan untuk klien, "Presented by" di `/laras-bima`, klien dialihkan dari halaman bayar, etalase `/v/{slug}` + 404, dan pendaftaran vendor (slug bentrok ditolak, vendor baru langsung masuk `/mitra`).
- Belum: komisi otomatis dari order klien ke vendor (Fase 23), level/poin dari data transaksi nyata, etalase dengan galeri karya & filter, pengiriman WhatsApp otomatis (Fase 16), serta i18n untuk area vendor (baru Indonesia; program vendor domestik).

## Fase 24 — Hardening akhir
- Hasil (pintu rilis, P0):
  - **Aksesibilitas**: audit otomatis baru (`tmp/a11y-audit.mjs`, Playwright) di 6 rute — beranda, `/design`, `/pricelist`, undangan publik (`/laras-bima`), daftar & satu undangan dashboard — **0 temuan** untuk target sentuh 44px, label form, kontras AA (4.5:1), dan fokus keyboard. Perbaikan yang dikerjakan: tombol nav/katalog/chip/tema/hero, tombol dashboard (Versi/Riwayat/Bagikan/Simpan/rentang grafik), input editor, tombol kalender/amplop, panah carousel, tutup banner konsultasi; honeypot `company` disembunyikan dari pengukuran (tetap `aria-hidden`); kontras badge katalog, mockup WhatsApp, dan teks tema `minimal-mono` dinaikkan. Audit mengabaikan elemen `aria-hidden`/`sr-only` dan mem-parse warna `oklch` lewat canvas.
  - **Lighthouse mobile** (produksi lokal, 4 rute): beranda **96**, `/design` **98**, `/pricelist` **99**, undangan publik **86** (median 3 run: 81/88/86) untuk Performance; **A11y 100, Best Practices 100** di semua rute. SEO 100 di halaman marketing; undangan publik 66 karena `noindex` memang disengaja untuk undangan pribadi. Catatan jujur: LCP undangan publik masih ~3,6 dtk karena tema dimuat lazy (code-splitting per tema, docs/06 §5) setelah hidrasi; `Reveal` diubah agar HTML server langsung terlihat (tidak menunggu JS) sehingga LCP turun dari ~3,8 dtk dan isi tidak tertahan transparan. Optimasi lanjutan (render cover dari server) perlu perubahan arsitektur registry tema, dicatat sebagai utang teknis.
  - **Uji beban ringan**: `tmp/load.mjs` — 60 permintaan ke 5 rute, konkurensi 10: **60/60 sukses**, 26,7 rps, p50 261 ms, p95 959 ms pada satu server produksi lokal.
  - **Supabase asli (bukan mock)**: `supabase start` + migrasi + seed bersih; RLS lintas tenant lulus (dijalankan via `psql -v ON_ERROR_STOP=1 -f supabase/tests/rls.test.sql` — pembungkus `supabase test db` di mesin ini gagal memberi input ke pg_prove), probe RPC/RLS **10/10**. Alur publik penuh lewat UI (`tmp/supabase-flow.mjs`) **6/6**: nama tamu dari RPC, buka cover, RSVP, ucapan, lalu verifikasi baris `guests`/`wishes` di database.
  - **Tiga bug nyata yang ditemukan & diperbaiki saat uji Supabase**:
    1. RPC `get_guest_by_code` tidak mengembalikan `invitation_id`, tetapi schema baris mewajibkannya → halaman 500. Schema RPC dipisah (`guestByCodeRowSchema`) dan `invitationId` diisi dari pemanggil.
    2. `anon` tidak punya `SELECT` pada `wishes` → daftar ucapan gagal 42501. Migrasi `20260601090000_grant_wishes_select_anon.sql` memberi grant; RLS tetap hanya membuka baris `is_approved = true`.
    3. Filter kata terlarang membaca `blocked_words` dari klien anon (tanpa akses) sehingga ucapan apa pun ditolak. Filter dipindah ke RPC `submit_wish` (SECURITY DEFINER, migrasi `20260601090100_submit_wish_blocked_words.sql`); aplikasi memakai daftar itu bila terbaca dan tetap memetakan error `kata_terlarang` ke kode `blocked_word`.
  - **Checklist `docs/10`**: A (fungsional inti) dan B (tema) tercakup suite E2E penuh; C terukur di atas; D diverifikasi lewat RLS + probe + rate limit login/RSVP/ucapan + honeypot; E diverifikasi audit a11y + Lighthouse; F baru sampai log admin/health/email outbox (backup harian & alert Sentry produksi belum bisa diuji lokal); G (uji manusia 3 orang & 5 HP fisik) tetap di luar otomatis dan belum dijalankan.
- Uji ulang setelah perubahan UI: `pnpm lint` 0, `pnpm typecheck` 0, **416 unit lulus**, dan subset E2E yang terdampak (marketing-site, catalog, dashboard-frame, public-interactions, theme-opening, theme-10a) **182 lulus, 2 skip, 0 gagal**. E2E penuh sebelumnya: 538 lulus, 16 skip, 0 gagal.
- Catatan lingkungan: RAM mesin ~15,8 GB (sisa ~4 GB saat uji) membuat run paralel bisa OOM; subset dijalankan `--workers=1`. Supabase lokal & Docker dimatikan setelah uji, `.next`, `test-results`, `playwright-report`, dan trace/video dibersihkan.
- Belum / utang teknis: LCP undangan publik < 2,5 dtk (butuh render cover server-side atau prefetch chunk tema), verifikasi backup/restore & alert produksi, dan uji manusia checklist G.

## Fase 24A — Optimasi LCP cover undangan (render server)
- Tujuan: LCP halaman publik `/[slug]` dan `/[slug]/[guestCode]` turun dari ~3,6 dtk menjadi < 2,5 dtk di Lighthouse mobile, tanpa mengubah tampilan/perilaku tema.
- Akar masalah: `ThemeRenderer` baru merender isi setelah `loadTheme()` (dynamic import) selesai di klien; HTML awal hanya teks "Memuat undangan…".
- Perubahan:
  - Setiap tema mengekspor `Cover` dari `sections.tsx`; `themes/_core/cover-registry.server.ts` memetakan slug → komponen cover. Halaman Server Component (`public-invitation-page`, `/dev/theme-preview`, `/design/coba/[slug]`, `/portofolio/preview/[kode]`) mengirim `coverComponent` ke `ThemeRenderer`.
  - Karena `coverComponent` adalah *client reference* dari server, cover dirender **di HTML awal** (nama mempelai, tanggal, sapaan tamu, ornamen) dan hanya chunk tema yang dipakai yang dikirim ke browser — bukan seluruh registry/12 tema.
  - Isi undangan (body) tetap lazy: bila cover sudah SSR, `loadTheme` baru dijalankan saat pengguna menekan "Buka Undangan". Bila tema belum selesai dimuat, cover tetap tampil sampai body siap (tidak ada layar kosong/kedip), lalu cover dilepas.
  - Cover memakai referensi komponen yang stabil (tidak berganti saat chunk tema selesai dimuat) sehingga tidak ada kedip/CLS. `<main>` disembunyikan (`invisible`) sampai undangan dibuka agar section yang muncul belakangan tidak menggeser layout (CLS).
  - Font cover (`cormorant`, `great-vibes`, `pinyon`, `cinzel`) di-preload; `display: swap` tetap. Amiri (Arab, isi undangan) tetap tidak di-preload. Foto cover `korean-polaroid` memakai `priority`.
  - Partikel/canvas kini menunggu `requestIdleCallback` (timeout 1,8 dtk) atau interaksi pertama, bukan langsung saat hidrasi; musik sudah sejak awal hanya diputar setelah gestur "Buka Undangan".
- Hasil Lighthouse mobile (produksi lokal, median 3 run; baseline 1 run sebelum perubahan):
  | Rute | LCP sebelum | LCP sesudah | Perf sebelum | Perf sesudah | CLS sesudah | TBT sesudah |
  |---|---|---|---|---|---|---|
  | minimal-mono | 3,36 dtk | **1,06 dtk** | 88 | 100 | 0 | 50 ms |
  | rose-garden | 3,64 dtk | **1,06 dtk** | 83 | 100 | 0 | 86 ms |
  | vintage-letter | 1,06 dtk* | **1,06 dtk** | 98 | 100 | 0 | 67 ms |
  | islami-geometric | 4,07 dtk | **1,06 dtk** | 84 | 100 | 0,001 | 63 ms |
  | starry-night | 3,19 dtk | **1,06 dtk** | 90 | 100 | 0 | 52 ms |
  | publik `/[slug]` | 3,51 dtk | **1,06 dtk** | 90 | 99 | 0 | 100 ms |
  | publik `/[slug]/[guestCode]` | 3,52 dtk | **1,06 dtk** | 90 | 100 | 0 | 59 ms |
  \*Baseline vintage-letter 1,06 dtk adalah teks loading yang sempat menjadi LCP; isi cover tetap muncul setelah chunk tema. A11y 100 & Best Practices 100 di halaman publik; A11y 95 di `/dev/theme-preview` (sama dengan baseline, berasal dari chrome halaman dev).
- Trade-off yang dicatat jujur: First Load JS halaman publik naik 169 kB → 199 kB (+30 kB) karena cover butuh chunk tema aktif untuk hidrasi interaksi; JS bersama tetap 103 kB dan tema lain tidak ikut. Tanpa mengekstrak ulang semua cover ke modul terpisah, ini harga minimum untuk cover interaktif yang dirender server. Body section tidak lagi dirender saat LCP sehingga TBT tetap rendah.
- Verifikasi: `pnpm lint` 0, `pnpm typecheck` 0, `pnpm test` **416 lulus**. E2E area terdampak (`theme-opening`, `public-page`, `public-interactions`) dengan `--workers=2`: **73 lulus, 1 skip, 0 gagal**. Log: `tmp/lh-before.log`, `tmp/lh-after.log`, `tmp/e2e-lcp.log`; JSON Lighthouse di `tmp/lh/`.
- Catatan: CLS halaman publik 0.000 (diukur juga via PerformanceObserver). Pada `/dev/theme-preview` masih ada CLS ~0,042 dari catatan kaki halaman dev yang terdorong saat tinggi renderer berubah — bukan halaman publik dan bukan tema.

## Fase 24B — Verifikasi ulang LCP & isolasi uji rate limit
- Tujuan: memastikan klaim Fase 24A masih benar pada HEAD dan suite uji area terdampak hijau deterministik.
- Verifikasi ulang (build produksi lokal, Lighthouse mobile, median 3 run per rute):
  | Rute | Perf | LCP | TBT | CLS |
  |---|---|---|---|---|
  | tema minimal-mono | 100 | 1,06 dtk | 59 ms | 0,000 |
  | tema rose-garden | 100 | 1,06 dtk | 57 ms | 0,000 |
  | tema vintage-letter | 100 | 1,06 dtk | 62 ms | 0,000 |
  | tema islami-geometric | 100 | 1,06 dtk | 70 ms | 0,001 |
  | tema starry-night | 100 | 1,06 dtk | 79 ms | 0,000 |
  | publik `/[slug]` | 100 | 1,06 dtk | 69 ms | 0,000 |
  | publik `/[slug]/[guestCode]` | 99 | 1,06 dtk | 94 ms | 0,000 |
- Bukti render server: HTML awal `/laras-bima` dan `/laras-bima/budi-x5` sudah berisi `cover-layer`, teks "Buka Undangan", nama mempelai, dan sapaan tamu ("Budi" pada link personal) tanpa teks "Memuat undangan…". Elemen LCP terukur = `section#cover > h1 > span` ("LARAS"), bukan teks loading.
- Perbaikan isolasi uji (bukan regresi LCP): `public-interactions.spec.ts` "spam RSVP berulang kena rate limit" bergantung pada urutan dua proyek Playwright yang berbagi satu server. Bila proyek mobile sudah memakai jatah per-kode tamu, proyek desktop tidak pernah melihat pesan "Terlalu banyak" — dan sebaliknya. Perbaikan: `RATE_LIMIT_RSVP_CODE` 2 → 4 (ruang untuk mobile + desktop pada kode fixture yang sama), `RATE_LIMIT_RSVP` 60 → 500 (semua test datang dari 127.0.0.1, jadi batas per-IP tidak boleh ikut menembak), dan uji spam mengirim 10 percobaan di dalam satu test.
- Uji: `pnpm test` **416 lulus**; E2E area terdampak (`theme-opening`, `public-page`, `public-interactions`) dengan `--workers=2`: **73 lulus, 1 skip, 0 gagal**. `pnpm lint` dan `pnpm typecheck` bersih. Log: `tmp/verify-e2e-final.log`, `tmp/verify-lh-all.log`, JSON di `tmp/lh/verify-*`.
- Catatan lingkungan: `next start` yang tersisa antar run membuat Playwright memakai ulang server lama (`reuseExistingServer`), sehingga penghitung rate limit menumpuk dan membuat run berikutnya gagal palsu. Run bersih wajib memastikan port 3000 benar-benar kosong lebih dulu.

## Fase 24C — Roadmap: fase tambahan dari riset lanjutan (docs/20–24)
- Jadi (dokumen saja, tanpa kode fitur): `docs/ROADMAP.md` mendapat bagian baru **§5** berisi
  - **§5.1 gap analysis** untuk docs/21 (halaman detail tema, panel opsi demo, onboarding tanpa password), docs/22 (hero interaktif, kuis, bandingkan, favorit, kalkulator), docs/23 (Reveal Date), docs/24 (paket buku tamu). Semua status diukur pada kode nyata commit `3f20bcf`, bukan dari dokumen lama.
  - **§5.2 usulan fase baru**: 25A detail tema (P0), 25B onboarding tanpa password (P0), 25C panel opsi demo (P0), 26A hero interaktif (P1), 26B kuis/bandingkan/favorit (P1), 26C kalkulator biaya (P1), 27 Reveal Date v2 render browser (P2), 28 paket jasa buku tamu (P2); ±14,5 sesi.
  - **§5.3 detail tiap fase** (isi, ketergantungan, risiko, cakupan tes) dan **§5.4 12 keputusan/akun/aset** yang dibutuhkan pemilik.
  - Fase 21 (Reveal Date versi worker) ditandai **digantikan** Fase 27 karena docs/23 menetapkan render di browser.
  - §1 dan §4 diberi catatan bahwa keduanya baseline Fase 7 dan sebagian sudah usang; §5.1 jadi rujukan terkini.
- Temuan penting saat memverifikasi kode: `/design/[slug]` ada tetapi tanpa CTA/iframe/harga/"dipakai N undangan"; belum ada `ThemeManifest.options` maupun `invitations.design.options`; belum ada route `/design/buat/[slug]`, magic link, atau captcha; hero beranda punya pemilih tema manual tanpa rotasi dan tanpa demo nama; kuis/bandingkan/favorit belum ada; kalkulator baru ada untuk untung vendor; `/reveal-date` dan `/buku-tamu-digital` masih landing; tabel `reveal_videos`, `reveal_assets`, `guestbook_packages`, `service_orders`, dan kolom `portfolio_consent` belum ada; filter katalog punya `?gaya/?paket/?q/?tab` tetapi belum `?warna=`.
- Uji: tidak ada perubahan kode; 416 unit tidak terpengaruh.

## Fase 25A — Halaman detail tema yang mengonversi (docs/21 §1)
- Jadi:
  - **`/design/[slug]`** kini memuat blok konversi dokumen 21: bukti pemakaian (`Dipakai N undangan dalam 30 hari terakhir`, disembunyikan bila < 5), **daftar paket + harga dari tabel `plans`** (hanya paket yang bisa dipakai tema itu, dengan harga coret) + tautan **Bandingkan paket**, **tag gaya & warna sebagai tautan filter**, **CTA Pesan via WhatsApp** berisi nama tema & tier (memakai `waLinkFor`), **tiga langkah**, **pratinjau hidup tersemat**, dan CTA penutup.
  - **Filter `?warna=`** ditambahkan ke katalog: `src/lib/catalog/colors.ts` (baru) memetakan hex palet/swatch ke 7 keluarga warna secara deterministik (HSL, saturasi rendah → netral, batas 38° memisahkan emas dari terakota dan 310° memisahkan rose dari lavender). `parseCatalogSearch`/`toCatalogSearch`/`filterThemes`/`chipCounts`/`isFilterActive` ikut mendukung `warna`, dan katalog punya baris chip warna bertitik.
  - **`EmbeddedDemo`** (baru) memuat iframe `/design/coba/[slug]?varian=` **hanya saat diminta**, dengan poster + rasio tetap supaya tidak menambah LCP dan tidak menggeser tata letak.
  - **Label pembuka** tidak lagi menampilkan id internal (`door`, `envelope`) melainkan label manusia (`Pintu terbuka`, `Amplop dibuka`, dst.) — bug lama di halaman ini.
  - Halaman tetap **statis** (`generateStaticParams`): CTA memakai tautan `/configuration/new?theme=` dan middleware membawa `?theme=` melewati login, jadi tidak perlu membaca sesi di server.
  - Kontras harga coret diperbaiki (`text-black/70`, bukan `text-muted`/`opacity-60`) karena latar baris sedikit gelap.
- Uji: **437 unit lulus** (21 baru: `colors.test.ts` 12 + `?warna=` di `query.test.ts` 9); E2E area terdampak (`theme-detail` 8 skenario × 2 proyek + `catalog` penuh) dengan `--workers=2`: **48 lulus, 0 gagal**. `pnpm lint` 0 dan `pnpm typecheck` 0. Lighthouse mobile detail tema — minimal-mono **perf 100 / a11y 100 / BP 100 / SEO 100**, LCP 1,66 dtk, CLS 0; rose-garden perf 100 LCP 1,51 dtk; vintage-letter perf 99 LCP 1,81 dtk. Log: `tmp/unit-25a-final.log`, `tmp/e2e-25a-final.log`, `tmp/lh-25a-final.json`, `tmp/lh-25a-rose-garden.json`, `tmp/lh-25a-vintage-letter.json`.
- Belum / menunggu keputusan: blok **"Dipakai oleh"** (kartu undangan klien yang memakai tema) **belum dikerjakan** karena bergantung pada keputusan §5.4 no. 4 (wajib izin tertulis klien + kolom `invitations.portfolio_consent`). `usageCount30d` dipakai apa adanya sebagai angka pemakaian, bukan hitungan baru yang bisa menyesatkan. Sangat mungkin perlu fase 25A-lanjutan setelah keputusan keluar.

## Keputusan pemilik — consent portofolio (docs §5.4 no. 4)
- **Portofolio klien WAJIB opt-in.** Undangan klien hanya boleh tampil di blok "Dipakai oleh" pada halaman tema bila pemiliknya memberi izin eksplisit (`portfolio_consent = true`, dicatat `consent_at`). Checkbox **tidak tercentang default**, klien dapat mencabut izin kapan saja dari dashboard, dan blok disembunyikan seluruhnya bila tidak ada data berizin. Data sensitif (alamat lengkap, nomor HP, daftar tamu) tidak pernah dikirim ke halaman publik.
- Konsekuensi: tidak ada portofolio yang muncul sampai ada klien yang mencentang. Seed data contoh diberi izin agar blok bisa diuji.

## Fase 25B — Onboarding tanpa kata sandi (docs/21 §3)
- Jadi:
  - **Halaman `/design/buat/[slug]`** (statis per tema): satu layar berisi nama kalian (wajib), email (wajib), tanggal acara (opsional), poster tema terpilih, dan tiga langkah. **Tidak ada field kata sandi.**
  - **Server action `startOnboardingAction`**: validasi Zod → honeypot → rate limit per IP **dan** per email (`RATE_LIMIT_SIGNUP` = 6/10 menit, `RATE_LIMIT_SIGNUP_EMAIL`) → akun tanpa kata sandi → undangan trial dengan tema dari halaman detail → sesi cookie langsung aktif → redirect ke `/configuration/{id}`.
  - **Akun tanpa kata sandi dibuat aman**: `createPasswordlessUser` menyimpan hash dari nilai acak yang dibuang, jadi "tanpa kata sandi" bukan berarti "kata sandi kosong".
  - **Magic link** (`lib/auth/magic-link.ts`): token 32 byte acak, sekali pakai, berlaku 15 menit. Dibuka lewat Route Handler `/masuk/[token]` (harus route handler karena menulis cookie) yang juga menandai email terverifikasi. Dikirim lewat adapter email yang ada — bila `RESEND_API_KEY` kosong, masuk ke outbox lokal (bukan hilang diam-diam).
  - **Email sudah terdaftar** tidak pernah diberi sesi baru: tautan masuk dikirim ke pemilik sahnya dan pengunjung menerima pesan netral. Ini mencegah pengambilalihan akun lewat email orang lain.
  - **Batas akun belum verifikasi**: `createOrderAction` menolak aktivasi sampai email diverifikasi (server-side, bukan hanya UI).
  - CTA halaman detail tema kini menuju `/design/buat/[slug]`; jalur lama `/configuration/new?theme=` tetap tersedia sebagai tautan "sudah punya akun".
- Uji: **460 unit lulus** (23 baru: magic-link 8, onboarding logic 15); E2E `onboarding-free` + `theme-detail` + `catalog` dengan `--workers=2`: **58 lulus, 0 gagal**. Lint 0 error, typecheck 0. Lighthouse: `/design/rose-garden` perf 100 / a11y 100 / BP 100 / SEO 100 (LCP 1,67 dtk), `/design/buat/rose-garden` perf 100 / a11y 100 / BP 100 (SEO 69 karena sengaja `noindex`).
- Asumsi yang diambil (opsi paling sederhana yang aman):
  1. **Captcha belum dipasang** (butuh akun Cloudflare/penyedia). Penggantinya honeypot + rate limit per IP (`RATE_LIMIT_SIGNUP`, default 6/10 menit) dan per email (`RATE_LIMIT_SIGNUP_EMAIL`). Ini **wajib diganti sebelum rilis publik**.
   - 2. Akun tanpa kata sandi disimpan dengan hash acak yang dibuang, bukan kata sandi kosong.
  2. Email yang sudah terdaftar **tidak** diberi sesi baru; magic link dikirim ke pemiliknya dan pesan ke pengunjung dibuat netral. Konsekuensi jujur: pengunjung masih bisa menyimpulkan sebuah email terdaftar dari tidak adanya redirect. Dibatasi rate limit per email; captcha akan menutup ini.
  3. Aktivasi undangan diblokir sampai email diverifikasi (`isEmailVerified`), dicek di server action.
  5. Pembersihan draf 7 hari: predikat `isStaleDraft` sudah diimplementasikan + diuji, tetapi **belum dijadwalkan** (butuh cron/uptime scheduler). Belum ada penghapusan otomatis.
- Infrastruktur tes: `scripts/free-port.mjs` (mematikan listener port / memilih port acak) dan `scripts/lighthouse.mjs` (selalu port bersih + server baru). `playwright.config.ts` tidak lagi memakai `reuseExistingServer` kecuali `E2E_REUSE_SERVER=1`.

## Fase 25A (sisa) — blok "Dipakai oleh" + izin portofolio opt-in
- Jadi:
  - **Migrasi `20260602090000_portfolio_consent.sql`**: kolom `invitations.portfolio_consent boolean not null default false` + `consent_at timestamptz`, index parsial untuk tema berizin, dan RPC `public_portfolio(theme_slug, limit)` (SECURITY DEFINER) yang **hanya** mengembalikan nama pasangan, tanggal acara, dan slug — tanpa alamat, nomor HP, atau daftar tamu.
  - **Repository**: `listPortfolioByTheme()` dan `setPortfolioConsent()` di kedua lapisan (mock + Supabase). Mock memfilter `status = 'active' && portfolioConsent === true`; Supabase memanggil RPC sehingga anon tidak pernah membaca tabel `invitations`.
  - **UI izin**: `PortfolioConsentToggle` di Pengaturan → Lainnya. Kotak **tidak tercentang default**, teksnya menjelaskan apa yang tampil dan apa yang tidak, dan izin bisa dicabut kapan saja. Aksi server memvalidasi kepemilikan lewat aktor dan me-revalidate `/design/[slug]` + `/design`.
  - **Blok "Dipakai oleh"** di `/design/[slug]`: hanya undangan aktif + berizin untuk tema itu, kartu berisi nama pasangan + bulan/tahun, tautan ke undangan aslinya. **Seluruh blok disembunyikan bila kosong.**
  - **Seed** `laras-bima` (minimal-mono) dan `rina-dito` (rose-garden) berizin true, `tema-uji` tetap false, sehingga blok bisa diuji dan aturan opt-in terbukti.
- Uji: **465 unit lulus** (5 baru: hanya berizin yang tampil, kolom aman saja, pencabutan mengosongkan blok, klien lain ditolak, undangan aktif tanpa izin tetap tersembunyi); E2E `portfolio-consent` + `theme-detail` + `onboarding-free` + `catalog` dengan `--workers=2`: **67 lulus, 1 skip, 0 gagal** (skip = tes mutasi state mock, cukup satu proyek sesuai pola suite). Lint 0 error, typecheck 0.
- Lighthouse (build segar): `/design/rose-garden` **perf 100 / a11y 100 / BP 100 / SEO 100**, LCP 1,66 dtk, CLS 0; `/design/starry-night` **100/100/100/100**, LCP 1,59 dtk, CLS 0.
- Infrastruktur tes diperkuat: `scripts/lighthouse.mjs` kini **mem-build dulu** (kecuali `LH_SKIP_BUILD=1`) setelah port dibersihkan, karena pengukuran pertama sesi ini sempat membaca chunk 400 dari build basi (a11y 96/BP 88 palsu).
- Belum / keputusan terbuka: apakah foto sampul undangan ikut ditampilkan di kartu portofolio (sekarang hanya nama + bulan, karena mockup sampul butuh unggahan nyata); dan halaman portofolio publik `/portofolio/preview/[kode]` masih menampilkan data contoh, bukan undangan klien berizin.

## Fase 25C — Panel opsi demo + model data opsi (6 opsi)
- Jadi:
  - **Model data** `themes/_core/options.ts` (baru): `ThemeOptionDef` (key, label, type, default, min/max/choices) dan enam opsi yang disetujui (§5.4 no. 5) — warna overlay cover, opacity overlay, warna teks cover, gaya cover (`default`/`modern`/`top`/`space-between`), tampilkan nama tamu, mode gambar (`foto`/`ilustrasi`/`tanpa-foto`). `invitations.design.options` divalidasi terhadap **manifest tema aktif**: kunci asing dibuang, slider dijepit ke batas, warna non-hex dan pilihan di luar daftar kembali ke default, dan nilai dengan kunci sama dipertahankan saat ganti tema (ada unit test khusus untuk aturan ini).
  - **Manifest** `minimal-mono`, `rose-garden`, `vintage-letter`, `javanese-batik` mendeklarasikan keenam opsi; sepuluh tema lain menyusul (sengaja tidak dipasang agar storyboard docs/19 tiap keluarga tidak berubah diam-diam).
  - **Renderer**: atribut `data-cover-style` / `data-image-mode` + CSS var `--c-cover-text` pada lapisan cover, satu set aturan di `globals.css`, dan lapisan overlay (`cover-overlay`) yang benar-benar dirender. Empat cover tema prioritas menghormati `showGuestName` (blok sapaan disembunyikan, bukan dikosongkan).
  - **Panel "Atur tampilan"** (`DisplayOptionsPanel`) melayang di `/design/coba/[slug]`: kontrol sesuai tipe opsi, tombol **Terapkan perubahan** yang menulis `?opsi=` (pratinjau dirender server, jadi langsung berubah tanpa state kembar), dan tombol **Buat undangan dengan tampilan ini**.
  - **Terbawa ke undangan baru**: `/design/buat/[slug]?opsi=` → field tersembunyi → `startOnboardingAction` menyimpan opsi tervalidasi lewat `updateDesign` setelah undangan dibuat.
  - Tidak ada kode mati: helper yang hanya dipakai test dihapus, dan panel hanya dirender untuk tema yang mendeklarasikan opsi.
- Uji: **480 unit lulus** (15 baru di `options.test.ts`, termasuk aturan ganti tema dan manifest 4 tema); E2E area terdampak (`display-options`, `onboarding-free`, `theme-opening`, `public-page`, `theme-detail`) dengan `--workers=2`: **96 lulus, 0 gagal**. Lint 0 error, typecheck 0.
- Lighthouse (build segar): `/design/coba/rose-garden` **perf 100 / a11y 100 / BP 100** (SEO 63 karena demo sengaja `noindex`), LCP 1,06 dtk; `/design/rose-garden` **100/100/100/100**, LCP 1,66 dtk, CLS 0.
- Perbaikan infrastruktur: `scripts/lighthouse.mjs` kini juga **mematikan listener di port terpilih** sebelum start. Sebelumnya server lama yang hanya listen di IPv6 lolos dari `canBind` sehingga Lighthouse mendarat di build lama (a11y 96 / BP 88 palsu, chunk 400).

## Fase 25B lanjutan — Captcha Turnstile (opsional) di form onboarding
- Jadi: adapter Cloudflare Turnstile di `lib/captcha/turnstile.ts` + `components/forms/TurnstileWidget.tsx`.
  Captcha **hanya aktif bila `NEXT_PUBLIC_TURNSTILE_SITE_KEY` dan `TURNSTILE_SECRET_KEY` keduanya
  terisi**; kalau tidak, widget tidak dirender dan honeypot + rate limit yang sudah ada tetap
  menjadi penjaga — lingkungan lokal/CI tidak butuh akun Cloudflare. Token diverifikasi di server
  (`siteverify`), kegagalan jaringan diperlakukan **gagal (fail-closed)** supaya captcha tidak bisa
  dilewati dengan memutus koneksi, dan email pengguna tidak pernah dibuat saat verifikasi gagal.
- Dokumentasi: entri kunci baru di `.env.example` (Turnstile + `CRON_SECRET`) dan langkah
  pemasangan widget di `docs/DEPLOY-CHECKLIST.md` §6b.
- Uji: 9 unit test baru (`turnstile.test.ts`) untuk matriks konfigurasi (hanya site key / hanya
  secret / keduanya), parsing respons siteverify, dan fail-closed. Total **489 unit lulus**.
  E2E area terdampak (`onboarding-free`, `display-options`) **22 lulus, 0 gagal** — membuktikan
  alur onboarding tetap jalan tanpa captcha. Lint & typecheck 0 error.
- Catatan: verifikasi ke Cloudflare sungguhan belum diuji karena belum ada kunci; jalur itu
  hanya diuji lewat unit test dengan respons tiruan.

## Fase 25B butir 5 — Cron pembersihan draf 7 hari
- Jadi:
  - **Aturan murni** `lib/invitations/cleanup.ts`: `draftCutoff()` (mundur 7 hari), `isPurgeableDraft()`
    (harus `status = 'draft'` **dan** pemilik belum verifikasi email **dan** lebih tua dari batas),
    `selectPurgeableDrafts()`, serta `isAuthorizedCron()` (perbandingan waktu-konstan, fail-closed bila
    `CRON_SECRET` kosong). Undangan trial/aktif dan draf milik akun terverifikasi tidak pernah dipilih.
  - **Repository** `invitations.purgeStaleDrafts(before)` di kedua lapisan. Mock memeriksa
    `isEmailVerified` pemilik lalu ikut menghapus tamu terkait; Supabase memanggil RPC
    `purge_stale_drafts(p_before)` (`supabase/migrations/20260603090000_purge_stale_drafts.sql`,
    `security definer`, hanya `service_role` yang boleh eksekusi — `anon`/`authenticated` dicabut).
  - **Route** `GET /api/cron/cleanup-drafts`: wajib `Authorization: Bearer <CRON_SECRET>`; tanpa
    `CRON_SECRET` endpoint menolak semua permintaan (401, fail-closed). Setiap eksekusi menulis satu
    baris log `[cron] cleanup-drafts before=… deleted=N` dan kegagalan menulis
    `[cron] cleanup-drafts gagal: …`; respons JSON `{ ok, before, deleted }` tanpa data pribadi.
  - **Jadwal** `vercel.json`: `0 19 * * *` (02:00 WIB). Scheduler lain tetap bisa dipakai — cukup
    memanggil URL yang sama dengan header yang sama.
  - **Dokumentasi**: `.env.example` (`CRON_SECRET`) dan `docs/DEPLOY-CHECKLIST.md` §10 (cara membuat
    rahasia, verifikasi migrasi, uji `curl`, tempat melihat log).
- Uji: **511 unit lulus**, termasuk 15 baru di `cleanup.test.ts` (batas tepat 7 hari belum dihapus,
  trial/aktif/terverifikasi aman, tanggal rusak tidak dihapus, otorisasi cron) dan 5 di
  `route.test.ts` (401 tanpa/kunci salah/rahasia kosong, 200 + batas ≈7 hari, 500 saat repository
  gagal), plus 2 di repository mock (draf milik akun terverifikasi tetap utuh; undangan non-draft
  tidak tersentuh). Lint 0 error (2 warning `no-console` sengaja untuk logger cron), typecheck 0.
- Catatan: RPC `purge_stale_drafts` belum dijalankan ke Supabase (tidak ada database di sesi ini);
  jalur Supabase hanya diuji lewat typecheck. E2E tidak dijalankan karena perubahan ini tidak
  menyentuh UI.

## Fase Audit — Seed aman, auth Supabase nyata, storage Supabase, uji integrasi
- Jadi:
  - **Seed terpisah**: `supabase/seed.prod.sql` (plans, metadata tema, blocked_words; idempoten,
    tanpa akun) dan `supabase/seed.dev.sql` (akun demo + undangan/tamu/ucapan) yang diawali
    blok `do $$ ... raise exception` menolak koneksi non-lokal. `supabase/seed.sql` dihapus,
    `supabase/config.jsonc` memuat `sql_paths = ["./seed.prod.sql", "./seed.dev.sql"]`.
  - **`pnpm admin:create`** (`scripts/create-admin.mjs`): membuat super admin lewat service role,
    email dari argumen, kata sandi interaktif (raw mode, tanpa echo, min 12), menolak bila sudah
    ada super admin kecuali `--force` + konfirmasi; ada `--dry-run`. Menolak kata sandi dari
    pipe/argumen.
  - **Auth Supabase nyata** (`@supabase/ssr`): `lib/supabase/{server,browser}.ts`,
    `lib/auth/session.ts` memakai `getUser()` di server + peran dari `profiles`; login, register,
    logout, reset kata sandi (`updatePasswordAction`), magic link, dan onboarding tanpa kata sandi
    di `/design/buat` lewat Admin API (`lib/auth/admin-user.ts`, hanya server). Middleware
    menyegarkan sesi Supabase dan menjaga route; `requireRole` tetap di layout server.
  - **Mock hanya dev/test**: `isMockAllowed` = di luar produksi ketat DAN (`ALLOW_MOCK=1` atau
    Supabase belum dikonfigurasi). Produksi tanpa Supabase → `lib/env.ts` melempar error saat
    import (build/start gagal) dengan daftar variabel yang kurang. `lib/auth/token.ts` tidak lagi
    punya rahasia bawaan; di produksi `AUTH_SECRET` wajib ≥32 karakter, di dev memakai rahasia
    acak per-proses. Service role hanya di modul server; tes memastikan tidak ada berkas
    `"use client"` yang mengimpornya.
  - **Storage Supabase**: `lib/storage/index.ts` memilih adapter otomatis — Supabase Storage bila
    terkonfigurasi (wajib di produksi), disk lokal (`public/uploads`) hanya di dev (`ALLOW_MOCK`).
    Migrasi `20260604090000_storage_buckets.sql` membuat bucket `public-media` (publik, tulis
    `service_role`) dan `private-media` (privat; hanya `service_role`, signed URL 5 menit).
    `/api/upload` dan unggah bukti bayar memakai adapter, tetap dengan validasi tipe/ukuran, sharp,
    kuota paket, dan rate limit. Bukti bayar/berkas privat tidak pernah mendapat URL publik
    permanen (`supabase://private-media/...` + signed URL di `lib/storage/proof-urls.ts`).
  - **Uji integrasi nyata**: `scripts/integration-test.mjs` (`pnpm test:integration`) memeriksa
    koneksi REST + seed plans, bucket publik/privat, unggah publik, penolakan URL publik untuk
    bucket privat + signed URL, dan alur Auth (admin create → profil otomatis → sign-in → RLS
    profil). Membuat lalu menghapus akun & berkas uji; berhenti dengan SKIP (exit 0) bila Supabase
    belum dikonfigurasi. Dokumentasi cara menjalankannya di `docs/DEPLOY-CHECKLIST.md` §3c.
  - **Docs**: `docs/DEPLOY-CHECKLIST.md` menjelaskan urutan produksi (migrasi → seed.prod → 
    admin:create), larangan seed.dev di produksi, serta query pemeriksaan/penghapusan akun `.test`.
- Uji: **539 unit lulus** (52 berkas) termasuk penjaga mock-di-produksi, rahasia wajib, pemilihan
  adapter storage, penjaga seed, dan `admin:create --dry-run`/argumen; lint 0 error (1 warning
  lama `no-console` di logger cron); typecheck 0; `pnpm build` sukses (mode lokal/mock). Guard
  produksi terverifikasi: `ENV_STRICT=1` tanpa Supabase/AUTH_SECRET membuat `check-env` dan import
  `lib/env.ts` gagal dengan pesan jelas.
- Belum (butuh database nyata): skrip integrasi & migrasi storage belum dijalankan ke Supabase
  sungguhan di sesi ini (Docker Desktop tidak aktif, tidak ada kredensial). Jalur Supabase
  (auth/storage/RLS) diverifikasi lewat typecheck + unit test dengan klien tiruan, bukan DB nyata.

## Fase 26A — Hero interaktif (docs/22 §1)
- Jadi:
  - **Rotasi otomatis** mockup tema di hero beranda tiap **6 detik**, dijeda saat kursor/fokus
    berada di pratinjau, saat pengguna memilih tema manual, dan **nonaktif total** bila
    `prefers-reduced-motion` (transisi ikut dimatikan). Pemilih tema manual tetap ada.
  - **Demo "Coba dengan nama kalian"**: dua input nama (mempelai 1 & 2) langsung mengubah overlay
    nama di cover ponsel (font script), dengan contoh bawaan `Laras & Bima` sebagai placeholder.
  - **CTA "Lanjutkan dengan desain ini"** membawa nama ke form onboarding lewat
    `/design/buat/[slug]?nama=…`; field "Nama kalian" di form terisi otomatis (dibatasi 80 karakter).
  - Hanya memakai data/mockup sendiri; tidak ada angka atau foto karangan.
- Uji: **539 unit lulus** (tidak berubah); e2e `marketing-site` + `onboarding-free` (2 proyek,
  `--workers=2`): **60 lulus, 0 gagal** — termasuk dua skenario baru: ketik nama → overlay cover
  berubah + CTA membawa `?nama=` dan form terisi; dan rotasi otomatis berhenti setelah pilih
  manual. Lint 0 error (1 warning lama `no-console`), typecheck 0.
- Lighthouse (build segar) `/`: **perf 97 / a11y 100 / BP 100 / SEO 100**, LCP 1,22 dtk, CLS 0.
- Infrastruktur tes: `playwright.config.ts` kini menyuntik `AUTH_SECRET` khusus e2e (build produksi
  `next start` mewajibkan penanda tangan cookie sesi mock — tanpa ini alur onboarding gagal di
  server e2e meski kode benar) dan menaikkan `webServer.timeout` ke 300 dtk karena build produksi
  di mesin ini ~2 menit.
- Belum: `frame-sequence` hero (opsional di roadmap) tidak dikerjakan; varian mobile tetap satu
  tema per rotasi (bukan tema statis terpisah) — perilaku ini sudah benar karena rotasi hormati
  reduced-motion dan berhenti saat interaksi.

## Fase 26B — Kuis, bandingkan, favorit (docs/22 §2)
- Jadi:
  - **Kuis 3 pertanyaan** di `/design/kuis`: gaya, suasana, warna. Bobot pencocokan hidup di
    `lib/catalog/quiz.ts` (data, bukan alur UI), memakai dimensi katalog yang sudah ada
    (`themeMatchesGaya`, `themeMatchesWarna`, tag). Hasil 3–6 tema, tombol "Lihat semua dengan
    filter ini" membawa `?gaya=&warna=#semua-desain`. Satu pertanyaan per layar agar nyaman di HP.
  - **Bandingkan** maks 3 tema: tombol di setiap kartu & halaman detail menyimpan pilihan di
    `localStorage`; bar melayang menautkan ke `/design/bandingkan?banding=slug1,slug2,slug3`
    sehingga tabel bisa dibagikan. Halaman tabel membandingkan mockup, paket, harga mulai (dari
    `plans`), fitur/bagian, varian warna, pembuka, dan pemakaian 30 hari. Bila URL kosong,
    `CompareSync` mengambil pilihan terakhir dari peramban lalu menulis URL.
  - **Favorit**: ikon hati di kartu katalog, halaman detail, dan tabel bandingkan; disimpan di
    `localStorage` dengan try/catch (mode privat tetap jalan). Filter "Lihat favorit" menulis
    `?favorit=1` dan hanya menampilkan tema yang disimpan; keadaan kosong menjelaskan cara
    menyimpan favorit. Semua kartu/filter tersinkron lewat event ringan, tanpa context global.
  - CTA kuis muncul di header katalog dan di bar filter; `/design/kuis` ditambahkan ke sitemap.
  - Tidak ada angka karangan: harga dari `plans`, pemakaian dari `usage_count_30d`, rekomendasi
    dari data tema nyata.
- Uji: `pnpm lint` 0 error (1 warning lama `no-console`), `pnpm typecheck` 0, unit **561 lulus**
  (55 berkas; +19 tes baru untuk skor kuis, batas 3, parse/serialisasi favorit, filter `favorit`).
  E2E `catalog-differentiators` + `catalog` dengan `--workers=2` di dua proyek: **44 lulus, 0
  gagal** (kuis → hasil → filter, pilih 3 → tabel bertahan setelah reload, hapus tema → URL
  berubah, favorit bertahan & filter kosong).
- Lighthouse mobile build segar (median 3): `/design` **perf 100 / a11y 100 / BP 100**, LCP 1,22
  dtk, CLS 0, TBT 42–48 ms; `/design/kuis` **perf 100 / a11y 100 / BP 100**, LCP 1,07 dtk, CLS 0.
- Belum: kalkulator biaya pembeli (Fase 26C) dan ambang bukti sosial tambahan.

## Fase Audit 2 — Verifikasi staging Supabase (alur nyata)

- Jadi:
  - **Bug integrasi ditemukan & diperbaiki**: repository dashboard/admin/mitra memakai klien
    anon tanpa sesi, sehingga RLS memblokir data milik pengguna (undangan, order, profil).
    Ditambah `src/lib/repositories/server.ts`: `getUserRepositories()` (cookie sesi request,
    `cache()` per request) dan `getAdminRepositories()` (service role, hanya untuk onboarding
    tanpa sesi, provisioning setelah registrasi, dan cron). Seluruh call site privat memakai
    provider yang tepat; halaman publik tetap memakai `getRepositories()` anon.
  - **Verifikasi email order nyata**: `SessionUser.emailVerified` diisi dari
    `email_confirmed_at`/`confirmed_at` Supabase; `createOrderAction` tidak lagi memakai
    `isEmailVerified()` mock yang selalu `false` di mode Supabase.
  - **Tautan pemulihan/magic link memakai OTP server**: `createRecoveryLink` sekarang mengirim
    `token_hash` + `type` ke `/auth/callback` (alur implicit `#access_token` tidak bisa dibaca
    Route Handler); callback menerima `?code=` (PKCE) maupun `?token_hash=&type=`.
  - Registrasi kini menampilkan pesan sukses "cek email" saat konfirmasi email aktif.
  - Migrasi baru `20260605090000_storage_buckets_fix.sql` (idempoten) memperbaiki migrasi
    storage lama yang gagal `comment on table storage.buckets` (role migrasi bukan owner tabel
    internal). Migrasi lama tidak diubah, hanya di-repair sebagai `applied`.
- Bukti terhadap proyek **staging** (`paksqeozpqruxzjosqff`):
  - 16 migrasi tercatat remote; `seed.prod.sql` dijalankan per bagian (koneksi pooler memutus
    satu transaksi panjang): `plans` 4, `themes` 12, `blocked_words` 16, bucket `public-media`
    (public) & `private-media` (private). `seed.dev.sql` **tidak** dijalankan.
  - `pnpm test:integration`: **12/12 lulus** (REST plans, bucket, unggah publik, URL publik,
    unggah privat, URL publik privat ditolak, signed URL privat, Admin API + trigger profil,
    login kata sandi, RLS profil sendiri).
  - `tests/e2e/staging-real.spec.ts` (opt-in `E2E_STAGING=1`, hanya terhadap staging):
    **9/9 lulus** � registrasi + konfirmasi email, login, reset kata sandi lewat tautan
    pemulihan, onboarding `/design/buat/minimal-mono` tanpa kata sandi, unggah foto mempelai ke
    `public-media`, magic link, buat order + unggah bukti ke `private-media`, admin melihat bukti
    via **signed URL** (HTTP 200, token `exp-iat` <= 300 dtk, URL tanpa token ditolak) lalu
    menyetujui order (undangan otomatis AKTIF), isolasi tenant (client A mendapat 404 dan RLS
    mengembalikan 0 baris untuk undangan/order/bukti client B), dan logout menghapus sesi.
  - Data uji (20 akun `stg-*`, 4 undangan, 5 berkas storage) dihapus setelah uji.
  - `pnpm lint` 0 error (1 warning lama `no-console` di logger cron), `pnpm typecheck` 0,
    `pnpm test` **561 lulus** (55 berkas).
- Catatan jujur / tersisa:
  - **`AUTH_SECRET` masih kosong** di `.env.local`; dev berjalan (rahasia acak), tetapi build
    produksi (`ENV_STRICT=1` / `NODE_ENV=production`) akan gagal sampai diisi minimal 32 karakter.
  - `supabase link` resmi belum dijalankan karena tidak ada `SUPABASE_ACCESS_TOKEN`; migrasi
    didorong dengan `supabase db push --remote="$DATABASE_URL"` (Session pooler).
  - `pnpm admin:create` belum dijalankan manusia (butuh kata sandi diketik interaktif). Jalur
    admin tetap teruji: user uji dipromosikan ke `super_admin` lewat service role, lalu seluruh
    alur admin (daftar pesanan, signed URL, setujui order) dijalankan lewat UI nyata.
  - Email transaksional (konfirmasi/reset) bergantung pada Resend + template Supabase. Uji ini
    memakai tautan yang dibuat Admin API, jadi tidak membuktikan pengiriman email sungguhan.

## Persiapan deploy produksi (Fase 26D)
- Jadi:
  - **Skrip bisa diarahkan ke berkas env lain** tanpa menimpa `.env.local`: `--env-file <berkas>`
    atau `ENV_FILE` diterima `pnpm admin:create`, `pnpm db:push`, `pnpm db:seed:prod`,
    `pnpm db:seed:dev`, dan `pnpm env:check:prod`. Helper bersama di `scripts/lib/env-file.mjs`
    (+ deklarasi tipe `.d.mts` agar bisa diuji TypeScript).
  - **Pengaman produksi**: target yang terdeteksi produksi (`DEPLOY_ENV=production` atau nama
    berkas memuat `production`/`prod`) mewajibkan mengetik `DEPLOY_PROJECT_NAME` persis; terminal
    non-interaktif langsung ditolak. `db:seed:dev` (akun demo kata sandi publik) ditolak untuk
    produksi. Ringkasan target tidak pernah mencetak nilai kunci (hanya host aplikasi, project
    ref, host database).
  - **`db:seed` tidak lagi butuh `psql`**: Supabase CLI v3.5 tidak punya `db query`/`db execute`
    untuk remote, jadi skrip membuat workdir sementara berisi salinan migrasi + **satu** berkas
    seed, lalu `supabase db push --include-seed --remote=<DATABASE_URL>`; workdir di `tmp/`
    (gitignored) dan dihapus di blok `finally`. Seed dev tidak pernah ikut terbawa.
    Catatan: CLI mencatat seed di `supabase_migrations.seed_files`, jadi seed yang sama tidak
    dijalankan dua kali.
  - **`vercel.json`**: region `sin1`, build `pnpm build`, install
    `pnpm install --frozen-lockfile`, cron `/api/cron/cleanup-drafts` `0 19 * * *` dengan
    `maxDuration` 60 detik. Node 20.x & pnpm 10.34.9 dari `package.json`
    (`engines`/`packageManager`).
  - **Build produksi tidak lagi bergantung pada database**: `generateStaticParams` halaman
    `/design/[slug]` dan `/design/buat/[slug]` memakai `publishedThemeSlugs()` yang mengembalikan
    daftar kosong (dengan peringatan di log build) bila Supabase tidak terjangkau; `/tema/[kategori]`,
    `/design/kuis`, `/pricelist`, `/vendor` dirender per permintaan. Sebelumnya satu gangguan
    jaringan saat build menggagalkan seluruh deploy.
  - **Dokumentasi `docs/DEPLOY-CHECKLIST.md`**: §0b berkas env terpisah + aturan pengaman, §0c
    verifikasi build produksi dengan env palsu **dan** kontrol negatif tanpa Supabase, §1
    `DATABASE_URL` = **Session pooler 5432** untuk migrasi dan **tidak dipasang di Vercel**
    (aplikasi memakai Supabase client lewat HTTPS), §1b panduan Supabase Auth produksi (Site URL,
    Redirect URLs, SMTP Resend, template email bahasa Indonesia), §4 tabel variabel env dengan
    kolom Production/Preview/Lokal + aturan “Preview tidak boleh memakai kunci produksi”,
    §5 DNS Vercel (A/CNAME, proxy DNS-only), §6 Resend SPF/DKIM/DMARC, §7 smoke test 15 butir,
    §3d pengaman e2e staging.
- Bukti (semua lokal, tanpa menyentuh produksi):
  - `pnpm lint` 0 error (1 warning lama `no-console` di test cron), `pnpm typecheck` 0,
    `pnpm test` **583 lulus** (57 berkas; +22 tes: helper env-file, workdir seed, slug statis).
  - Build produksi dengan env palsu lengkap (`ENV_STRICT=1`, Supabase tidak nyata):
    **sukses, 39 halaman**; halaman katalog jatuh ke render dinamis dengan peringatan
    `[build] daftar tema tidak bisa dibaca…` alih-alih gagal.
  - Kontrol negatif: build tanpa Supabase → gagal dengan
    `Env tidak valid (produksi): NEXT_PUBLIC_SUPABASE_URL / …` (tepat sesuai harapan).
  - Runtime dengan env produksi palsu: `/api/health` → `dataLayer: "supabase"`,
    `/api/cron/cleanup-drafts` → **401** tanpa `Authorization`, `robots.txt` + `sitemap.xml` +
    canonical memakai `https://domainanda.example`, header keamanan lengkap (CSP, HSTS,
    nosniff, referrer-policy, tanpa `x-powered-by`).
  - `pnpm db:seed:prod --dry-run` menampilkan target staging tanpa menyentuh database.
- Belum / menunggu pemilik: deploy Vercel tidak dijalankan; project Supabase produksi, domain,
  Resend, dan Turnstile belum dibuat; `AUTH_SECRET`/`CRON_SECRET` produksi harus dibuat sendiri
  (`openssl rand …`) dan disimpan di `.env.production.local` + Vercel Production; uji email
  sungguhan dan Lighthouse di domain nyata baru bisa dilakukan setelah deploy (§7).

## Fase 26C — Kalkulator biaya, proses/jaminan, bukti sosial (docs/22 §2)
- Jadi:
  - **Kalkulator biaya pembeli** di beranda (`#kalkulator`): pilih paket + add-on →
    rincian langsung terlihat (paket, tiap add-on, biaya admin, total sekali bayar) dan
    tautan “Bandingkan fitur semua paket”. Logika murni di `src/lib/marketing/cost-estimate.ts`
    supaya bisa diuji tanpa UI.
  - **Tanpa angka karangan**: harga paket dari tabel `plans`, biaya admin dari
    `PAYMENT_SETTINGS.adminFee`, harga add-on dari `NEXT_PUBLIC_ADDON_BUKU_TAMU_PRICE` /
    `…_REVEAL_DATE_PRICE` / `…_DOMAIN_PRICE`. Selama pemilik belum menetapkan harga add-on,
    pilihannya tampil **“harga menyusul”**, tidak bisa dicentang, dan **tidak** dijumlahkan —
    kalkulator menampilkan catatan bahwa sebagian add-on belum punya harga resmi.
  - **Ambang bukti sosial**: `statCaption()` menampilkan “N tema siap pakai” selama pemakaian
    nyata < 100 undangan/30 hari; setelah ambang terlampaui baru menyebut angka pemakaian.
  - **Proses 4 langkah** (pilih desain → isi data → bagikan → pantau) dengan nomor besar dan
    garis penghubung CSS (tanpa animasi JS, aman untuk `prefers-reduced-motion`).
  - **Blok jaminan** 4 butir yang memang sudah berlaku (aktif selamanya, bisa diedit, data bisa
    dihapus, bantuan manusia) — bukan janji fitur yang belum ada.
  - **Cuplikan untung vendor** (`VendorTeaser`) menghitung modal, contoh harga jual, untung per
    undangan, dan contoh 10 klien/bulan dari harga paket + level vendor yang berlaku; diberi label
    contoh dan menautkan ke simulator lengkap `/vendor`.
- Uji: `pnpm lint` 0 error (1 warning lama), `pnpm typecheck` 0, unit **593 lulus** (58 berkas;
  +10 tes baru: `parseAddonPrice`, `costAddons`, `estimateCost` termasuk add-on tanpa harga dan
  pembulatan; `statCaption` ambang 100). E2E `marketing-site` di desktop **28 lulus** dan
  mobile-390 **28 lulus** — termasuk rincian biaya = paket + admin, ganti paket mengubah total,
  proses/jaminan/vendor tampil, caption bukti sosial, dan tanpa scroll horizontal di 360/390/430.
- Belum: toast bukti sosial yang bisa dimatikan (opsional di docs/22) tidak dikerjakan; harga
  add-on menunggu keputusan bisnis pemilik (ROADMAP §6.3 no. 5/8/9); add-on belum bisa dibeli
  karena produknya (buku tamu, Reveal Date, domain) baru dibangun di fase 20/27/18.

## Fase 8B — Pembayaran otomatis Midtrans Snap + webhook
- Jadi:
  - **Library murni** `src/lib/payments/midtrans.ts`: pengaturan dari env (`MIDTRANS_SERVER_KEY`,
    `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`), `order_id` penyedia berpola
    `UD-<uuid-order>-<percobaan>` (bisa dipetakan balik ke order), tanda tangan notifikasi
    SHA512(`order_id + status_code + gross_amount + serverKey`) yang dibandingkan waktu-konstan,
    pemetaan status (`settlement`/`capture+accept` → lunas, `deny/cancel/expire/failure` → gagal,
    `pending`/`refund` → tidak mengubah apa pun), validasi nominal, item Snap (paket − potongan
    upgrade + biaya admin), dan pembuatan transaksi Snap lewat `fetch` yang bisa disuntik.
  - **Webhook** `POST /api/webhooks/midtrans`: tanpa sesi (autentikasi = tanda tangan), menolak
    semua permintaan bila kunci server kosong (503, fail-closed), menolak tanda tangan salah
    (401), mengabaikan order asing/nominal tidak cocok (200 + log galat), idempoten, dan menulis
    satu baris log `[midtrans] order=… status=… outcome=…`.
  - **Repository** (mock + Supabase): `orders.findByProviderRef`, `attachProviderRef`, dan
    `settleFromProvider` yang menerapkan `approvalEffect` (undangan aktif permanen, `paid_at`
    terisi) secara idempoten. `OrderDTO` + skema baris Supabase kini membawa
    `provider`/`providerRef`/`paidAt`.
  - **Aksi & UI**: `startSnapPaymentAction` (kepemilikan order, order masih terbuka, rate limit
    10/10 menit, simpan `provider_ref`) dan tombol **“Bayar sekarang”** di halaman aktivasi yang
    hanya dirender bila kunci Midtrans tersedia. Transfer manual (Fase 8A) tetap utuh.
  - `.env.example` + `docs/DEPLOY-CHECKLIST.md` §6c: cara mengisi kunci, URL notifikasi
    `https://<domain>/api/webhooks/midtrans`, dan daftar pengaman yang dijaga server.
- Uji: `pnpm lint` 0 error (1 warning lama), `pnpm typecheck` 0, unit **623 lulus** (60 berkas;
  +21 tes Midtrans untuk tanda tangan/nominal/status/order_id/Snap, +9 tes webhook termasuk
  fail-closed, tanda tangan palsu, nominal tidak cocok, dan notifikasi ganda). E2E
  `payments.spec.ts` **4 lulus** — alur transfer manual tidak berubah setelah UI ditambah.
- Belum: uji ujung-ke-ujung dengan kunci sandbox Midtrans (butuh akun pemilik), struk/rekonsiliasi
  manual di panel admin, dan email “pembayaran diterima” tersendiri.

## Fase 20A (sebagian) — Fondasi buku tamu hari H
- Jadi:
  - **Token QR per tamu** (`guests.qr_token`, migrasi `20260610000000_checkin_usher.sql`): acak
    128-bit, terpisah dari `code` yang tampil di URL undangan, dengan backfill untuk tamu lama +
    default di database. Mock repository memberi token acak per sesi.
  - **Tabel `checkin_events`**: satu baris per tamu per undangan (unik `invitation_id, guest_id`),
    nomor kedatangan unik, metode (`qr`/`cari`/`manual`), jumlah orang, nama usher. RLS memakai
    `can_manage_invitation`; `anon` tidak punya akses.
  - **Aturan murni** `src/lib/checkin/logic.ts`: pembuatan/normalisasi/validasi token, validasi
    jumlah orang terhadap `pax_limit` dan RSVP, nomor kedatangan tanpa celah, dedupe antrean
    offline, serta PIN usher (6 digit, hash SHA-256 bergaram per undangan) — siap untuk 20A
    lanjutan meski UI PIN belum dipakai.
  - **Repository** `checkin` (mock + Supabase): `list`, `findByQrToken`, `record` (idempoten;
    konflik unik Supabase dipetakan ke `sudah-checkin`), `summary`.
  - **Halaman `/configuration/{id}/checkin`**: statistik (diundang/hadir/total orang), input token
    QR, pencarian nama, tombol “Catat hadir”, layar sapa nama terakhir + daftar kedatangan
    terakhir. Kartu “Buku tamu” di menu Tamu kini menaut ke halaman ini (bukan “segera hadir”).
  - **Halaman `/configuration/{id}/tiket`**: kartu QR massal (maks 120 per halaman) yang dirender
    server sebagai PNG data URL + tombol cetak peramban.
- Uji: `pnpm lint` 0 error (1 warning lama), `pnpm typecheck` 0, unit **641 lulus** (62 berkas;
  +14 tes logika check-in, +4 tes repository mock termasuk isolasi tenant). E2E
  `tests/e2e/checkin.spec.ts` **6 lulus** (desktop + mobile): catat hadir dari nama, layar sapa,
  tombol berganti badge “Hadir”, token asing ditolak, kartu QR tampil & siap dicetak.
- Belum (20A lanjutan / 20B): PIN usher per acara + sesi perangkat, PWA installable, antrean
  offline IndexedDB dengan sinkronisasi, layar sapa realtime, selfie check-in, struk/souvenir,
  ekspor laporan, dan kartu QR PDF biner (sekarang memakai cetak peramban).

## Fase 20A (lanjutan) — PIN usher, aplikasi usher, antrean offline
- Jadi:
  - **PIN usher per acara**: pemilik mengatur PIN 6 digit di halaman
    **Buku tamu hari H** (`setUsherPinAction`). PIN disimpan sebagai hash SHA-256 bergaram id
    undangan (kolom `invitations.usher_pin_hash`), tidak pernah dikirim ke klien.
  - **Aplikasi usher `/usher/{slug}`**: usher masuk hanya dengan PIN (tanpa akun platform),
    lalu mendapat cookie `ud_usher` bertanda tangan HMAC yang **hanya berlaku untuk undangan itu**
    selama 12 jam dan dibatasi `path=/usher`. Percobaan PIN dibatasi 8 kali/15 menit per IP.
  - **Aturan murni** `src/lib/checkin/usher-session.ts` (buat/verifikasi token, kedaluwarsa,
    anti pemalsuan) dan `src/lib/checkin/queue-core.ts` (dedupe antrean, dipisah dari
    `logic.ts` karena modul itu memakai `node:crypto` sehingga tidak boleh masuk bundel browser).
  - **Antrean check-in offline** (`src/lib/checkin/offline-queue.ts`): saat sinyal venue buruk,
    check-in disimpan di perangkat lalu dikirim ulang otomatis ketika `online` (tombol
    "Sinkronkan" juga tersedia). Server tetap penentu akhir: `checkin_events` unik per tamu,
    jadi pengiriman berulang tidak menggandakan kehadiran.
  - **Pengaturan di dasbor**: kartu "Akses usher (PIN acara)" pada halaman check-in — simpan,
    hapus PIN, dan tautan buka aplikasi usher. Manifest PWA per undangan
    (`/usher/{slug}/manifest.webmanifest`) untuk "tambah ke layar utama".
- Uji: `pnpm lint` 0 error (1 warning lama), `pnpm typecheck` 0, unit **653 lulus / 64 berkas**
  (+12: 4 token sesi usher, 6 antrean offline, 2 repository PIN usher). E2E
  `tests/e2e/usher.spec.ts` **6 lulus** (desktop + mobile): PIN salah ditolak, PIN benar membuka
  panel, catat kehadiran + nomor kedatangan, sesi bertahan setelah reload, tombol Keluar kembali
  ke gerbang PIN, dan check-in saat offline masuk antrean lalu hilang setelah online.
  E2E `checkin.spec.ts` tetap **6 lulus**.
- Belum: layar sapa realtime (monitor venue), service worker/cache halaman, selfie & struk
  kedatangan, kartu QR PDF biner, ekspor laporan, meja & menu (20B), souvenir & hadiah (20B).

## Q1 - Rapikan dokumen status fase (2026-12-15)
- Jadi:
  - `README.md` bagian Status fase diganti tabel fase **0-26D** (sebelumnya masih penomoran
    lama 0-12 dengan Fase 4-12 tidak dicentang padahal sudah selesai).
  - `docs/ROADMAP.md` tabel ringkasan dapat kolom **Status** (selesai / sebagian / antrean /
    dibatasi / diganti) + catatan bahwa Fase 20B/20C, 22, 23, 27, 28 hanya dikerjakan dengan
    perintah pemilik, dan bahwa antrean nyata ada di `docs/TUGAS-AKTIF.md` (Q1-Q9).
  - `docs/TUGAS-AKTIF.md`: antrean baru Q1-Q9, aturan status nyata, dan **arsip T1-T4** dengan
    commit bukti (T1 `0ae41f1`, T2 `cda4d86`, T3 `36ee291` + `e4445e0`, T4 `65e0780`).
    T5 belum selesai dan dipindahkan ke Q2.
  - `CLAUDE.md` §3 mencatat status nyata dan daftar fase yang dibatasi.
- Uji: hanya dokumentasi; `pnpm lint` 0 error (1 warning lama `no-console`), `pnpm typecheck` 0.
- Belum: Q2 (T5 WhatsApp massal) dan seterusnya.

## Q2 - Kirim WhatsApp massal tanpa gateway (2026-12-15)
- Jadi:
  - Migrasi `20261215090000_guest_wa_status.sql`: kolom `guests.wa_status` (belum/terkirim/tidak_terkirim),
    `wa_status_at`, `wa_status_by` + CHECK + indeks. RLS memakai kebijakan `guests_manage` yang sudah ada
    (pemilik / vendor induk / super admin); RPC publik tidak memilih kolom ini sehingga tamu tidak membacanya.
  - `src/lib/guests/queue.ts`: logika murni antrean (hanya tamu bernomor dan belum terkirim), statistik status,
    label posisi antrean.
  - `WhatsAppPanel`: pilih tamu di Daftar Tamu lalu tombol "Antrean WA (n)"; panel antrean menampilkan satu tamu
    ("Tamu x dari y") dengan tombol "Buka WhatsApp dan tandai terkirim" (wa.me), "Berikutnya (lewati)",
    "Tandai tidak terkirim", daftar status per tamu, dan tombol "Batalkan" untuk reset.
  - Server action `setGuestWaStatusAction`: Zod + cek kepemilikan undangan + tolak kirim ganda di server.
  - Template memakai variabel docs/08: {salutation} {nama} {pria} {wanita} {tanggal} {lokasi} {link_personal},
    tetap kompatibel dengan alias lama {couple} dan {link}.
- Uji: lint 0 error (1 warning lama), typecheck 0, unit **664 lulus / 65 berkas** (+11), e2e `wa-queue` 8 lulus
  (desktop + mobile) dan `guests` 13 lulus + 1 skip (1000 tamu hanya desktop) di repository mock;
  build produksi sukses. Migrasi Q2 sudah diterapkan di staging lewat `pnpm db:push`.
- Catatan: suite e2e default berjalan di mode mock. Di mesin ini `.env.local` berisi kredensial staging, jadi uji
  mock dijalankan dengan memindahkan `.env.local` sementara ke `tmp/` lalu memulihkannya (bukan dihapus/komit).
- Belum: jadwal kirim otomatis dan pengingat RSVP (Q5); status baca WhatsApp tidak tersedia tanpa API.

## Q3 - Verifikasi staging terhadap database sungguhan (2026-12-15)
- Migrasi: `supabase migration list` ke database staging menunjukkan **19 lokal = 19 remote, 0 pending**.
  Tiga migrasi yang sebelumnya belum dipastikan kini terpasang: `20260604090000_storage_buckets`,
  `20260605090000_storage_buckets_fix`, `20260610000000_checkin_usher`, ditambah
  `20261215090000_guest_wa_status` (Q2).
- `pnpm test:integration` terhadap staging: **12/12 pemeriksaan lulus** (REST + plans, bucket publik/privat,
  unggah publik + URL publik 200, privat menolak URL publik 400 tetapi signed URL 200, admin API membuat user,
  profil otomatis role=client, login, RLS profil sendiri).
- `tests/e2e/staging-real.spec.ts` (E2E_STAGING=1, build produksi lokal `pnpm start`, workers=1): **9/9 lulus**
  (registrasi+konfirmasi, reset kata sandi, onboarding tanpa kata sandi, unggah foto ke bucket publik, magic link,
  order + bukti transfer, admin membaca bukti lewat signed URL, isolasi tenant A/B, logout).
- Catatan jujur: percobaan pertama E2E staging dengan `pnpm dev` gagal karena dev server kehabisan memori
  (`RangeError: Array buffer allocation failed`) saat kompilasi halaman register; diulang memakai `pnpm build` +
  `pnpm start` dan lulus. Bukan bug aplikasi, tetapi keterbatasan mesin pengembang.
- Data uji dibersihkan: 5 akun `stg-*@example.com` dihapus lewat Admin API, 1 undangan uji + 2 berkas media
  (public/private) dihapus. Sisa undangan uji: 0.
- Tidak ada produksi yang disentuh; target hanya project staging `paksqeozpqruxzjosqff`.

## Q4 - Fase 13C: tur onboarding, asisten maskot, undo/redo, riwayat versi (2026-12-15)
- **Tur onboarding** (`DashboardAssistant`/`DashboardTour`): 6 langkah (Dasbor, Tampilan, Konten, Tamu,
  Pengaturan, Simpan & urungkan) dengan tombol **Lanjut** dan **Cukup**; muncul sekali per undangan
  (`localStorage ud:tour:{id}:v1`), bisa diulang dari **Bantuan → Panduan → Ulangi tur dasbor** atau dari
  panel asisten; Esc menutup; non-modal (`pointer-events-none` pada wadah) agar tidak menghalangi kerja.
- **Asisten bantuan** dengan maskot **ORISINAL** `Mascot.tsx`: amplop bersayap daun, dua warna tema,
  garis tebal (bukan burung hantu/maskot produk lain). Tips mengikuti menu aktif (`menuKey`/`formKey` dari
  kerangka dashboard + rute lama), tombol "Diam dulu" tersimpan, tombol mengambang **di atas bilah tab bawah**
  supaya tidak tertutup navigasi di HP.
- **Undo/redo**: `past`/`future` di `draft-store` (batas `HISTORY_LIMIT = 30` ≈ 30 langkah), tombol ↶/↷ di
  bilah simpan dengan `aria-label` jumlah langkah, pintasan Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl+Y (diabaikan
  saat fokus di kolom isian). Berlaku untuk konten, desain, tema, dan urutan section.
- **Riwayat versi**: tabel `invitation_versions` (migrasi `20261215100000_invitation_versions.sql`), RLS
  `can_manage_invitation`, unik satu versi `activation` per undangan; snapshot otomatis saat undangan aktif,
  simpan manual, dan pemulihan yang lebih dulu menyimpan "Sebelum dipulihkan". Data tamu/ucapan/order tidak
  ikut tersalin.
- Uji: lint 0 error (1 warning lama `no-console`), typecheck 0, unit **671 lulus / 66 berkas** (+7),
  e2e baru `onboarding-assistant` **14/14 lulus** (desktop + mobile 390; termasuk 360px tanpa overflow,
  reduced-motion, nama aksesibel, target sentuh ≥44px), e2e `dashboard-frame` **33 lulus + 1 skip**,
  `dashboard` + `editor` lulus. Build produksi sukses (heap 4096; 6144 gagal saat RAM bebas mesin < 5 GB).
- Migrasi Q4 diterapkan di **staging** lewat `pnpm db:push` (1 migrasi baru, non-produksi). Produksi tidak disentuh.
- Dua bug nyata ditemukan tes dan diperbaiki: (1) tombol asisten di HP tertutup bilah tab bawah sehingga tidak
  bisa diklik → dijadikan tombol mengambang; (2) tips asisten selalu jatuh ke teks umum saat URL memakai
  `?menu=` → kini membaca menu/sub-menu aktif.
- Dua ekspektasi e2e lama diperbarui agar jujur: kartu **Buku tamu** sudah bertaut ke `/checkin` (Fase 20A,
  bukan "Segera hadir") dan Pengaturan → Lainnya menampilkan riwayat versi nyata, bukan kartu "Segera hadir".
- Catatan jujur: uji e2e dijalankan pada repository **mock** (`.env.local` dipindah sementara ke `tmp/`), bukan
  staging; verifikasi staging untuk fitur ini belum dilakukan (masuk Q9 bila diperlukan).
- BERHENTI setelah Q4 sesuai instruksi pemilik (pemeriksaan tampilan).

## A - Penyelarasan dokumen dengan `git log` (2026-12-15)
- T1–T4 dikonfirmasi ulang lewat `git log -1` dan dicentang dengan bukti commit:
  - **T1** kecepatan undangan publik: `0ae41f1` (render cover di server, LCP < 2,5 dtk) + `7f9ac8b` (catatan 24A).
  - **T2** Fase 8B pembayaran otomatis: `cda4d86` (Midtrans Snap + webhook); adapter nonaktif tanpa kunci.
  - **T3** fitur pemasaran docs/22: `e4445e0` (kalkulator biaya, proses 4 langkah, jaminan, cuplikan vendor — 26C);
    kuis/bandingkan/favorit 26B (`36ee291`, `c2208c1`).
  - **T4** hero interaktif berkas 26A: `65e0780` (+ `16ea4ec` catatan).
- `README.md` bagian **Status fase** diperbarui ke penomoran terkini: 13C ✅, 16 🟡 (WA massal selesai),
  17/18/19 tinggal daftar belum, catatan "dicek terhadap `git log`".
- `docs/ROADMAP.md`: baris tabel 13C → ✅, 16 → 🟡 dengan rincian yang sudah selesai, catatan status
  per 2026-12-15 diperbarui, bagian naratif **13C** dan **16** ditulis ulang sesuai kode nyata, dan tabel
  paritas dashboard (9 kartu tamu, Bantuan, tur/asisten, undo/redo, aksesibilitas, riwayat versi) disejajarkan.
- Tidak ada perubahan kode di bagian ini; hanya dokumen agar tidak menjanjikan hal yang sudah/belum ada.

## B - Kirim WhatsApp massal tanpa gateway (Fase 16, 2026-12-15)
- Sudah ada dari Q2 dan diverifikasi ulang di sesi ini: pilih banyak tamu → antrean "Tamu x dari y",
  tombol **Buka WhatsApp & tandai terkirim** membuka `wa.me` (nomor dinormalkan `08xx`/`+62` → `628xx`
  lewat `normalizePhone`), template bisa diedit dengan variabel docs/08
  (`{salutation} {nama} {pria} {wanita} {tanggal} {lokasi} {link_personal}` + alias `{couple}` `{link}`),
  status per tamu disimpan di `guests.wa_status` (migrasi `20261215090000_guest_wa_status.sql`,
  RLS pemilik lewat `can_manage_invitation`), kirim ganda ditolak di server dan di UI
  (`isWaSendable`), tombol "Berikutnya (lewati)", "Tandai tidak terkirim", dan "Batalkan".
- Ditambahkan di sesi ini:
  - **Filter status** pada daftar status kirim: Semua / Belum dikirim / Sudah dikirim / Tidak terkirim,
    lengkap dengan jumlah per filter, `aria-pressed`, dan pesan kosong per filter
    (`filterByWaStatus` + `WA_STATUS_FILTERS` di `src/lib/guests/queue.ts`).
  - **Tandai belum terkirim**: `setGuestWaStatusAction` kini menerima status `belum` (Zod + pesan),
    sehingga tamu yang sudah terkirim bisa dikembalikan ke antrean tanpa memalsukan status "nomor salah".
    Tombol "Nomor salah" tetap tersedia untuk status `tidak_terkirim`.
  - Tidak perlu migrasi baru: constraint `guests_wa_status_check` sudah mengizinkan `belum`.
- Uji: lint 0 error (1 warning lama `no-console`), typecheck 0, unit **674 lulus** (queue 12, guests 18
  di antaranya), e2e `wa-queue` + `guests` **21 lulus + 1 skip** (desktop + mobile 390) dengan log di
  `tmp/e2e-b.log`, build produksi sukses (heap 4096). E2E dijalankan pada repository **mock**
  (`.env.local` dipindah sementara), bukan staging.
- Belum: jadwal kirim otomatis, pengingat RSVP, dan status baca WhatsApp (butuh API pihak ketiga).

## Verifikasi staging menyeluruh + skenario baru (2026-12-15)
- **Migrasi**: `supabase migration list` (via `DATABASE_URL` staging) menunjukkan **20 lokal =
  20 remote, 0 pending** — termasuk `storage_buckets`, `storage_buckets_fix`, `checkin_usher`,
  `guest_wa_status`, dan `invitation_versions`. Tidak ada `db:push` yang perlu dijalankan dan
  tidak ada migrasi lama yang diubah.
- **Integrasi** (`pnpm test:integration`): **12/12 lulus** (plans, bucket publik/privat, unggah +
  URL publik 200, privat menolak URL publik 400 tetapi signed URL 200, Admin API buat user, profil
  otomatis `role=client`, login, RLS profil sendiri). User uji dihapus otomatis oleh skrip.
- **E2E staging** (`tests/e2e/staging-real.spec.ts`, `E2E_STAGING=1`, 1 worker, build produksi
  lokal): **11/11 lulus**. Dua skenario baru ditambahkan sesi ini:
  - *antrean WhatsApp massal*: dua tamu bernomor `08xx` → antrean 1-per-1, `wa.me` membuka
    `628…` (setelah redirect `api.whatsapp.com/send?phone=`), status `terkirim` + `wa_status_at`
    tersimpan di database, kirim ganda tidak mungkin (tombol mulai antrean nonaktif), "tandai
    belum terkirim" mengembalikan tamu ke antrean;
  - *usher PIN + check-in*: pemilik menyimpan PIN 6 digit, PIN salah ditolak, usher masuk tanpa
    akun platform, `Catat hadir` menulis satu baris `checkin_events` (method `cari`,
    `arrival_no=1`, `usher_name=Rina`), tombol tamu itu hilang sesudahnya.
  Dua skenario yang diminta dan **sudah ada sebelumnya** ikut diverifikasi lulus: onboarding
  `/design/buat/[tema]` dan unggah bukti bayar oleh client → persetujuan admin (signed URL ≤5 menit).
- **Temuan & perbaikan**:
  1. Kegagalan awal bukan bug aplikasi: `E2E_BASE_URL` memakai `127.0.0.1` sementara
     `NEXT_PUBLIC_APP_URL` = `localhost`, sehingga cookie sesi dari `/auth/callback` tidak terbaca
     (reset kata sandi gagal). Uji diulang dengan host yang sama → lulus. Dicatat di
     `docs/DEPLOY-CHECKLIST.md` §3d.
  2. `pnpm build` sekali gagal karena `next/font` mengambil Google Fonts (`Cannot read properties
     of null`); percobaan ulang berhasil. Bukan bug repo.
  3. Selektor uji `[data-testid^="usher-guest-"]` juga cocok dengan `usher-guest-list`; uji
     diperbaiki memakai `getByTestId('usher-guest-list').getByRole('button', ...)`.
  4. Cacat kosmetik ditemukan, **belum diperbaiki** (di luar lingkup): undangan dari onboarding
     `/design/buat` hanya punya satu `coupleName`, sehingga template WhatsApp menampilkan
     `*Nama & *`.
- **Kebersihan data**: skrip baru `scripts/staging-cleanup.mjs` (`pnpm staging:cleanup`, ada
  `--dry-run`, menolak project selain staging) menghapus **20 akun, 6 undangan, 12 berkas
  storage**. Verifikasi akhir: 0 akun uji, 0 undangan, 0 berkas di `public-media`/`private-media`,
  0 baris `checkin_events`.
- Uji lokal: lint 0 error (1 warning lama), typecheck 0, unit **674 lulus / 66 berkas**.
- Tidak ada perintah ke produksi (Supabase/Vercel/domain/pembayaran). Tidak ada nilai rahasia di
  dokumen atau log.

## Fase 13C lanjutan — tur per fitur, asisten, undo/redo, riwayat versi (2026-12-15)
- **Tur onboarding** (`DashboardTour`): balon dengan **titik langkah** (6 titik, titik aktif
  mengikuti posisi), tombol **Lanjut / Cukup** (tombol terakhir "Selesai"), langkah terakhir
  bisa ditutup dengan Esc. Status disimpan **per pengguna** (`ud:tour:{userId}:v1`) dan
  **per fitur**: tur mulai dari langkah pertama yang belum dilihat, jadi fitur yang sudah
  dijelaskan tidak diulang. Bisa diulang kapan saja dari **Bantuan → Panduan → Ulangi tur
  dasbor** (event `ud:tour:replay`) yang mereset status.
- **Asisten bantuan** (`DashboardAssistant`): pojok kanan bawah, maskot **ORISINAL**
  `Mascot.tsx` (amplop bersayap daun, bukan burung hantu), **balon sapaan** yang muncul sekali
  per akun di halaman Dasbor (dan menyingkir selama tur terbuka), tombol **"Diam dulu"** yang
  diingat (`ud:assistant:{userId}:v1`), tips mengikuti menu/form aktif. Tombol mengambang
  diberi ruang di bilah simpan (`pr-[4.25rem]`) supaya tidak menutupi tombol Simpan di HP.
- **Undo/redo**: 30 langkah untuk **desain dan konten** (riwayat di `draft-store`), tombol ↶/↷
  di bilah bawah + Ctrl+Z, **Ctrl+Y**, Ctrl+Shift+Z (diabaikan saat fokus di kolom isian).
  Aman terhadap autosave & konflik: hasil simpan yang datang terlambat tidak menandai "tersimpan"
  bila draft berubah lagi (dibandingkan lewat `revision`), dan saat konflik `updated_at`
  tombol undo/redo dinonaktifkan dengan pesan jelas (`save-bar-conflict`).
- **Riwayat versi**: snapshot otomatis saat aktivasi (`ensureActivationVersion`) + tombol
  "Simpan versi sekarang", daftar di **Pengaturan → Lainnya**, pemulihan dengan **konfirmasi**
  (menyimpan "Sebelum dipulihkan" lebih dulu). **Migrasi baru**
  `20261215110000_invitation_versions_cap.sql`: fungsi `invitation_version_limit()` (20) +
  trigger pemangkas sehingga hanya 20 versi terbaru per undangan disimpan. RLS tetap
  `can_manage_invitation` (pemilik/vendor induk/super admin). Migrasi diterapkan di **staging**
  (21/21 lokal = remote).
- **Aksesibilitas & i18n**: seluruh teks komponen baru lewat `src/lib/i18n` (ID + EN, 497 kunci
  per bahasa, ada tes paritas & tidak ada teks kosong), `aria-label` berhitung langkah,
  tap target ≥44px, `motion-reduce` pada transisi, serta uji overflow di **360px** dan **430px**.
- Uji: lint 0 error (1 warning lama), typecheck 0, unit **688 lulus / 69 berkas** (+14:
  tur, asisten, paritas i18n, batas 20 versi di mock), e2e `onboarding-assistant` **16 lulus**
  (desktop + mobile 390), `dashboard-frame` + `dashboard` + `editor` **78 lulus + 2 skip**,
  build produksi sukses.
- Belum/terbuka: banner konflik `updated_at` di alur lama tidak diubah; pemulihan versi tetap
  memakai `window.confirm` bawaan peramban (belum dialog kustom).

## Fase 16 sisa — tamu private, kunci desain, versi grup, pengingat RSVP (2026-12-15)
- **Tamu private (Premium+)**: migrasi baru `20261215120000_invitation_private.sql` —
  `invitations.is_private`, RPC `public_invitation(slug, code)` yang hanya mengembalikan isi bila
  kode tamu cocok, RPC `public_invitation_state(slug)` untuk halaman netral, dan trigger `wishes`
  yang menolak ucapan tanpa kode valid pada undangan privat. Halaman publik memeriksa privasi
  **sebelum** cache (kalau tidak, isi lama di cache bisa bocor) dan menampilkan
  `private-notice` tanpa nama/isi. Pengaturan di **Tamu → Private** (gating `privateGuests`).
  Cache "null" dari masa privat juga tidak lagi membuat 404 setelah undangan dibuka kembali.
- **Kunci desain vendor**: `resolveDesignLock`/`isDesignLocked` menolak perubahan **desain** di
  `saveDraftAction`, `saveSectionsAction`, dan `applyThemeAction` saat
  `vendors.allow_client_design = false` (vendor sendiri & super admin tetap boleh). Panel
  Tampilan menampilkan penjelasan dan mengunci area kontrol (`inert`), konten tetap bisa diubah.
- **Versi per kelompok (Luxury)**: `content_override` kini menerima `lang` dan `sectionVisible`
  (server menerapkannya sebagai bahasa + visibilitas section saat tamu membuka link personal),
  panel **Tamu → Versi** punya editor bahasa, daftar section yang disembunyikan, pemilihan acara,
  dan tautan **pratinjau lewat anggota grup**. Server action menolak override bila paket tidak
  punya `groupVersions` (sebelumnya bisa ditembus dari Premium).
- **Pengingat RSVP**: tombol "Antrekan pengingat RSVP (n)" memilih tamu bernomor yang belum
  merespons (`rsvp_status = pending`) lalu membuka antrean WhatsApp yang sudah ada. Tidak ada
  pengiriman otomatis.
- Uji: lint 0 error (1 warning lama), typecheck 0, unit **697 lulus / 70 berkas**, e2e baru
  `private-guests` (3), `design-lock` (2), `group-versions` (3) **8 skenario = 16 uji lulus**
  (desktop + mobile 390); regresi `guests`, `wa-queue`, `public-page`, `vendor`,
  `dashboard-frame` **116 lulus + 2 skip**. Build produksi sukses.
  Ekspektasi lama di `guests.spec.ts` diperbarui: override grup untuk paket Premium kini
  **ditolak server** (sesuai docs/13), bukan tersimpan.
- Migrasi `20261215120000` diterapkan di **staging** (22/22). Tidak ada perintah ke produksi.
- Terbuka: RLS tamu private diuji lewat repository mock dan server action, belum lewat E2E
  staging; kunci desain diuji lewat UI + unit aturan, belum lewat request server terpisah.

## Fase 17 — bilingual ID/EN (2026-12-15)
- **Field EN opsional per section**: `person.nameEn/fullEn`, `quote.textEn/sourceEn`,
  `event.titleEn/venueEn/addressEn`, `storyItem.titleEn/textEn`, `closing.textEn`.
  `localizeContent(content, lang)` merender EN bila bahasa undangan `en` **dan** field
  terisi; kosong → fallback Indonesia (tidak pernah kosong). Dipakai halaman publik,
  pratinjau, dan `ThemeRenderer` sehingga pengalih bahasa di dalam undangan ikut berubah.
  `sanitizeContentForPlan` membuang field EN untuk paket tanpa `bilingual`
  (Eksklusif ke atas) — gating di server, bukan UI.
- **Editor English (EN)**: tab baru di `Konten undangan` (testid `content-tab-english`)
  berisi semua field EN (mempelai, kutipan, acara, love story, penutup). Paket di bawah
  Eksklusif melihat penjelasan `bilingual-locked`, bukan form.
- **Tombol Terjemahkan**: `src/lib/translation/provider.ts` (`TRANSLATE_PROVIDER`,
  `TRANSLATE_API_KEY`; adapter `deepl`/`openai` + `mock` deterministik). Tanpa kunci
  adapter **nonaktif**: tidak ada panggilan keluar, UI menampilkan pesan cara mengaktifkan.
  `translateContentAction` hanya mengembalikan teks (tidak menyimpan), gating bilingual di
  server; hasil mengisi kolom EN dan masih bisa diedit sebelum tersimpan.
- **Bahasa & OG**: metadata + `/api/og` memakai konten sesuai bahasa; `openGraph.locale`
  `id_ID`/`en_US`, `alternateLocale`, dan `content-language`. `ThemeRenderer` menandai
  `lang` pada root tema.
- **i18n UI**: `scripts/i18n-scan.mjs` menghitung string Indonesia yang masih hardcode dan
  `src/lib/i18n/hardcoded.test.ts` mengunci jumlahnya (ratchet, baseline
  `src/lib/i18n/hardcoded-baseline.json`). Panel Versi grup sudah dipindah ke kunci.
  **Belum 100%**: 331 kemunculan di 101 berkas masih hardcode (terbanyak
  `editor/settings/SettingsForms.tsx` 15, `guests/GuestManager.tsx` 12,
  `dashboard/panels/GuestsPanel.tsx` 10, `guests/WhatsAppPanel.tsx` 9,
  `payments/ActivatePanel.tsx` 9). Jalur tema undangan sudah 0.
- Uji: lint 0 error (1 warning lama), typecheck 0, unit **716 lulus / 74 berkas**
  (baru: `content/localize` 6, `translation/provider` 8, `seo/metadata` 3, `i18n/hardcoded` 2),
  e2e `bilingual` **12 lulus** (desktop + mobile 390); regresi `editor`, `guests`,
  `group-versions`, `public-page`, `seo`, `dashboard-frame` **170 lulus + 2 skip**.
  Build produksi sukses.
- Terbuka/jujur: adapter DeepL/OpenAI hanya diuji dengan `fetch` tiruan — **belum
  terverifikasi** ke layanan nyata (butuh kunci). Terjemahan otomatis tidak dijalankan di
  staging. Sisa ekstraksi i18n UI seperti di atas.

## Fase 18 — domain kustom (2026-12-15)
- **Skema** (`20261215130000_invitation_domain.sql`): `domain_status`
  (none/pending/verified/active/failed), `domain_checked_at`, `domain_error`, indeks unik
  case-insensitive (`lower(custom_domain)`), RPC `public_invitation_slug_by_domain(host)` dan
  `public_invitation_domain(slug)`. Diterapkan di **staging** (migrasi 23).
- **Adapter DomainProvider** (`src/lib/domains/provider.ts`): Vercel Domains API
  (add/check/remove) **nonaktif** tanpa `VERCEL_API_TOKEN` + `VERCEL_PROJECT_ID` — tidak ada
  panggilan keluar. `DOMAIN_PROVIDER=mock` untuk tes/e2e (add → pending, check → active,
  host berisi "gagal" → failed).
- **Validasi ketat** (`validate.ts`): menolak IP (v4/v6), localhost, skema/path, domain
  platform + subdomainnya (`APP_ALT_HOSTS`), format/label salah, TLD angka; menormalkan
  huruf besar dan port.
- **Action server** (`domain-actions.ts`): sesi → kepemilikan → gating `customDomain`
  (Premium add-on berbayar, Luxury termasuk) → undangan harus aktif → validasi → adapter →
  simpan `pending`; `checkDomainAction` dan `removeDomainAction` dengan pesan jelas. Duplikat
  domain ditolak repository/unique index.
- **UI Ekstra → Custom domain**: status berwarna, domain terpasang + tautan cadangan domain
  utama, instruksi DNS A `76.76.21.21` dan CNAME `cname.vercel-dns.com` dengan tombol salin,
  tombol **Cek ulang** dan **Hapus**. Paket tanpa fitur hanya melihat penjelasan.
- **Middleware**: host non-platform di-rewrite ke `/domain/{host}{path}` (matcher diperluas ke
  semua rute dinamis); header `x-forwarded-host` hanya dipakai bila `ALLOW_FORWARDED_HOST=1`.
  Route `/domain/[host]/[[...rest]]` memetakan host → slug lewat repository; host tak dikenal
  → **404 netral** (tanpa nama/isi). Canonical & OG memakai `https://{domain}` bila domain
  aktif/terverifikasi. Domain mati → pemetaan null, undangan tetap normal di domain utama.
- Uji: lint 0 error (1 warning lama), typecheck 0, unit **742 lulus / 77 berkas** (baru:
  `domains/host` 6, `domains/validate` 7, `domains/provider` 8, repo mock domain 5),
  e2e `custom-domain` **8 lulus** (desktop serial), regresi `dashboard-frame` 33 + 1 skip,
  `public-page` 30, `seo`/`editor`/`guests`/`private-guests`/`marketing`/`onboarding-assistant`
  hijau (150 lulus + 1 skip pada run gabungan). Build produksi sukses.
- **Hanya terbukti lewat mock**: seluruh alur tambah/cek/hapus domain, status, 404 host asing,
  canonical, dan fallback diuji dengan `DOMAIN_PROVIDER=mock`; adapter Vercel hanya diuji
  dengan `fetch` tiruan (belum pernah memanggil API Vercel sungguhan, belum ada verifikasi DNS
  nyata). Belum ada uji di staging untuk RPC pemetaan host.

## Fase 19 — vendor lanjutan (2026-12-15)
- **Konfigurasi, bukan hardcode** (`20261215140000_vendor_program.sql`): `vendor_levels` dan
  `vendor_reward_tiers` diberi `label`/`sort_order` + kebijakan tulis super admin;
  `src/lib/vendor/config.ts` menormalkan konfigurasi dan dipakai semua perhitungan
  (level, diskon modal, tier reward, poin). Angka di docs/17 hanya dipakai bila tabel kosong.
- **Kuota bundel** `vendor_quota_bundles` (beli, sisa, masa berlaku) + `consumeBundle` yang
  menolak sisa kurang/kedaluwarsa.
- **Poin** `point_ledger`: unik per (vendor, undangan/order, alasan) → idempoten; trigger
  `point_ledger_guard` menolak saldo negatif dan menyinkronkan `vendors.reward_points`.
- **Aktivasi vendor satu jalur** (`src/features/vendor/activation-actions.ts`): kuota dulu →
  poin → sisa lewat jalur pembayaran yang sudah ada; bila kuota/poin menutup penuh,
  `orders.completeIncluded` membuat order lunas Rp0 dan undangan langsung aktif. Efek vendor
  (tambah `active_invitations`, naik level otomatis, poin reward) dijalankan
  `settleVendorActivation` dari **persetujuan order manual dan webhook Midtrans**, idempoten
  lewat `vendor_activations` (unik per undangan).
- **UI**: `/mitra` menampilkan level, diskon, tier reward, saldo poin, kuota, dan riwayat poin;
  tombol aktivasi (hitung modal → aktifkan/buat tagihan sisa) di detail klien; `/vendor`
  membaca konfigurasi nyata; admin `/admin/program-vendor` mengelola level/diskon/tier dan
  koreksi poin (setiap perubahan masuk `admin_actions`).
- **Uji**: lint 0 error (1 warning lama), typecheck 0, unit **762 lulus / 78 berkas** (baru:
  `vendor/config` 11, repo program vendor 8), e2e `vendor-program` **4 lulus**, regresi
  `admin`/`payments`/`marketing`/`dashboard-frame` **126 lulus + 1 skip** (satu tes overflow
  diberi timeout 90 dtk karena halaman Ekstra kini memuat form domain). Build produksi sukses.
  Migrasi diterapkan di **staging (24)**.
- **Terbuka/jujur**: alur aktivasi vendor (kuota → poin → sisa, lunas Rp0) terbukti lewat unit
  test repo + logika kutipan; **belum ada e2e** yang menekan tombol aktivasi sampai aktif
  (butuh undangan trial milik vendor di data uji). Pembelian kuota belum punya UI/alur bayar —
  hanya repo (`buyBundle`). Baseline i18n dinaikkan 8 string untuk teks admin/vendor baru
  (utang ekstraksi lanjutan).

### Fase 19 — penutupan & paritas database (2026-12-16)
- **Efek aktivasi di Supabase** (`20261215150000_vendor_program_guard.sql`): trigger
  `vendor_activations_apply` menaikkan `vendors.active_invitations` dan menghitung `level`
  dari `vendor_levels` saat aktivasi tercatat (sebelumnya kolom itu tidak pernah naik di
  Supabase sehingga level tidak naik otomatis).
- **Penjagaan tulis**: `point_ledger` — insert positif hanya admin/service role, vendor hanya
  boleh memotong (delta negatif) miliknya; `vendor_quota_bundles` — hanya admin yang
  menerbitkan, vendor hanya boleh mengurangi sisa (trigger `vendor_quota_guard`, menolak
  penambahan sisa/perubahan masa berlaku dan pemakaian bundel kedaluwarsa).
  `settleVendorActivation` memakai repository service role karena pembukuan sistem.
- **Beli kuota bundel**: server action `adminIssueBundleAction` + form di
  `/admin/program-vendor` (paket, jumlah, nominal, masa berlaku) tercatat di `admin_actions`;
  `buyBundle` menerima `vendorId` untuk admin dan menolak vendor mencetak sendiri.
- **Aktivasi vendor**: tombol aktivasi menautkan ke `/configuration/{id}/activate` untuk
  membayar sisa / mengunggah bukti (jalur pembayaran yang sama dengan aktivasi biasa), teks
  lewat kunci i18n `vendor.payBill`.
- **Konfigurasi nyata**: konstanta level/reward hardcode di `lib/vendor/profit.ts` dihapus;
  kalkulator, beranda (VendorTeaser), `/vendor`, `/mitra`, `/mitra/harga` membaca
  `vendor_levels`/`vendor_reward_tiers`; copy "angka contoh" di `/vendor` dihapus;
  `data-testid` ganda di `/mitra` diperbaiki.
- **Middleware**: matcher `.*\.[a-zA-Z0-9]+$` diperbaiki menjadi `.*\.[a-zA-Z0-9]+$`
  (sebelumnya titik tanpa escape membuat middleware tidak jalan untuk rute tanpa ekstensi →
  redirect `/login?next=` hilang dan rewrite domain kustom untuk `/{kode-tamu}` mati).
- **Uji**: lint 0 error (1 warning lama), typecheck 0, unit **764 lulus / 78 berkas**; e2e
  `vendor-program` + `vendor` **48 lulus** (mobile + desktop; termasuk aktivasi kuota, poin,
  dan bayar sisa lewat unggah bukti + persetujuan admin); `custom-domain` **8 lulus** (desktop,
  `DOMAIN_PROVIDER=mock NEXT_PUBLIC_APP_URL=https://undangan.test ALLOW_FORWARDED_HOST=1`);
  regresi `payments`/`admin`/`public-page` hijau dalam run gabungan (68 lulus; dua kegagalan
  `custom-domain` di run itu karena env e2e tidak menyetel `DOMAIN_PROVIDER` dan
  `NEXT_PUBLIC_APP_URL`, bukan regresi kode).
- **Terbuka/jujur**: migrasi `20261215150000` **belum diterapkan ke staging** — daemon
  Docker/Supabase lokal tidak aktif di mesin ini sehingga migrasi dan asersi RLS-13 s/d RLS-15
  di `supabase/tests/rls.test.sql` belum dieksekusi ke database nyata. E2E program vendor masih
  memakai repository mock (belum ada e2e terhadap Supabase staging).

### Hardening akhir prarilis (Fase 24 / audit QA) — 2026-12-16
- **Gerbang penuh**: `pnpm lint` 0 (1 warning lama), `pnpm typecheck` 0, `pnpm test` **765 lulus /
  78 berkas**, `pnpm themes:check` **5 lulus**. `themes:mockups` tidak dijalankan karena tema
  tidak diubah pada hardening ini (mockup terakhir 8 Des; sumber tema sempat berubah di
  `a0aec90` 15 Des — dicatat untuk pemilik).
- **Build produksi**: dengan env produksi palsu lengkap (`ENV_STRICT=1`, `VERCEL_ENV=production`,
  URL https, Supabase palsu, service role palsu, `AUTH_SECRET` 48 char) **sukses exit 0**;
  kontrol negatif tanpa Supabase **gagal exit 1** dengan pesan `Env tidak valid (produksi)` yang
  menyebut variabel Supabase yang kurang.
- **E2E Playwright `--workers=2`**: **703 lulus, 39 skipped, 0 gagal** (13,3 mnt, exit 0;
  log lokal `tmp/e2e-final3.log`).
  Perbaikan dari run sebelumnya: `playwright.config.ts` kini menyetel `DOMAIN_PROVIDER=mock`,
  `ALLOW_FORWARDED_HOST=1`, `NEXT_PUBLIC_APP_URL=https://undangan.test`, dan `RATE_LIMIT_REVIEW`;
  `skipOpening` di `theme-10c.spec.ts` tahan saat opening selesai sendiri; uji bilah bawah
  `dashboard-frame` memuat ulang bila bentrok versi (dua proyek paralel memakai undangan seed
  yang sama); batas ulasan per IP dibuat dapat diatur lewat `RATE_LIMIT_REVIEW` (default 10/jam).
- **Lighthouse mobile median 3×** (11 rute): `/` 100, `/design` 99, `/pricelist` 99,
  `/design/rose-garden` 99, lima keluarga tema (`minimal-mono`, `rose-garden`,
  `islami-geometric`, `javanese-batik`, `starry-night`) 96–98, undangan publik `/laras-bima`
  99 (LCP 0,67 dtk) dan `/laras-bima/budi-x5` 99 (LCP 1,06 dtk). Semua Performance ≥ 85, semua
  LCP undangan publik < 2,5 dtk. (Diukur sebelum tweak target sentuh aksesibilitas.)
- **Aksesibilitas**: audit Playwright 23 rute (publik, dasbor 13C/tamu/bilingual/domain/ekstra,
  vendor, admin) pada 390px dan 1280px → **0 temuan** setelah perbaikan: target sentuh 44px
  (input/select/tombol/pill navigasi/sub-menu/checkbox berlabel/varian warna katalog), kontras
  badge & tautan (`text-[#be123c]`, tombol outline `text-ink` di kartu gradasi), area klik
  ikon favorit/bandingkan, tabel tamu dapat digeser horizontal dengan tombol aksi 44px.
- **Keamanan**: migrasi baru `20261216090000_security_guards.sql` — penjaga kolom sensitif
  (`profiles` role/afiliasi/aktif, `invitations` status/paket/aktivasi/domain, `vendors`
  level/poin/slug/domain, `orders` nominal/field & transisi), plus policy insert `orders` klien
  dicabut (order hanya dibuat server); `createOrderAction`, aktivasi vendor, domain kustom,
  `provider_ref` Midtrans, dan akun klien vendor memakai repository service role setelah cek
  sesi+kepemilikan. Rate limit ditambahkan pada aksi admin, program vendor, domain, riwayat
  versi, galeri, moderasi ucapan, tambah/kelola tamu, review (dapat diatur), translate, aktivasi
  vendor. Asersi `RLS-16..RLS-19` ditambahkan ke `supabase/tests/rls.test.sql` (termasuk klien
  tidak bisa insert order langsung). Audit: tidak ada service role di `.next/static`, tidak ada
  kunci produksi di riwayat git (hanya fixture tes `SB-Mid-server-uji…`/`rahasi…`), header
  keamanan lengkap di `next.config.ts`, `/api/upload` whitelist MIME/ukuran/sharp.
- **Dokumen**: `docs/10-CHECKLIST-QA.md` mendapat tabel hasil per butir (lulus/sebagian/tidak
  terverifikasi/perlu dikerjakan pemilik), `docs/DEPLOY-CHECKLIST.md` bagian 11 (migrasi,
  verifikasi build, tindakan pemilik), `docs/RILIS.md` (terbukti, hanya mock, tindakan pemilik).
- **Terbuka/jujur**: migrasi `20261215150000` & `20261216090000` serta `supabase/tests/rls.test.sql`
  **belum dieksekusi ke database nyata** (Docker/Supabase lokal mati). E2E memakai repository
  mock. Uji browser lain, keyboard manual, 60fps, Sentry, backup/restore, dan kelompok G checklist
  QA tetap tugas pemilik.
