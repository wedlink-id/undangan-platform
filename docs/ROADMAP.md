# ROADMAP — Dari Fase 7 ke Rilis Komersial

Dokumen ini menerjemahkan **docs/12 – docs/19** menjadi urutan fase kerja yang bisa dieksekusi
satu per satu, lengkap dengan ketergantungan, perkiraan jumlah sesi agen, dan prioritas
(P0/P1/P2 sesuai **docs/13 bagian 4**).

- Baseline: commit `a68af8e` (Fase 0–7 selesai).
- Dokumen sumber: `docs/12` katalog & pabrik tema · `docs/13` matriks paket · `docs/14` website
  marketing · `docs/15` dashboard · `docs/16` studio drag & drop · `docs/17` vendor/reseller ·
  `docs/18` buku tamu hari H · `docs/19` storyboard 12 keluarga tema.
- Aturan tak berubah: satu fase = satu PR/commit besar yang **lulus `pnpm lint && pnpm typecheck && pnpm test`**
  dan dicocokkan ke `docs/10-CHECKLIST-QA.md`. Konten undangan tetap JSON; tema tetap "kulit".

---

## 1. Baseline — apa yang benar-benar sudah ada di kode

| Area | Kondisi nyata (terverifikasi di repo) |
|---|---|
| Fondasi | Next.js 15 App Router, TS strict, Tailwind 4, Vitest + Playwright (9 berkas e2e), Supabase (5 migrasi) |
| Tema | `themes/_core` (contract, registry, ThemeRenderer, tokens, motion, openings, music, i18n) + **3 keluarga**: minimal-mono, rose-garden, burgundy-vintage |
| Section publik | 16 section di `themes/_shared`, cover + link tamu personal + OG dinamis + tracking kunjungan |
| Dashboard | `/configuration/[inv]`: Dasbor, Tampilan (tab tema/desain/urutan/musik), Tamu, Pengaturan (slug, bahasa, privasi, zona waktu, duplikat, hapus), Ekstra & Bantuan **masih `ComingSoon`**, wizard, live preview HP/laptop |
| Tamu | Tabel virtualisasi, CRUD, grup + versi per grup, impor CSV/XLSX, kode unik, link WA (wa.me), export CSV, kuota per paket |
| Katalog & marketing | `/` (5 blok), `/design` (grid + filter kategori/paket/warna, tanpa URL state), `/design/coba/[slug]`, `/pricelist` (dari tabel `plans`) |
| Auth | Login/register email+password, middleware peran `super_admin` / `reseller` / `client` |
| **Belum ada** | `src/features/payments` kosong, `public/themes/**` kosong (tanpa mockup), `public/audio/library/**` kosong (musik senyap), `/admin` hanya daftar tabel sederhana, tidak ada sitemap/robots/JSON-LD |

Tes saat ini: ±211 unit (Vitest) dan ±138 e2e (Playwright, 6 skip). Semua fase di bawah wajib
menambah tes untuk perilaku baru, bukan hanya menjaga yang lama.

---

## 2. Daftar fase baru (urut prioritas)

Angka "Sesi" = perkiraan **sesi agen** (1 sesi ≈ 1 percakapan penuh: rencana → kode → tes → commit).
Total ±70 sesi. Urutan baca = urutan kerja yang disarankan.

### Ringkasan

| Fase | Nama | Prioritas | Ketergantungan | Sesi | Status |
|---|---|---|---|---|---|
| 7x | Sinkronisasi dokumen (docs/09 nomor fase baru) | P0 | — | 0.5 | ✅ |
| 8A | Aktivasi & pembayaran manual + approval admin | P0 | 7, tabel `plans` | 2 | ✅ |
| 8B ✔ | Pembayaran otomatis Midtrans Snap + webhook | P1 | 8A | 2 | ✅ |
| 9 | Pondasi katalog fleksibel (family / colorway / layout) | P0 | 7, 5B | 3 | ✅ |
| 10A | 3 keluarga tema baru (vintage-letter, islami-geometric, javanese-batik) | P0 | 9 | 3 | ✅ |
| 10B | 3 keluarga tema baru (bali-ornament, royal-gold, dark-moody) | P0 | 9 | 3 | ✅ |
| 10C | 4 keluarga tema baru (korean-polaroid, starry-night, beach-sunset, rustic-wood) | P0 | 9 | 4 | ✅ |
| 10D | Retrofit 3 tema lama ke varian + mockup 37 template | P0 | 10A–10C | 2 | ✅ |
| 11 | Katalog publik lengkap (docs/12 §2) | P0 | 9, 10D | 3 | ✅ |
| 12A | Website marketing inti (nav, beranda 14 section, pricelist lengkap) | P0 | 11 | 3 | ✅ |
| 12B | Halaman pendukung (portofolio, testimoni, buku tamu, vendor, reveal date, legal) | P1 | 12A | 2 | ✅ |
| 12C | SEO & analitik (sitemap, robots, JSON-LD, event konversi) | P1 | 12A | 1 | ✅ |
| 13A | Dashboard: kerangka global (header, 3 kolom, URL state, bilah simpan) | P0 | 9, 15 | 2 | ✅ |
| 13B | Dashboard: Tamu 9 kartu + sub-halaman, Pengaturan 3 sub, Ekstra, Bantuan | P0 | 13A | 3 | ✅ |
| 13C ✔ | Dashboard: tur onboarding, asisten, undo/redo, riwayat versi | P1 | 13B | 2 | ✅ |
| 14 | Admin panel + rilis produksi (deploy, monitoring, domain) | P0 | 8A, 9 | 3 | ✅ |
| 15 | Vendor/reseller dasar + white-label nama & logo | P1 | 8A, 13A | 3 | ✅ |
| 16 | Tamu lanjutan: WA massal + jadwal, tamu private, kunci desain | P1 | 6, 15 | 2 | 🟡 WA massal + status/filter selesai; sisa tamu private, kunci desain, versi per grup, pengingat RSVP |
| 17 | Bilingual ID/EN penuh (terjemah otomatis + edit per field) | P1 | 3, 5B | 2 | ⬜ belum |
| 18 | Domain kustom (Vercel Domains API, SSL, verifikasi DNS) | P1 | 14 | 2 | ⬜ belum |
| 19 | Vendor lanjutan: level, diskon, poin, bundel, kalkulator, domain vendor | P1 | 15, 18 | 3 | ⬜ belum |
| 20A ✔ | Buku tamu hari H: QR, tiket, check-in, PIN usher, antrean offline (layar sapa & PDF menyusul) | P2 | 13B | 3 | 🟡 sebagian |
| 20B | Buku tamu hari H: souvenir, meja & menu, catat hadiah, laporan | P2 | 20A | 2 | ⛔ perintah pemilik |
| 20C | Disposable camera + foto momen dari tiket | P2 | 20B | 1 | ⛔ perintah pemilik |
| 21 | Reveal Date (render video di worker) | P2 | 14 | 2 | 🔁 diganti 27 |
| 22A | Studio S1: kanvas + teks/gambar + simpan JSON + render publik | P2 | 9, 13A | 3 | ⛔ perintah pemilik |
| 22B | Studio S2–S3: layer, aset, widget, anchor, animasi, undo/redo | P2 | 22A | 3 | ⛔ perintah pemilik |
| 22C | Studio S4: kolaborasi realtime + ekspor gambar | P2 | 22B | 2 | ⛔ perintah pemilik |
| 23 | Fitur lanjutan lain (live streaming, cover video, undangan gambar, filter IG, affiliate, event_type) | P2 | 13B | 4 | ⛔ perintah pemilik |
| 24 | Hardening akhir: QA penuh docs/10, a11y, performa, RLS lintas tenant | P0 (pintu rilis) | semua | 2 | ✅ |

> **Status per 2026-12-15** (dicek ulang terhadap `git log`): Fase 0–15, 13C, 24–26D, 8A/8B selesai;
> 16 dan 20A sebagian. Fase **20B/20C, 22, 23, 27, 28** hanya dikerjakan **dengan perintah eksplisit
> pemilik proyek**. Antrean kerja nyata ada di `docs/TUGAS-AKTIF.md`, bukan di tabel ini.

