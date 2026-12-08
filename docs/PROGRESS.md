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