Turunan P0 = **bisa dijual**: undangan + tema + katalog + dashboard + pembayaran + deploy.
P1 = menaikkan nilai jual & mengurangi kerja manual. P2 = produk baru/add-on.

> Fase **25A–28** berasal dari riset lanjutan (docs/20–24) dan dibahas terpisah di **§5**.
> Urutan yang disarankan: 24 ✔ → 8B → 25A → 25B → 25C → 26A–26C → 20A–20C/27/28.

---

## 3. Detail per fase

### Fase 7x — Sinkronisasi dokumen (0.5 sesi, P0)
- `docs/09-PROMPTS.md` masih memakai penomoran lama (Fase 8 = tema premium, 9 = pembayaran,
  10 = admin, 11 = lanjutan, 12 = hardening). Ganti dengan penomoran di roadmap ini agar
  prompt per fase tidak menunjuk fase yang salah.
- Tambahkan ke `docs/09` prompt siap-tempel untuk Fase 8A, 9, 10A–10D, 11, 12A, 13A–13B, 14.
- Catat di `CLAUDE.md` bagian 4 bahwa `docs/19` adalah storyboard wajib tema.

### Fase 8A — Aktivasi & pembayaran manual (2 sesi, P0)
- Halaman pilih paket per undangan (harga dari `plans`), ringkasan biaya admin, instruksi transfer,
  unggah bukti (storage), status `pending_review`.
- Tabel `orders` + `payment_proofs` (migrasi baru) + RLS pemilik/admin.
- `/admin/pesanan`: daftar bukti, setujui/tolak, tombol "Aktifkan" → `status=active`,
  `activated_at`, `plan` final; naik paket = bayar selisih, `slug` tidak berubah.
- Trial 3 hari: banner hitung mundur sudah ada, sambungkan tombol Aktifkan ke alur ini.
- Gating: paket aktif mengatur `features` (dipakai `lib/plans/gating.ts`).
- Tes: aktivasi mengubah status, approval idempoten, RLS (client A tidak bisa lihat order B).

### Fase 8B ✔ — Midtrans Snap + webhook (2 sesi, P1) — SELESAI (sandi & webhook)
- `/api/webhooks/midtrans`: verifikasi tanda tangan SHA512 (waktu-konstan), nominal wajib sama
  dengan tagihan order, idempoten, log satu baris per notifikasi. Tanpa `MIDTRANS_SERVER_KEY`
  endpoint menolak semua permintaan (503, fail-closed).
- Aksi `startSnapPaymentAction` membuat transaksi Snap (order_id `UD-<uuid>-<percobaan>`),
  menyimpan `provider_ref`, dan tombol “Bayar sekarang” hanya muncul bila kunci tersedia.
- `settlement`/`capture+accept` → order lunas + undangan aktif permanen; `deny/cancel/expire`
  → ditolak; `pending`/`refund` tidak mengubah status (refund lewat admin). Biaya admin tetap
  dari konfigurasi (`NEXT_PUBLIC_PAYMENT_ADMIN_FEE`), bukan hardcode.
- Belum: uji ujung-ke-ujung memakai kunci sandbox Midtrans (butuh akun), struk/rekonsiliasi
  manual di panel admin, dan email “pembayaran diterima” terpisah dari email keputusan.

### Fase 9 — Pondasi katalog fleksibel (3 sesi, P0)
Sesuai **docs/12 §3** — ini kunci "banyak template tanpa ngoding ulang".
- `ThemeManifest` + `family`, `colorways[]`, `layouts`, `tags`, `releasedAt`, `flexible`,
  `eventTypes`, `mockups[]` (`src/themes/_core/contract.ts`).
- `invitations.design` + `colorwayId`, `layouts: Record<SectionKey, string>` (Zod, backward compatible).
- Migrasi `themes`: `family`, `tags text[]`, `released_at`, `flexible`, `event_types text[]`,
  `usage_count_30d int` + job harian Top 10.
- `ThemeRenderer` menerapkan colorway & preset tata letak; **ganti tema/varian tidak boleh
  mengubah konten** (tes regresi wajib).
- Ornamen prosedural `themes/_shared/ornaments/` (SVG parametrik dari token) sesuai docs/19.
- Skrip `pnpm themes:check` (kontras WCAG tiap varian, kelengkapan aset, budget bundle,
  aturan "berbeda ≥4 dari 5 atribut" docs/19 §B) dan `pnpm themes:mockups` (Playwright 3 screenshot
  → `public/themes/{slug}/mockups/{varian}.webp`).
- Juga: `themes/_template/` sebagai kerangka keluarga baru.

### Fase 10A / 10B / 10C — Produksi tema (3 + 3 + 4 sesi, P0)
Target **12 keluarga / 37 template** (adendum docs/12). Tiap keluarga mengikuti storyboard docs/19:
cover, opening, hero, preset tata letak A/B per section, partikel/ornamen, budget chunk.

| Fase | Keluarga |
|---|---|
| 10A | vintage-letter (envelope), islami-geometric (door arabesque), javanese-batik (gebyok) |
| 10B | bali-ornament (candi bentar), royal-gold (tirade/curtain), dark-moody (spotlight) |
| 10C | korean-polaroid (polaroid drop), starry-night, beach-sunset, rustic-wood |

### Fase 10D — Retrofit & mockup (2 sesi, P0)
- Ubah minimal-mono / rose-garden / burgundy-vintage menjadi keluarga ber-varian (4/4/4 warna,
  2 preset tata letak) tanpa merusak undangan yang sudah memakai tema itu.
- Generate mockup 37 template, isi `public/themes/**`, ganti kartu gradien katalog jadi mockup asli.

### Fase 11 — Katalog publik lengkap (3 sesi, P0)
**docs/12 §2** yang belum ada: header tab Pernikahan/Acara lain, pencarian di nama/tag/warna,
chip multi-pilih + URL state (`?gaya=&paket=&q=`), baris **Top 10** (outline angka), baris
**Baru rilis** (≤30 hari), baris per kategori + baris Luxury, carousel scroll-snap per baris,
kartu dengan **titik warna varian** yang mengganti mockup, halaman `/design/[slug]` (galeri,
deskripsi, varian, daftar fitur, Coba langsung, Buat undangan), banner melayang konsultasi
(bisa ditutup, diingat), tombol WA, skeleton + lazy per baris.

### Fase 12A / 12B / 12C — Website marketing (3 + 2 + 1 sesi)
- **12A**: navbar mengambang (Logo · Beranda · Desain · Buku Tamu · Harga · Vendor · Produk lain ·
  Masuk · Buat undangan), beranda 14 section urut docs/14 §2 (hero + 3 pilar, angka bukti sosial
  dari data nyata, marquee portofolio, slider undangan nyata, katalog unggulan + strip nama tema,
  sebar ke tamu, dasbor 9 poin, buku tamu 5 langkah, harga 4 kartu, testimoni, lebih dari undangan,
  FAQ akordeon, CTA + footer), `/pricelist` lengkap (3 produk, 4 paket, modal semua fitur,
  tabel perbandingan dari docs/13, ketentuan, FAQ).
- **12B**: `/portofolio` + `/portofolio/preview/[kode]`, `/testimoni` (form ulasan + moderasi),
  `/buku-tamu-digital`, `/vendor` (termasuk kalkulator keuntungan dari konfigurasi),
  `/reveal-date`, `/syarat`, `/privasi`, `/kontak`, `/blog` (opsional).
- **12C**: `sitemap.ts`, `robots.ts`, JSON-LD (Organization, Product/Offer, FAQPage,
  BreadcrumbList), OG per halaman, event konversi (Vercel Analytics), landing per kategori tema.

### Fase 13A — Kerangka global dashboard (2 sesi, P0)
- Header mengambang: kembali, ikon + nama undangan, badge TRIAL/AKTIF/DRAF, tombol **Versi**,
  **Riwayat/Catatan**, **Bagikan** (aksen).
- Sidebar ikon + **cincin progres "Persiapan n/3"** + tombol **Aktifkan**; panel **sub-menu**
  kolom kedua untuk Tampilan/Pengaturan/Ekstra; panel kerja dengan **bilah bawah** (nama bagian +
  Simpan + status simpan); preview kanan mengikuti form yang dibuka.
- **URL state** `/configuration/{id}?menu=theme&form=preset` (bookmark & share ke support).
- Mobile: sidebar → bottom tab bar; preview → tombol layar penuh.

### Fase 13B — Isi menu (3 sesi, P0)
- **Tamu** menjadi halaman 9 kartu (Daftar tamu, Private, Versi, Kehadiran, Buku tamu,
  Meja & Menu, Hadiah, Ucapan, Disposable camera) dengan badge paket + halaman turunan;
  tabel/import/grup yang sudah ada dipindah ke "Daftar tamu" tanpa kehilangan fitur.
- **Pengaturan** dibagi sub-menu: Latar musik (cari + putar + Pasang + lagu sendiri + tanpa musik +
  disclaimer hak cipta), Bahasa, Lainnya (slug, zona waktu, privasi, kunci nama panggilan,
  duplikat, hapus, ekspor, riwayat & cadangan).
- **Ekstra**: Reveal Date, Custom domain, Filter Instagram (terkunci P2), Affiliate.
- **Bantuan**: FAQ pencarian, panduan, ulang tur, chat WA, lapor bug.
- **Tampilan**: tambah "Kustom lanjutan" (override token aman, reset, ekspor/impor JSON),
  background per section (Eksklusif+), cover foto/video.

### Fase 13C — Tur, asisten, undo/redo — **SELESAI 2026-12-15**
- Tur onboarding bertahap (titik langkah, Lanjut/Cukup) **sekali per fitur**, status per
  **pengguna**, bisa diulang dari Bantuan; asisten pojok kanan bawah dengan maskot **orisinal**
  (SVG amplop bersayap daun), balon sapaan sekali, dan "Diam dulu" yang diingat.
- Undo/redo **30 langkah** untuk desain **dan konten** (tombol + Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z),
  aman terhadap autosave: hasil simpan basi tidak menimpa draft, dan undo/redo dinonaktifkan saat
  konflik `updated_at`.
- **Riwayat versi**: snapshot otomatis saat aktivasi + tombol "Simpan versi", daftar di
  Pengaturan → Lainnya, pulihkan dengan konfirmasi, RLS pemilik, dan **batas 20 versi** per
  undangan lewat trigger baru `20261215110000_invitation_versions_cap.sql`. Seluruh teks lewat i18n.
- Bukti: `9d7cf76`, `35aaab0`, `3c9108b`, `3f3c853`, `d857a65`, `14c0a1c`, `abad653`, `917e2f1`.

### Fase 14 — Admin panel + rilis produksi (3 sesi, P0)
- `/admin`: CRUD tema (publish, tier, badge, urutan, unggah mockup, statistik pemakaian),
  kelola `plans` & harga, pesanan, user/reseller, semua undangan, kata terlarang, approval bukti bayar.
- Rilis: env produksi Supabase, seed `plans` final, Sentry, Vercel deploy + domain utama,
  `docs/11-DEPLOY.md` dijalankan, backup & monitoring.

### Fase 15 — Vendor/reseller dasar — **SELESAI**
- Tabel `vendors`/`vendor_prices`/`vendor_levels`/`vendor_reward_tiers` (+RLS), pendaftaran
  `?as=vendor` (nama usaha → slug permanen), profil logo/IG/WA, area `/mitra` (ringkasan, klien,
  harga jual, profil), buat undangan untuk klien (`invitations.vendor_id`), **"Presented by"** di
  penutup undangan, etalase publik `/v/{slug}`, klien tidak melihat halaman bayar.
- Keputusan: DB memakai peran `reseller`, docs/17 memakai istilah `vendor` → `reseller` = `vendor`.
- Sisa untuk fase lanjutan: level/poin dihitung dari data nyata (sekarang dari jumlah undangan aktif),
  etalase belum punya filter/foto karya vendor, komisi otomatis dari order klien (Fase 23).

### Fase 16 — Tamu lanjutan (2 sesi, P1) — 🟡 sebagian
- ✔ **Kirim WhatsApp massal tanpa gateway**: pilih banyak tamu → antrean satu per satu tombol
  "Buka WhatsApp & tandai terkirim" (`wa.me`), template bisa diedit dengan variabel docs/08,
  normalisasi `08xx` → `628xx`, status per tamu di database (migrasi `20261215090000_guest_wa_status.sql`,
  RLS pemilik), tolak kirim ganda di server, serta **filter status** dan **tandai belum terkirim**.
  Bukti: `f52199d`, `91698bd`, `0b57a9b`, e2e `wa-queue`.
- ⬜ Sisa: jadwal kirim otomatis & pengingat RSVP, tamu private (hanya terdaftar, ditegakkan di
  server), kunci desain untuk vendor, versi per kelompok tamu lengkap (jadwal/bahasa/section).

### Fase 17 — Bilingual penuh (2 sesi, P1)
- Terjemah otomatis via LLM + edit per field, tampilan EN per section, i18n UI 100%
  (`src/lib/i18n` sudah ada kerangka).

### Fase 18 — Domain kustom (2 sesi, P1)
- Vercel Domains API, instruksi DNS, status verifikasi/SSL, biaya per paket, fallback ke domain utama.

### Fase 19 — Vendor lanjutan (3 sesi, P1)
- `vendor_levels`, `vendor_reward_tiers`, `vendor_prices`, `vendor_quota_bundles`, `point_ledger`,
  alur aktivasi oleh vendor (kuota → poin → bayar, idempoten), etalase + domain vendor,
  kalkulator keuntungan di `/vendor`.

### Fase 20A ◐ / 20B / 20C — Buku tamu hari H (3 + 2 + 1 sesi, P2)

**20A yang sudah jadi (commit `feat(checkin)` + `feat(usher)`):** token QR acak 128-bit per tamu
(`qr_token`, terpisah dari `code` URL), tabel `checkin_events` (satu tamu satu kehadiran, nomor
kedatangan berurutan), halaman check-in `/configuration/{id}/checkin` (token/QR atau cari nama,
jumlah orang divalidasi terhadap `pax_limit`), kartu QR massal `/configuration/{id}/tiket` + cetak
peramban, ringkasan kehadiran, **PIN usher per acara** (`usher_pin_hash`, cookie bertanda tangan
12 jam khusus `/usher`), **aplikasi usher `/usher/{slug}`** (tanpa akun platform, manifest
"tambah ke layar utama"), dan **antrean check-in offline** di perangkat yang tersinkron otomatis
saat online (server tetap menolak kehadiran ganda). **Belum:** layar sapa realtime,
selfie/struk/souvenir, PDF biner, dan laporan ekspor.
Sesuai **docs/18**. 20A: PWA usher + PIN, `qr_token`, tiket QR (halaman + PDF massal),
check-in (scan/cari/manual), antrean offline IndexedDB, layar sapa realtime. 20B: souvenir,
meja & menu (denah drag & drop, pilihan menu saat RSVP), catat hadiah, laporan + ekspor
Excel/PDF + undian doorprize. 20C: disposable camera (15 foto/tamu) + foto momen dari tiket,
storage privat + signed URL, hapus atas permintaan.

### Fase 21 — Reveal Date (2 sesi, P2)
Template video save-the-date, data nama/tanggal dari undangan, render di worker (Remotion/ffmpeg +
job queue, bukan serverless), preview berwatermark gratis, bayar saat unduh, MP4 1080×1920.

### Fase 22A / 22B / 22C — Studio drag & drop (3 + 3 + 2 sesi, P2)
Sesuai **docs/16 §6**: S1 kanvas 390×844 + teks/gambar + `invitations.studio` jsonb + render publik
tanpa bundle editor; S2 layer, aset hiasan, widget siap pakai, anchor responsif; S3 animasi per
elemen, undo/redo ≥50, riwayat versi; S4 kolaborasi realtime + ekspor PNG 1080×1920.
Batas: 150 elemen/section, 12 section, sanitasi SVG/HTML, gating Eksklusif+.

### Fase 23 — Fitur lanjutan lain (4 sesi, P2)
Live streaming embed, cover video (Luxury), undangan versi gambar (story/WA), filter Instagram,
program affiliate, `event_type` (khitan/aqiqah/ulang tahun) + label & section menyesuaikan.

### Fase 24 — Hardening akhir (2 sesi, P0 pintu rilis)
`docs/10-CHECKLIST-QA.md` penuh: Lighthouse mobile (beranda, /design, /pricelist ≥85),
a11y (kontras AA, target 44px, keyboard), uji RLS lintas tenant/vendor, rate limit,
notifikasi error, dan review performa tema (bundle, LCP, fps 4× throttle).

---

## 4. Gap analysis

> **Sebagian tabel di bawah ditulis pada baseline Fase 7 dan sudah usang** (mis. kolom katalog
> masih menyebut 3 keluarga tema, padahal sekarang 12). Untuk keadaan terkini pakai **§5.1**.

Legenda: ✔ sesuai dokumen · ◐ ada sebagian · ✗ belum ada.

### 4.1 Dashboard — docs/15

| Menu / elemen | Kondisi kode sekarang | Dokumen minta | Gap | Fase |
|---|---|---|---|---|
| Sidebar 6 menu + bottom tab bar | ✔ `components/dashboard/DashboardShell.tsx` | sama | — | — |
| Header atas (kembali, nama+badge status, **Versi**, **Riwayat**, **Bagikan**) | ◐ header mobile minimal; Bagikan hanya di kartu Dasbor | header mengambang lengkap | ✗ Versi & Riwayat | 13A |
| Panel sub-menu kolom kedua (Tampilan/Pengaturan/Ekstra) | ✗ tab di dalam halaman (`AppearanceEditor` pakai tab) | kolom kedua | ✗ | 13A |
| Panel kerja + **bilah bawah** (nama bagian + Simpan + status) | ◐ `DraftStatusBar`, `SaveIndicator` | bilah bawah tetap | ◐ | 13A |
| Live preview HP/laptop mengikuti form | ✔ `PreviewPanel` + postMessage | sama | — | — |
| Cincin progres "Persiapan n/3" + tombol Aktifkan di sidebar | ◐ progres ada di kartu Dasbor | di sidebar | ◐ | 13A |
| URL state `?menu=&form=` | ✗ | wajib (bookmark/share) | ✗ | 13A |
| Menu Dasbor: sambutan, status trial, progres, 4 statistik, Versi undangan | ✔ `DashboardHome` | sama | — | — |
| Dasbor: **Kabar terbaru dari tamu** (feed realtime) | ✗ | feed RSVP/ucapan | ✗ | 13B |
| Dasbor: **grafik kunjungan** 7/30 hari | ✗ (data tracking sudah dicatat) | grafik | ✗ | 13B |
| Dasbor: pintasan Edit cepat | ✔ `QuickEditCard.tsx` | sama | — | — |
| Tampilan → **Desain** (banner trial, cari, filter, kartu 1 kolom, badge tier, ikon mata, terapkan dulu lalu Simpan) | ◐ `ThemeGrid` + filter ada; mockup 3 HP & pratinjau cepat belum | sesuai §3 | ◐ | 11 + 13B |
| Tampilan → varian warna, preset tata letak per section, background per section (Eksklusif+), cover foto/video | ✗ | wajib | ✗ | 9 + 13B |
| Tampilan → Kustom lanjutan (override token, reset, ekspor/impor JSON) | ✗ | wajib | ✗ | 13B |
| Tampilan → warna/font/intensitas/urutan-visibilitas/musik | ✔ `DesignControls`, `SectionSortable`, `MusicPicker` | sama | — | — |
| Font picker menampilkan nama mempelai | ◐ daftar font ada, preview nama mempelai belum | wajib | ◐ | 13B |
| Tamu → **9 kartu** + sub-halaman (Daftar tamu, Private, Versi, Kehadiran, Buku tamu, Meja & Menu, Hadiah, Ucapan, Disposable camera) | ✔ `GuestsCards` (9 kartu + badge paket); Buku tamu bertaut ke `/checkin`, sisanya halaman penjelasan | 9 kartu | ✔ | 13B (Private/Versi 16, Meja/Disposable 20) |
| Pengaturan → Latar musik (cari, putar, Pasang, lagu sendiri, tanpa musik, disclaimer) | ◐ `MusicPicker` (pustaka + unggah Premium+) ada di tab Tampilan; berkas MP3 belum ada | sub-menu sendiri | ◐ | 13B + aset musik |
| Pengaturan → Bahasa (ID/EN, terjemah ulang, edit per field) | ◐ pilihan `lang` saja | terjemah otomatis | ◐ | 17 |
| Pengaturan → Lainnya (slug, zona waktu, privasi, kunci nama panggilan, duplikat, hapus, ekspor, **riwayat & cadangan**) | ◐ slug/zona waktu/privasi/duplikat/hapus ada; kunci nama, ekspor, riwayat versi belum | lengkap | ◐ | 13B/13C |
| Ekstra (Reveal Date, Custom domain, Filter IG, Affiliate) | ✗ `ComingSoon` | 4 kartu | ✗ | 13B (domain 18, reveal 21) |
| Bantuan (FAQ cari, panduan, ulang tur, WA, lapor bug) | ✔ `HelpPanel` + tombol "Ulangi tur dasbor" | lengkap | ✔ | 13B/13C |
| Tur onboarding + asisten maskot orisinal | ✔ `DashboardTour` (6 langkah, Lanjut/Cukup, sekali per undangan) + `DashboardAssistant` bermaskot SVG orisinal | wajib, bisa diulang | ✔ | 13C ✔ |
| Undo/redo 20 langkah + status simpan + banner konflik | ✔ autosave + optimistic lock; undo/redo 30 langkah (tombol & Ctrl+Z). Banner konflik sudah ada | wajib | ✔ | 13C ✔ |
| Aksesibilitas: keyboard, kontras AA, tap ≥44px | ◐ e2e 360–430px tanpa overflow, tap ≥44px, nama aksesibel, reduced-motion pada tur/asisten; audit menyeluruh belum | wajib | ◐ | 13C + 24 |
| Seluruh teks UI lewat i18n | ◐ sebagian string masih hardcode Indonesia | wajib | ◐ | 17 |

### 4.2 Website marketing — docs/14

| Halaman / elemen | Kondisi sekarang | Dokumen minta | Gap | Fase |
|---|---|---|---|---|
| Navbar mengambang lengkap (9 item + Produk lain ▾) | ◐ navbar sederhana di `/`, tanpa menu produk | sesuai §1 | ◐ | 12A |
| Beranda 14 section (hero+3 pilar, bukti sosial nyata, marquee portofolio, slider undangan klien, katalog unggulan + frame sequence, studio, sebar ke tamu, dasbor 9 poin, buku tamu, harga 4 kartu, testimoni, lebih dari undangan, FAQ, CTA+footer) | ◐ 5 blok: hero, 3 desain, fitur, CTA custom, tautan | 14 section | ✗ 9 section | 12A |
| `/pricelist` (3 produk, 4 paket, modal semua fitur, tabel perbandingan docs/13, paket buku tamu, ketentuan, FAQ) | ◐ 4 kartu + fitur dari `plans`; tanpa tabel perbandingan, produk buku tamu, ketentuan, FAQ | lengkap | ◐ | 12A |
| `/design` + `/design/[slug]` + `/design/coba/[slug]` | ◐ katalog & demo ada, **detail `/design/[slug]` belum** | 3 halaman | ✗ detail | 11 |
| `/buku-tamu-digital`, `/vendor` (+ kalkulator), `/reveal-date` | ✗ | wajib | ✗ | 12B |
| `/portofolio`, `/portofolio/preview/[kode]`, `/testimoni` (form + moderasi) | ✗ | wajib, hanya data nyata + izin | ✗ | 12B |
| `/register?as=vendor`, alur daftar → wizard (trial 3 hari) | ◐ register dasar, tanpa jalur vendor/wizard otomatis | sesuai §5 | ◐ | 12B (vendor 15) |
| `/syarat`, `/privasi`, `/kontak`, `/blog` | ✗ | wajib (blog opsional) | ✗ | 12B |
| Gaya visual (krem #fffcfc, aksen #e11d48, serif + script, kartu radius besar, ornamen mawar) | ◐ token & font sudah ada, ornamen asli belum | sesuai §6 | ◐ | 12A + aset |
| Animasi reveal/parallax/hero frame-sequence, reduced-motion | ◐ reveal ada di tema, website belum | sesuai §6 | ◐ | 12A |
| Performa LCP <2.5s + Lighthouse mobile ≥85 | ◐ belum diukur | wajib | ◐ | 12A + 24 |
| SEO: metadata, OG, **JSON-LD**, **sitemap.xml**, **robots.txt**, landing per kategori | ✗ tidak ada `sitemap.ts`/`robots.ts`/JSON-LD | wajib | ✗ | 12C |
| Analitik konversi (klik Buat undangan, daftar, aktivasi) | ✗ | wajib | ✗ | 12C |

### 4.3 Katalog tema — docs/12

| Elemen | Kondisi sekarang | Dokumen minta | Gap | Fase |
|---|---|---|---|---|
| Header katalog + tab Pernikahan/Acara lain | ◐ judul+hero; tab acara lain belum | sesuai §2.1 | ◐ | 11 |
| Pencarian nama/tag/warna/deskripsi | ✗ hanya chip filter | wajib | ✗ | 11 |
| Chip filter multi-pilih + **URL state** | ◐ filter kategori/paket/warna (satu pilihan), tanpa URL | multi + `?gaya=&paket=&q=` | ◐ | 11 |
| Baris **Top 10** dari pemakaian 30 hari | ✗ | wajib, dari `usage_count_30d` | ✗ | 9 + 11 |
| Baris **Baru rilis** (≤30 hari) | ◐ badge "Baru rilis" statis di kartu | baris otomatis dari `released_at` | ◐ | 9 + 11 |
| Baris per kategori + baris Luxury (kartu besar, judul script) | ✗ grid tunggal | 9 baris | ✗ | 11 |
| Carousel horizontal scroll-snap + tombol panah + "Lihat semua" | ✗ | wajib | ✗ | 11 |
| Kartu: mockup 3 HP, badge fleksibel/Baru/Terlaris, tier, **titik warna varian** | ◐ sampul **gradien palet**, badge, tier; mockup & titik warna belum | sesuai §2.7 | ✗ | 10D + 11 |
| Halaman detail `/design/[slug]` (galeri, varian, fitur, Coba langsung, Buat undangan) | ✗ (detail berupa dialog di katalog) | halaman sendiri | ✗ | 11 |
| Demo penuh `/design/coba/[slug]?varian=` | ✔ dengan data Laras & Bima | + `varian` | ◐ | 11 |
| Banner melayang konsultasi custom (bisa ditutup, diingat) + tombol WA + toast bukti sosial | ◐ bagian "desain custom" + tombol WA statis; banner & toast belum | wajib | ◐ | 11 |
| Model data family/colorways/layouts + `themes` kolom baru + `design.colorwayId/layouts` | ✗ manifest v1, tabel `themes` lama | docs/12 §3 | ✗ | 9 |
| Ganti varian/tata letak dari dashboard tanpa kehilangan konten | ✗ | wajib + tes regresi | ✗ | 9 |
| 12 keluarga / 37 template | ✗ 3 keluarga, 1 template masing-masing | 37 | ✗ | 10A–10D |
| Aset: mockup WebP ≤60KB, `public/themes/**` | ✗ folder kosong, `previewImage` menunjuk file yang tidak ada | wajib | ✗ | 10D |
| Pipa `pnpm themes:check` & `pnpm themes:mockups` + `themes/_template/` | ✗ | wajib | ✗ | 9 |
| Admin tema `/admin/themes` (publish, tier, badge, urutan, unggah mockup, statistik) | ✗ `/admin` hanya tabel undangan | wajib | ✗ | 14 |
| Ornamen prosedural (`themes/_shared/ornaments`) | ✗ | wajib (docs/19) | ✗ | 9 |
| Performa: lazy per baris, skeleton, tanpa CLS, Lighthouse ≥85 | ◐ grid sederhana, belum diukur | wajib | ◐ | 11 + 24 |

---

## 5. Fase tambahan dari riset lanjutan (docs/20–24)

> **Catatan kejujuran dokumen.** §1 di atas masih mendeskripsikan baseline Fase 0–7 dan sudah
> usang. Seluruh gap di bawah diukur pada **kondisi kode nyata commit `3f20bcf`**: 12 keluarga
> tema, 13 migrasi Supabase, 416 unit + ±538 e2e, panel admin & area vendor selesai, dan LCP
> undangan publik 1,06 dtk (Fase 24A/24B). Jangan memakai tabel §1 untuk memutuskan pekerjaan.

### 5.1 Gap analysis

Legenda: ✔ ada sesuai dokumen · ◐ ada sebagian · ✗ belum ada.

#### 5.1.1 docs/21 — Halaman detail tema, panel opsi demo, onboarding tanpa password

| Elemen | Kondisi kode sekarang | Dokumen minta | Gap | Fase |
|---|---|---|---|---|
| Halaman `/design/[slug]` | ✔ galeri, deskripsi, tier, jumlah varian, daftar fitur, opening, desain serupa, JSON-LD Product/Breadcrumb | 11 blok | ◐ isi dasar ada, blok konversi belum | 25A |
| "Dipakai **N** undangan" + avatar pasangan (angka nyata, sembunyikan bila < 5) | ✗ tidak ada hitungan per tema; `usageCount30d` baru dipakai untuk Top 10 & statistik marketing; tidak ada kolom `invitations.portfolio_consent` | angka + avatar | ✗ | 25A (+ migrasi) |
| Tag gaya & warna sebagai tautan filter; `?warna=` | ◐ `?gaya=`, `?paket=`, `?q=`, `?tab=` sudah jalan (`src/lib/catalog/query.ts`); `?warna=` belum ada | 2 dimensi filter | ✗ warna | 25A |
| "Tersedia di paket" + harga dari `plans` | ◐ hanya label tier (`TIER_LABEL`) tanpa harga & tanpa tautan bandingkan | daftar paket + harga | ◐ | 25A |
| Dua CTA: **Buat undangan dengan tema ini** + **Pesan via WhatsApp** (pesan terisi otomatis) | ✗ halaman detail hanya punya tautan "kembali ke katalog"; helper `wa.me` sudah ada di `src/lib/contact.ts` | 2 CTA | ✗ | 25A |
| Pratinjau hidup tersemat (iframe `/design/coba/[slug]?varian=`) | ✗ pengguna harus membuka tab demo sendiri | iframe + catatan data contoh | ✗ | 25A |
| 3 langkah (nama+email → tema terpasang → isi data & aktifkan) | ✗ | 3 langkah | ✗ | 25A (bergantung 25B) |
| "Dipakai oleh": kartu undangan asli yang memakai tema | ✗ `/portofolio/preview/[kode]` ada tetapi `kode` = slug tema (data contoh), bukan undangan klien | kartu foto + nama + bulan | ✗ | 25A (butuh consent) |
| Desain serupa | ✔ `data-testid="detail-similar"` | — | — | — |
| `ThemeManifest.options` + `invitations.design.options` (Zod, kunci asing diabaikan, ganti tema tidak mengubah konten) | ✗ `contract.ts` belum punya `options`; `design` baru punya `colorwayId` + `layouts` | model data opsi | ✗ | 25C |
| Panel **Atur tampilan** di halaman demo (10 opsi: overlay cover, opacity, warna teks, gaya cover, foto cover, nama tamu, skema warna, letak Maps/RSVP, letak amplop, mode gambar) | ✗ demo hanya menerima `?varian=`; varian & preset tata letak dari Fase 9 sudah ada sebagai bahan | panel opsi real-time | ✗ | 25C |
| Opsi demo terbawa ke undangan baru (`?opsi=`) | ✗ | wajib | ✗ | 25C |
| `/design/buat/[slug]` onboarding: nama + email, **tanpa kata sandi**, tanggal boleh menyusul | ✗ hanya `/register` email+kata sandi | alur < 30 dtk | ✗ | 25B |
| Akun tanpa password + magic link + tautan "buat kata sandi" | ✗ tidak ada `signInWithOtp`/token sekali pakai; Supabase Auth baru dipakai untuk email+password | magic link | ✗ | 25B |
| Turnstile/captcha ringan + rate limit per IP/email | ◐ `src/lib/rate-limit` (memori/Upstash) ada dan dipakai RSVP/ucapan/login; captcha belum ada sama sekali | captcha + rate limit | ◐ | 25B |
| Akun belum verifikasi dibatasi; draf tak terverifikasi dihapus setelah 7 hari | ✗ | wajib | ✗ | 25B |
| Slug otomatis dari nama + langsung `trial` 3 hari | ◐ wizard 3 langkah & trial ada; pembuatan slug dari nama otomatis belum | otomatis | ◐ | 25B |
| Pesan netral (tidak membocorkan email terdaftar), token berumur pendek, log audit | ✗ | wajib | ✗ | 25B |

#### 5.1.2 docs/22 — Beranda premium & fitur pembeda

| Elemen | Kondisi kode sekarang | Dokumen minta | Gap | Fase |
|---|---|---|---|---|
| 14 section beranda | ✔ hero, stats, marquee, showcase, featured, distribute, dashboard, guestbook, pricing, testimonials, beyond, FAQ, closing CTA, footer (`src/app/page.tsx`) | 14 section | — | — |
| Hero: pratinjau tema berganti **otomatis tiap 6 dtk** | ◐ pemilih tema manual (`activeIndex` + tombol), tanpa rotasi/interval | rotasi otomatis + fade | ◐ | 26A |
| Demo interaktif "Coba dengan nama kalian" (ketik nama → pratinjau berubah) | ✗ tidak ada input nama di hero | input 2 kolom + preview | ✗ | 26A |
| "Lanjutkan dengan desain ini" membawa nama ke `/design/buat/[slug]` | ✗ bergantung 25B | wajib | ✗ | 26A |
| Frame-sequence hero (maks 60 frame WebP ≤ 40KB, bertahap, nonaktif di HP lemah) | ✗ | opsional | ✗ | 26A |
| Tiga pilar bernomor + garis progres otomatis | ✔ di `HeroSection` | wajib | — | — |
| Angka bukti sosial hanya bila ≥ 100 data nyata; toast bukti sosial bisa dimatikan | ✔ ambang 100 + kalimat “N tema siap pakai” lewat `statCaption()`; toast belum ada | ambang + toast | ◐ | 26C |
| Kuis 3 pertanyaan pencari tema | ✔ `/design/kuis` (satu pertanyaan per layar) | wajib | — | 26B ✔ |
| Bandingkan tema (maks 3, tampilan berdampingan) | ✔ `/design/bandingkan` (state di URL) | wajib | — | 26B ✔ |
| Favorit (ikon hati, `localStorage` dengan try/catch, dibawa saat daftar) | ✔ ikon hati + filter `?favorit=1` | wajib | — | 26B ✔ |
| Kalkulator biaya (paket + add-on + biaya admin) | ✔ `CostCalculator` di beranda: paket dari `plans`, add-on dari env, biaya admin dari konfigurasi | kalkulator biaya pembeli | — | 26C ✔ |
| Proses 4 langkah, jaminan, blok "untuk vendor" | ✔ `ProcessSection` (4 langkah + 4 jaminan) + `VendorTeaser` (contoh dari harga paket nyata) | 3 blok | — | 26C ✔ |
| Semua angka/testimoni/portofolio nyata atau disembunyikan | ✔ `TestimonialsSection` hanya dari ulasan lolos moderasi | wajib | — | — |
| Lighthouse mobile beranda ≥ 90 | ✔ terukur 96–100 | ≥ 90 | — | — |

#### 5.1.3 docs/23 — Reveal Date (mengubah rencana Fase 21)

| Elemen | Kondisi kode sekarang | Dokumen minta | Gap | Fase |
|---|---|---|---|---|
| Landing `/reveal-date` | ✔ `src/app/reveal-date/page.tsx` (157 baris, marketing) | landing + input nama + galeri tema | ◐ hanya landing | 27 |
| Builder `/reveal-date/buat` (pilih tema → isi data → ganti gambar → pratinjau) | ✗ route belum ada | wajib | ✗ | 27 |
| Katalog tema video (target 17; 8 pada rilis pertama), tiap tema 4 adegan 22–32 dtk | ✗ | 8 → 17 | ✗ | 27 |
| Render **di browser** (WebCodecs `VideoEncoder` + `mp4-muxer`, fallback `MediaRecorder`) | ✗ Fase 21 di roadmap masih merencanakan render worker Remotion/ffmpeg + job queue | render di klien, tanpa worker | ✗ **arsitektur berubah** | 27 |
| Tabel `reveal_videos` + `reveal_assets` + `watch_token` (bukan ID berurutan) | ✗ belum ada migrasi | wajib | ✗ | 27 |
| Pratinjau berwatermark (watermark di kanvas, bukan CSS) + bayar saat unduh | ✗ | wajib | ✗ | 27 |
| Batas ganti nama 2× **ditegakkan di server** | ✗ | wajib | ✗ | 27 |
| Kuota gratis Luxury + harga produk | ✗ belum ada di `plans` | konfigurasi | ✗ | 27 (butuh keputusan) |
| Fallback "Bantu buatkan lewat WhatsApp" | ✗ | wajib | ✗ | 27 |

**Konsekuensi roadmap:** Fase 21 (2 sesi, render worker) **diganti** Fase 27 (3 sesi, render
browser + fallback). Sesi bertambah karena WebCodecs harus diuji di Chrome Android dan Safari iOS
nyata, dan hasil `MediaRecorder`/WebM perlu jalur konversi.

#### 5.1.4 docs/24 — Buku tamu: paket layanan & alur (melengkapi docs/18 & Fase 20A–20C)

| Elemen | Kondisi kode sekarang | Dokumen minta | Gap | Fase |
|---|---|---|---|---|
| Landing `/buku-tamu-digital` | ✔ `src/app/buku-tamu-digital/page.tsx` (210 baris) | landing + alur | ◐ hanya landing | 20A |
| Aplikasi usher PWA + PIN per acara | ✔ `/usher/{slug}` + PIN hash + manifest; service worker belum | wajib | ✔ | 20A |
| QR terbit **setelah** RSVP hadir + kartu QR PDF massal | ◐ QR per tamu + cetak peramban (PDF biner belum) | wajib | ◐ | 20A |
| Cari nama, input manual, struk kedatangan, selfie check-in | ◐ cari nama + input manual; struk/selfie belum | wajib | ◐ | 20A/20B |
| Mode offline (antrean IndexedDB, sinkron tanpa duplikat) + layar sapa | ◐ antrean offline (localStorage) + sinkron dedupe; layar sapa belum | wajib | ◐ | 20A |
| Meja & menu, souvenir, catat hadiah, laporan Excel/PDF, doorprize | ✗ | wajib | ✗ | 20B |
| Denah ruangan drag & drop (kapasitas & kursi terisi) | ✗ | wajib | ✗ | 20B |
| Tabel `guestbook_packages` + `service_orders` + jadwal/penugasan usher | ✗ belum ada migrasi | **baru dari docs/24** | ✗ | 28 |
| Paket jasa lapangan (Online / Device / All In / All In Doubled) + layanan per 4 jam | ✗ | baru, bisnis | ✗ | 28 |
| Admin mengelola paket jasa tanpa mengubah kode | ◐ `/admin/paket` baru untuk `plans` undangan | paket jasa terpisah | ◐ | 28 |

Dokumen 24 **tidak mengubah** lingkup Fase 20A–20C; ia menambah produk jasa (tabel paket +
jadwal usher) dan mempertegas struk kedatangan & doorprize yang sudah tercakup 20B.

### 5.2 Usulan fase baru

| Fase | Nama | Prioritas | Ketergantungan | Sesi |
|---|---|---|---|---|
| 25A | Halaman detail tema yang mengonversi (docs/21 §1) | **P0** | 11, `plans`, 25B untuk CTA | 2 |
| 25B | Onboarding tanpa password `/design/buat/[slug]` (docs/21 §3) | **P0** | 8A, Supabase Auth, Resend | 2 |
| 25C | Panel opsi demo + `manifest.options` / `design.options` (docs/21 §2) | **P0** | 9, 11 | 2 |
| 26A | Hero interaktif + rotasi tema (docs/22 §1) | P1 | 25B, `PreviewPanel` | 1.5 |
| 26B | Kuis tema + bandingkan + favorit (docs/22 §2) | P1 | 11 | 2 |
| 26C ✔ | Kalkulator biaya + ambang bukti sosial + proses/jaminan (docs/22 §2) | P1 | 12A, `plans` | 1 |
| 27 | Reveal Date v2 — render di browser (docs/23, **menggantikan Fase 21**) | P2 | 8B, 12B | 3 |
| 28 | Buku tamu: paket jasa & jadwal usher (docs/24) | P2 | 20A–20C, 14/15 | 1 |

Total ±14,5 sesi. **Urutan yang disarankan: 8B → 25A → 25B → 25C**, lalu 26A–26C, lalu P2.
Alasannya: 8B membuat pembayaran otomatis hidup, dan 25A/25B/25C adalah rangkaian konversi
klien pertama (detail tema → daftar 30 detik → kustomisasi demo) yang tidak berguna jika dipisah.

### 5.3 Detail fase baru

#### Fase 25A — Halaman detail tema yang mengonversi (2 sesi, P0)
- Lengkapi `/design/[slug]` menjadi 11 blok docs/21 §1: "Dipakai N undangan" (nyata, sembunyikan
  bila < 5), tag gaya **dan** warna sebagai tautan filter (`?gaya=`, `?warna=`), daftar paket + harga
  dari `plans` + tautan "Bandingkan paket", CTA **Buat undangan** (→ 25B) dan **Pesan via WhatsApp**
  (pesan terisi otomatis memakai `src/lib/contact.ts`), iframe pratinjau hidup, 3 langkah, blok
  "Dipakai oleh", desain serupa, CTA penutup + tombol WA mengambang.
- Migrasi: `invitations.portfolio_consent boolean default false` + index hitungan pemakaian tema;
  RLS tetap: hanya undangan `active` **dan** consent `true` yang tampil di blok "Dipakai oleh".
- `?warna=` ditambahkan ke `parseCatalogSearch` + chip warna di katalog (dibaca juga oleh tautan
  dari halaman detail).
- Tes: unit (parse `?warna=`, hitungan pemakaian menyembunyikan angka < 5, consent `false` tidak
  tampil), e2e (detail → filter warna, CTA WA berisi nama tema, blok "Dipakai oleh" hanya untuk
  data berconsent), Lighthouse detail ≥ 85.
- Risiko: iframe pratinjau dapat menurunkan LCP — muat `loading="lazy"` + poster mockup.

#### Fase 25B — Onboarding tanpa password (2 sesi, P0)
- Route `/design/buat/[slug]`: form nama panggilan + email (+ tanggal opsional), tanpa kata sandi,
  opsi Google. Server action: Zod, rate limit per IP **dan** per email, captcha, buat akun
  passwordless + undangan `trial` 3 hari dengan `theme_slug`, `colorwayId`, dan `design.options`
  bawaan dari demo; slug otomatis dari nama (cek ketersediaan + daftar kata terlarang).
- Magic link (Supabase `signInWithOtp`) + tautan "buat kata sandi"; pengguna langsung masuk
  dashboard lewat sesi cookie, email untuk pemulihan.
- Pembatasan akun belum verifikasi: tidak boleh bagikan massal/aktivasi sampai verifikasi; draf
  tak terverifikasi dihapus setelah 7 hari (job/manual, dicatat di log admin).
- Pesan netral untuk email terdaftar, token sekali pakai berumur pendek, log audit.
- Tes: unit (validasi form, normalisasi email, pembuatan slug), e2e (daftar tanpa password →
  dashboard < 30 dtk → tema sudah terpasang; rate limit; email terdaftar tidak membocorkan status).
- Risiko keamanan: ini pintu masuk publik baru — wajib captcha + rate limit sebelum rilis, dan
  RLS harus tetap menutup undangan draf milik akun lain.

#### Fase 25C — Panel opsi demo + model data opsi (2 sesi, P0)
- `ThemeManifest.options: OptionDef[]` (key, label, type, default, choices) di `contract.ts`;
  `invitations.design.options: Record<string, unknown>` divalidasi Zod terhadap manifest aktif,
  kunci asing diabaikan saat ganti tema, nilai yang kuncinya sama dipertahankan.
- Panel melayang **Atur tampilan** di `/design/coba/[slug]` dengan opsi docs/21 §2 (mulai dari
  subset yang benar-benar didukung tema — lihat keputusan §5.4 no. 5), tombol **Terapkan**,
  catatan "ini hanya demo", pilihan terbawa lewat `?opsi=` ke 25B.
- Renderer menerapkan opsi tanpa mengubah konten (uji regresi seperti Fase 9).
- Tes: unit (validasi opsi, kunci asing dibuang, ganti tema tidak menghapus konten), e2e
  (ubah opsi → pratinjau berubah → buat undangan → opsi tersimpan).
- Risiko: 10 opsi × 12 tema = 120 kombinasi tampilan. Kerjakan subset, bukan semuanya, agar tidak
  merusak storyboard docs/19 tiap keluarga.

#### Fase 26A — Hero interaktif (1,5 sesi, P1)
- Rotasi otomatis tiap 6 dtk (fade) + kontrol manual yang sudah ada; hormati `prefers-reduced-motion`.
- Demo "Coba dengan nama kalian": 2 input nama → pratinjau HP ikut berubah (pakai infrastruktur
  `PreviewPanel`/postMessage yang sudah ada) → tombol "Lanjutkan dengan desain ini" ke
  `/design/buat/[slug]?nama=`.
- Mobile: satu tema statis; pratinjau dimuat setelah LCP (lazy) dengan fallback mockup.
- Frame-sequence opsional (maks 60 frame WebP ≤ 40KB, bertahap, nonaktif di HP lemah).
- Tes: e2e (ketik nama → teks pratinjau berubah; tombol membawa nama ke form), Lighthouse ≥ 90.

#### Fase 26B — Kuis, bandingkan, favorit (2 sesi, P1)
- Kuis 3 pertanyaan (gaya, suasana, warna) → 3–6 tema cocok + tautan filter; bobot di data, bukan kode.
- Bandingkan maks 3 tema: mockup, paket, fitur, varian berdampingan; state di URL agar bisa dibagikan.
- Favorit: ikon hati di kartu katalog & detail, `localStorage` dengan try/catch, dibawa saat daftar.
- Tes: unit (skor kuis, batas 3, serialisasi favorit), e2e (kuis → hasil, pilih 3 → tabel, favorit bertahan).

#### Fase 26C ✔ — Kalkulator biaya & bukti sosial (1 sesi, P1) — SELESAI
- Kalkulator: paket + add-on (buku tamu, Reveal Date, domain) → total transparan termasuk biaya
  admin bayar otomatis; angka dari `plans`/konfigurasi, bukan hardcode.
- Ambang bukti sosial ≥ 100 data nyata; sebelum itu tampilkan "N tema siap pakai".
- Proses 4 langkah + blok jaminan + cuplikan untung vendor.
- Tes: unit (perhitungan total, ambang), e2e (ubah paket/add-on → total berubah).

#### Fase 27 — Reveal Date v2, render di browser (3 sesi, P2) — menggantikan Fase 21
- Builder `/reveal-date/buat`: pilih tema → isi nama/tanggal/tempat (video berubah real-time) →
  ganti gambar pasangan (crop otomatis) → pratinjau berwatermark.
- Render kanvas/DOM → `VideoEncoder` (WebCodecs) + `mp4-muxer`; fallback `MediaRecorder` + konversi
  ffmpeg.wasm; tanpa audio default, opsi lagu berlisensi.
- Migrasi `reveal_videos` (+ `watch_token`, `name_edits`) & `reveal_assets` (≤5 MB, whitelist tipe,
  hapus EXIF, storage privat + signed URL). Batas ganti nama 2× di server.
- Pembayaran via 8B / kuota gratis Luxury; unduh ulang gratis; fallback "bantu lewat WhatsApp".
- Tes: unit (batas ganti nama, token, validasi aset), e2e (alur pratinjau → bayar → unduh; watermark
  tidak bisa dilepas dari file pratinjau). Uji manual wajib di Chrome Android + Safari iOS.
- Risiko tertinggi di roadmap: dukungan WebCodecs tidak merata. Siapkan jalur fallback sejak awal.

#### Fase 28 — Buku tamu: paket jasa & jadwal usher (1 sesi, P2)
- Migrasi `guestbook_packages` (Online/Device/All In/All In Doubled + layanan per 4 jam) dan
  `service_orders` (pelanggan, tanggal acara, paket, add-on, status, akomodasi); jadwal & penugasan
  usher.
- Admin: kelola paket jasa tanpa mengubah kode; harga dari konfigurasi.
- Tautan layar sapa bertoken dengan kedaluwarsa setelah acara.
- Tes: unit (validasi pesanan jasa, perhitungan total per 4 jam), e2e (admin menambah paket →
  tampil di `/buku-tamu-digital`).
- Catatan: sisa lingkup (QR setelah RSVP, check-in, offline, laporan, doorprize) tetap di 20A–20C.

### 5.4 Yang saya butuhkan dari Anda untuk fase tambahan

| # | Kebutuhan | Untuk fase | Jenis |
|---|---|---|---|
| 1 | Pilihan captcha: **Cloudflare Turnstile** (disarankan, gratis, ramah privasi), hCaptcha, atau honeypot+rate limit saja | 25B | keputusan |
| 2 | Konfirmasi magic link memakai Supabase Auth + Resend (yang sudah ada) sebagai pengirim | 25B | keputusan |
| 3 | Setuju draf akun belum verifikasi dihapus setelah **7 hari**; sesuaikan bila ingin lain | 25B | keputusan |
| 4 | ~~Kebijakan consent portofolio: apakah "Dipakai oleh" wajib izin tertulis klien, dan ambang sembunyi < 5 undangan~~ **SUDAH DIPUTUSKAN (25A/25B)**: portofolio klien **WAJIB opt-in** (izin eksplisit). Checkbox tidak tercentang default, klien bisa mencabut kapan saja, dan blok hanya menampilkan undangan `portfolio_consent = true` + sudah terbit. Ambang sembunyi < 5 undangan dipertahankan. | 25A | ✅ diputuskan |
| 5 | Daftar opsi tampilan yang benar-benar kita janjikan (docs/21 menyebut 10). Saran subset rilis pertama: skema warna, gaya cover, pakai foto cover, tampilkan nama tamu, letak Maps/RSVP, mode gambar | 25C | keputusan |
| 6 | Nomor WhatsApp bisnis + template pesan "Pesan via WhatsApp" per tema | 25A | akun/aset |
| 7 | Foto/ilustrasi hero & gambar pasangan untuk blok detail tema dan Reveal Date (orisinal/berlisensi, bukan milik referensi) | 25A, 26A, 27 | aset |
| 8 | Harga Reveal Date + kuota gratis Luxury (docs/23 contoh Rp25.000) | 27 | keputusan bisnis |
| 9 | Harga 4 paket jasa buku tamu + tarif layanan per 4 jam + kebijakan akomodasi | 28 | keputusan bisnis |
| 10 | Pertanyaan & bobot kuis tema (gaya/suasana/warna) — kami usulkan draf, Anda setujui | 26B | keputusan produk |
| 11 | Konfirmasi angka bukti sosial hanya dari data nyata (docs/20 §5 melarang angka karangan) | 26C | keputusan |
| 12 | Font/aset brand untuk halaman detail (logo, OG default, ornamen sudut) bila belum ada | 25A | aset |

## 6. Yang saya butuhkan dari Anda (akun / aset / keputusan)

### 6.1 Akun & kunci (blocker untuk fase tertentu)
| Kebutuhan | Untuk fase | Catatan |
|---|---|---|
| Proyek Supabase produksi + `SUPABASE_URL`/`ANON_KEY`/`SERVICE_ROLE_KEY` | 1, 14 | dev saat ini pakai repository mock |
| Akun Midtrans (server key, client key, sandbox) | 8B | 8A bisa jalan tanpa ini |
| Nomor WhatsApp bisnis/CS + template pesan final | 12A, 16 | untuk tombol "Tanya kami" & kirim massal |
| Gateway WhatsApp (WA Business API / Fonnte / lain) | 16 | keputusan vendor |
| Akun Vercel + akses Domains API | 14, 18 | domain utama & vendor |
| Dompet/akun penyedia musik bebas royalti (Pixabay/Uppbeat) | 13B | lisensi komersial wajib |
| Akun Sentry (opsional) | 14 | monitoring |

### 6.2 Aset (tidak bisa saya karang)
| Aset | Dipakai di | Fase |
|---|---|---|
| 4–10 MP3 instrumental royalty-free (≤3 MB, 128 kbps) — lihat `docs/ASET-MUSIK.md` | pustaka musik, preview musik | 13B |
| Ilustrasi/gerbang layer terpisah untuk javanese-batik, bali-ornament, rose-garden, vintage-letter (amplop & segel) | tema | 10A–10B |
| Foto/ilustrasi hero 4 tema unggulan beranda | `/` | 12A |
| Hiasan floral/botanical untuk studio | 22 | 22B |
| Mockup/aset brand: logo, favicon, OG default, maskot asisten orisinal | seluruh situs | 12A/13C |
| Foto portofolio klien + **izin tertulis** | `/portofolio`, beranda | 12B |
| Teks testimoni nyata + nama/bulan | `/testimoni`, beranda | 12B |

### 6.3 Keputusan bisnis/teknis yang harus Anda tetapkan
1. **Harga & fitur final per paket** (tabel `plans`): Basic/Premium/Eksklusif/Luxury, harga coret,
   biaya admin, kuota tamu/galeri, add-on buku tamu. Ini mengunci gating semua fase lain.
2. **Batas trial**: 3 hari (docs/13) vs masa tenggang 30 hari — konfirmasi.
3. **Istilah peran**: DB memakai `reseller`, docs/17 memakai `vendor`. Pakai satu istilah
   (saran: UI "Vendor", DB tetap `reseller`).
4. **Level & diskon vendor**: angka di docs/17 hanya contoh — tetapkan Bronze/Silver/Gold/Platinum
   dan poin reward.
5. **Harga buku tamu** (Online/Device/All In) + harga Reveal Date + sewa perangkat.
6. **Target tema rilis pertama**: 37 template (adendum docs/12) — konfirmasi, karena ini fase
   terbesar (10A–10D ±12 sesi).
7. **Kebijakan musik pengguna**: form pernyataan tanggung jawab hak cipta saat unggah — setuju?
8. **Domain utama** yang dipakai (mis. `undanganku.id`) dan apakah domain vendor ikut sekarang (P1).
9. **Email transaksional** (Resend/SMTP) untuk aktivasi & kirim kata sandi klien vendor — pilih penyedia.
10. **Metode bayar dominan** (transfer manual dulu vs langsung Midtrans) menentukan 8A vs 8B lebih dulu.

---

## 7. Aturan kerja per fase (tidak berubah)
1. Baca `CLAUDE.md` + dokumen fase terkait (`docs/05`, `docs/10`, `docs/19` untuk tema).
2. Tampilkan rencana singkat: file dibuat/diubah + risiko, **tunggu persetujuan** bila fase > 2 sesi.
3. Kerjakan hanya lingkup fase. Jangan mencampur refactor lintas fase.
4. `pnpm lint && pnpm typecheck && pnpm test` (dan `pnpm test:e2e` untuk UI) harus lulus.
5. Cocokkan ke `docs/10-CHECKLIST-QA.md` bagian relevan + screenshot 390px untuk perubahan visual.
6. Commit `feat(scope): …` / `fix(scope): …`, perbarui `docs/PROGRESS.md`, lalu **berhenti**.

## 8. Langkah berikutnya
Fase 0–26C sudah selesai (hardening 24, optimasi LCP 24A/24B, rangkaian konversi 25A–25C,
beranda diferensiasi 26A–26C). Rekomendasi urutan selanjutnya: **8B** (Midtrans Snap + webhook),
lalu P2 (20A–20C, 27, 28) — semuanya menunggu keputusan bisnis/akun dari pemilik (§5.4, §6).
Alasannya: 8B menutup pembayaran otomatis, sedangkan 25A–25C adalah satu rangkaian konversi
klien pertama (detail tema → daftar tanpa password → kustomisasi demo) yang sebaiknya dikerjakan
berurutan sebelum menerima klien nyata.
Menunggu persetujuan Anda sebelum mengeksekusi fase mana pun.
