# 09 — Prompt Siap Pakai (untuk Claude Code)

Cara pakai: buka proyek di Claude Code, pastikan `CLAUDE.md` & folder `docs/` ada, lalu tempel prompt **satu per satu berurutan**. Tunggu hasil lolos sebelum lanjut.

---
## FASE 0 — Setup
```
Baca CLAUDE.md dan semua file di docs/. Lalu inisialisasi proyek sesuai docs/02-TECH-STACK.md dan docs/04-STRUKTUR-FOLDER.md:
- Next.js 15 App Router + TypeScript strict + Tailwind 4 + pnpm
- shadcn/ui, Framer Motion, GSAP, Lenis, Zod, React Hook Form, Zustand, TanStack Query
- ESLint, Prettier, Husky, Vitest, Playwright
- buat struktur folder lengkap (folder kosong beri .gitkeep), .env.example, README singkat
Tampilkan rencana dulu, lalu kerjakan. Akhiri dengan pnpm lint && pnpm typecheck.
```

## FASE 1 — Database & Auth
```
Implementasikan skema database di docs/04-STRUKTUR-FOLDER.md sebagai migrasi Supabase (supabase/migrations). Tambahkan:
- RLS lengkap sesuai bagian "RLS ringkas"
- RPC public_invitation(slug) dan get_guest_by_code(invitation_id, code)
- seed.sql: 1 super_admin, 1 reseller, 1 client, 1 undangan contoh (Laras & Bima) dengan 10 tamu
- Supabase Auth (email+password, Google), middleware proteksi route dashboard/admin berdasarkan peran
- generate tipe TypeScript dan zod schema untuk content JSON (docs/05)
Tulis unit test untuk zod schema.
```

## FASE 2 — Inti sistem tema
```
Bangun themes/_core sesuai kontrak di docs/04 (ThemeManifest, ThemeTokens, SectionProps):
1. registry.ts dengan lazy import tema
2. ThemeRenderer: ambil invitation, muat tema via dynamic import, injeksi CSS variables dari tokens + invitation.design, render section sesuai section_order & section_visible, fallback ke _shared jika section tidak ada
3. Hook motion di themes/_core/motion (useReveal, useParallax, useScrollLock, usePageVisibility, Particles, LottieOrnament) sesuai docs/06
4. Mode preview (isPreview) yang menonaktifkan submit nyata
5. Dua tema awal sebagai bukti ganti tema: "minimal-mono" dan "rose-garden" (aset placeholder dulu)
Tes: ganti theme_slug pada undangan contoh → konten tetap, tampilan berubah.
```

## FASE 3 — Section generik (_shared)
```
Implementasikan semua 16 section di themes/_shared sesuai docs/05-SECTIONS.md dengan gaya netral yang membaca CSS variables. Pastikan: Cover dengan nama tamu & tombol Buka Undangan (memulai musik), Countdown, Events + Simpan ke Kalender (.ics & Google), Location, Gallery + Lightbox, RSVP (Zod + server action + rate limit Upstash), Wishes (pagination, moderasi), Gift (salin rekening), MusicFab, language switch ID/EN. Semua responsif 360–430px dan menghormati prefers-reduced-motion. Tulis test Playwright untuk alur RSVP dan ucapan.
```

## FASE 4 — Halaman publik & link personal
```
Buat route /[slug] dan /[slug]/[guestCode]:
- ISR/SSR, ambil via RPC, 404 elegan jika slug tidak ada, kode tamu salah → undangan umum
- generateMetadata: title "The Wedding of {A} & {B}", OG image dinamis via /api/og (nama + tanggal + foto)
- catat opened_at/open_count lewat server action non-blocking
- dukung ?to=Nama sebagai fallback
- desktop: tampil sebagai frame HP di tengah dengan latar blur
Optimasi: next/image, font preload hanya cover, lazy chunk tema.
```

## FASE 5 — Dashboard
```
Bangun dashboard di app/(dashboard)/configuration/[inv] meniru layout referensi (docs/01 bagian "Temuan"):
- Sidebar: Dasbor, Tampilan, Tamu, Pengaturan, Ekstra, Bantuan
- Dasbor: kartu sambutan + link undangan (salin/buka) + Bagikan + Ganti desain; banner status trial/aktif + tombol Aktifkan; progress "Persiapan undangan n/3"; kartu statistik (Konfirmasi hadir, Doa & ucapan, Buku tamu, Hadiah); kartu Versi undangan
- Panel kanan: live preview (iframe + postMessage, update real-time saat mengetik, debounce 150ms) dengan toggle HP/laptop
- Form per section memakai React Hook Form + Zod, autosave (debounce) + indikator "Tersimpan"
- Tampilan: pilih tema (grid katalog + filter), ganti warna/font, urutan & visibilitas section (drag & drop dengan dnd-kit), upload musik
- Pengaturan: slug (cek ketersediaan), bahasa, domain
Gating fitur per paket sesuai docs/01 (tampilkan ikon kunci + CTA upgrade).
```

## FASE 6 — Manajemen tamu
```
Implementasikan fitur Tamu lengkap (docs/05 bagian "Manajemen tamu"):
tabel dengan search/filter/sort/paginasi, tambah/edit/hapus, grup, impor CSV/XLSX (papaparse/xlsx, preview + validasi + deteksi duplikat), generate kode unik (8 char; Luxury: slug nama), salin link, tombol Kirim WhatsApp dengan template di docs/08 (editable), aksi massal, export CSV, status (belum dibuka / dibuka / RSVP). Uji dengan 1000 tamu — tabel harus tetap lancar (virtualisasi).
```

## FASE 7 — Katalog & demo tema
```
Buat halaman /design (katalog) meniru referensi: hero tema unggulan, grid kartu (sampul, badge, judul, deskripsi, tombol "Coba langsung" ke /design/coba/[slug] dan "Info desain"), filter kategori/gaya/warna/paket, bagian "Desain custom" dengan tombol WhatsApp. Halaman demo memuat data contoh Laras & Bima dan banner "Gunakan desain ini" → buat undangan dengan tema tersebut.
```

---

> **PENOMORAN BARU (sejak Fase 7 selesai).** Penomoran fase mengikuti `docs/ROADMAP.md`, bukan
> lagi skema lama (dulu Fase 8 = tema premium, 9 = pembayaran, 10 = admin, 11 = lanjutan,
> 12 = hardening). Urutan kerja resmi:
> **7x → 8A → 9 → 10A → 10B → 10C → 10D → 11 → 12A → 13A → 13B → 14** (P0, bisa dijual),
> lalu P1 (**8B, 12B, 12C, 13C, 15, 16, 17, 18, 19**) dan P2 (**20A–20C, 21, 22A–22C, 23**),
> ditutup **24** (hardening). Fase 0–7 dan 7x sudah selesai.
>
> Aturan tiap fase tetap: rencana singkat → kode → `pnpm lint && pnpm typecheck && pnpm test`
> (+`pnpm test:e2e` dan `pnpm build` bila menyentuh UI/rute) → update `docs/PROGRESS.md` → commit
> `feat(scope): …` → berhenti. Rujukan wajib untuk tema: **`docs/19-SPEK-TEMPLATE-PER-KELUARGA.md`**.

## FASE 7x — Sinkronisasi dokumen (SELESAI)
```
Sinkronkan docs/09-PROMPTS.md dengan penomoran fase di docs/ROADMAP.md, tambahkan prompt siap
pakai untuk Fase 8A, 9, 10A–10D, 11, 12A, 13A–13B, 14, dan catat di CLAUDE.md bahwa docs/19
adalah storyboard wajib tiap tema. Tidak ada perubahan kode.
```

## FASE 8A — Aktivasi & pembayaran manual + approval admin (P0)
```
Implementasikan aktivasi undangan dengan transfer manual sesuai docs/ROADMAP.md Fase 8A:
- Migrasi Supabase: tabel `orders` (invitation_id, owner_id, tier, amount, admin_fee, status
  pending/pending_review/approved/rejected, kind `baru`/`upgrade`, previous_tier, base_amount,
  note, reviewed_by, reviewed_at) dan `payment_proofs` (order_id, file_url, mime, size, uploaded_at).
  Aktifkan RLS: pemilik melihat order-nya sendiri, super_admin melihat semua, client tidak bisa
  menulis status. Tambah index + trigger updated_at.
- Repository `orders` (mock + supabase) mengikuti pola `lib/repositories` yang sudah ada.
- Halaman `/configuration/[inv]/activate`: pilih paket (harga & fitur dari tabel `plans`),
  ringkasan biaya admin, instruksi transfer tetap, unggah bukti (adapter storage yang ada:
  JPG/PNG/PDF maks 5 MB, hapus EXIF untuk gambar), tombol kirim → status pending_review.
- Naik paket: hitung selisih (harga baru − harga paket aktif), slug tidak berubah, riwayat
  order tampil di halaman yang sama.
- `/admin/pesanan`: daftar order + bukti, filter status, aksi Setujui / Tolak (alasan wajib),
  tombol Aktifkan. Approve mengubah invitation.status → active, activated_at, plan final,
  trial_ends_at dikosongkan; aksi idempoten (approve/ reject dua kali tidak berefek ganda).
- Sambungkan tombol "Aktifkan" di banner status Dasbor ke halaman ini.
- Semua validasi (kepemilikan undangan, transisi status, nominal, izin admin) di SERVER action,
  bukan hanya UI. Gating fitur tetap dari `lib/plans/gating.ts` memakai paket aktif.
- Tes wajib: unit (transisi status, hitung selisih, idempotensi, validasi Zod) + e2e
  (pilih paket → unggah bukti → admin setujui → status AKTIF, dan client A tidak bisa melihat
  order client B).
```

## FASE 8B — Midtrans Snap + webhook (P1)
```
Tambahkan pembayaran otomatis Midtrans Snap di atas alur 8A: pembuatan transaksi dari order yang
sama, biaya admin Rp5.500 dari konfigurasi, `POST /api/webhooks/midtrans` dengan verifikasi
signature (SHA512 order_id+status_code+gross_amount+server_key), idempoten, update order → paid dan
undangan → active, log transaksi, serta rekonsiliasi manual dari /admin/pesanan.
```

## FASE 9 — Pondasi katalog fleksibel (P0)
```
Kerjakan docs/ROADMAP.md Fase 9 + docs/12 §3 (Tema Keluarga + Varian):
- Perluas ThemeManifest: family, colorways[{id,name,swatches,tokens}], layouts per SectionKey,
  tags, releasedAt, flexible, eventTypes, mockups[{colorwayId,images}].
- Perluas invitation.design: colorwayId, layouts (Zod, backward compatible untuk data lama).
- Migrasi tabel themes: family, tags text[], released_at, flexible, event_types text[],
  usage_count_30d int.
- ThemeRenderer menerapkan colorway + preset tata letak. WAJIB: ganti tema/varian/tata letak
  tidak mengubah content apa pun (tulis tes regresi).
- Ornamen prosedural di themes/_shared/ornaments (SVG parametrik dari token, docs/19 §A).
- themes/_template/ sebagai kerangka keluarga baru.
- Skrip `pnpm themes:check` (kontras WCAG tiap varian, kelengkapan aset, budget bundle,
  aturan berbeda ≥4 dari 5 atribut docs/19 §B) dan `pnpm themes:mockups` (Playwright 390×844,
  3 screenshot → public/themes/{slug}/mockups/{varian}.webp ≤60KB).
```

## FASE 10A / 10B / 10C — Produksi keluarga tema (P0)
```
Buat keluarga tema "{slug}" sesuai docs/19 (storyboard lengkap: cover, opening, hero, preset
tata letak A/B tiap section, gerak khas, intensitas, budget chunk) dan docs/12 (varian warna):
- manifest.ts (family, colorways, layouts, tags, releasedAt, flexible, eventTypes, mockups),
  tokens per colorway, sections/*.tsx, Opening khas, Decor/ornamen.
- Palet & font persis seperti docs/19; opening bertipe "{opening}".
- Aset: pakai ornamen prosedural dulu; daftar aset asli yang perlu saya sediakan.
- Jalankan `pnpm themes:check` + `pnpm themes:mockups`, screenshot Playwright 390px.
Checklist: docs/19 §A + docs/10 bagian B. Satu keluarga = satu commit.
```
| Fase | Keluarga |
|---|---|
| 10A | `vintage-letter` (envelope), `islami-geometric` (door arabesque), `javanese-batik` (door gebyok) |
| 10B | `bali-ornament` (gate candi bentar), `royal-gold` (curtain), `dark-moody` (spotlight/fade) |
| 10C | `korean-polaroid` (polaroid drop), `starry-night` (scroll/fade), `beach-sunset` (fade + ombak), `rustic-wood` (scroll) |

## FASE 10D — Retrofit varian & mockup 37 template (P0)
```
Ubah minimal-mono, rose-garden, dan burgundy-vintage menjadi keluarga ber-varian (4/4/4 colorway,
2 preset tata letak) tanpa merusak undangan yang sudah memakai tema itu (uji regresi render).
Generate mockup seluruh 37 template ke public/themes/**, lalu ganti kartu gradien di katalog
menjadi mockup asli (WebP ≤60KB, lazy loading, tanpa CLS).
```

## FASE 11 — Katalog publik lengkap (P0)
```
Lengkapi /design sesuai docs/12 §2: tab Pernikahan/Acara lain, pencarian nama/tag/warna/deskripsi,
chip filter multi-pilih dengan URL state (?gaya=&paket=&q=), baris Top 10 (dari usage_count_30d),
baris Baru rilis (released_at ≤30 hari), baris per kategori + baris Desain Luxury, carousel
scroll-snap dengan tombol panah, kartu dengan titik warna varian yang mengganti mockup, halaman
/design/[slug] (galeri, deskripsi, varian, daftar fitur, Coba langsung, Buat undangan), banner
melayang konsultasi custom (bisa ditutup & diingat), tombol WhatsApp, skeleton + lazy per baris.
Hasil kosong harus menampilkan saran. Lighthouse mobile ≥85.
```

## FASE 12A — Website marketing inti (P0)
```
Bangun website marketing sesuai docs/14 §1–3 §6: navbar mengambang (Logo · Beranda · Desain ·
Buku Tamu · Harga · Vendor · Produk lain · Masuk · Buat undangan), beranda 14 section urut dokumen
(hero + 3 pilar, angka bukti sosial dari data nyata, marquee portofolio, slider undangan nyata,
katalog unggulan + strip nama tema, sebar ke tamu, dasbor 9 poin, buku tamu 5 langkah, 4 kartu
harga, testimoni, lebih dari undangan, FAQ, CTA + footer), dan /pricelist lengkap (3 produk,
4 paket, modal semua fitur, tabel perbandingan dari docs/13, ketentuan, FAQ).
Copywriting orisinal, krem #fffcfc + aksen #e11d48, hormati prefers-reduced-motion, LCP <2.5s.
```

## FASE 12B — Halaman pendukung marketing (P1)
```
Tambah /portofolio (+ /portofolio/preview/[kode]), /testimoni (form ulasan + moderasi admin),
/buku-tamu-digital, /vendor (termasuk kalkulator keuntungan dari konfigurasi), /reveal-date,
/syarat, /privasi, /kontak, dan /register?as=vendor. Hanya tampilkan portofolio/testimoni yang
punya izin dan data nyata.
```

## FASE 12C — SEO & analitik (P1)
```
Tambahkan sitemap.ts, robots.ts (undangan pribadi noindex), JSON-LD Organization + Product/Offer +
FAQPage + BreadcrumbList, OG image per halaman, metadata per halaman, event konversi (klik Buat
undangan, daftar, aktivasi) dan landing per kategori tema.
```

## FASE 13A — Dashboard: kerangka global (P0)
```
Ubah kerangka dashboard sesuai docs/15 §1: header mengambang (kembali, ikon + nama + badge
TRIAL/AKTIF/DRAF, tombol Versi, Riwayat/Catatan, Bagikan), sidebar ikon + cincin progres
"Persiapan n/3" + tombol Aktifkan, panel sub-menu kolom kedua untuk Tampilan/Pengaturan/Ekstra,
panel kerja dengan bilah bawah (nama bagian + Simpan + status simpan), preview kanan mengikuti form
yang dibuka, URL state /configuration/{id}?menu=theme&form=preset, dan bottom tab bar di mobile.
```

## FASE 13B — Dashboard: isi menu (P0)
```
Isi menu dashboard sesuai docs/15 §2–7: Dasbor (feed kabar tamu + grafik kunjungan 7/30 hari),
Tamu menjadi 9 kartu dengan sub-halaman (Daftar tamu, Private, Versi, Kehadiran, Buku tamu,
Meja & Menu, Hadiah, Ucapan, Disposable camera) + badge paket, Pengaturan dibagi Latar musik /
Bahasa / Lainnya (termasuk disclaimer hak cipta musik dan riwayat & cadangan), Ekstra (Reveal Date,
Custom domain, Filter IG, Affiliate), Bantuan (FAQ cari, panduan, ulang tur, WA, lapor bug), dan
Tampilan "Kustom lanjutan" (override token aman, reset, ekspor/impor JSON) + background per section.
```

## FASE 13C — Tur, asisten, undo/redo (P1)
```
Tambahkan tur onboarding bertahap (Lanjut/Cukup, sekali per fitur, bisa diulang dari Bantuan),
maskot asisten orisinal dengan tombol "Diam dulu", undo/redo ≥20 langkah untuk aksi desain, status
simpan konsisten, dan banner konflik updated_at. Audit aksesibilitas: keyboard, kontras AA, tap ≥44px.
```

## FASE 14 — Admin panel + rilis produksi (P0)
```
Lengkapi /admin: CRUD tema (publish, tier, badge, urutan, unggah mockup, statistik pemakaian),
kelola plans & harga, pesanan + approval bukti bayar, user/reseller, semua undangan, kata terlarang,
serta "Duplikat undangan" dan "Pindahkan kepemilikan ke client". Reseller hanya melihat miliknya.
Lalu jalankan docs/11-DEPLOY.md: env produksi Supabase, seed plans final, Sentry, deploy Vercel,
domain utama, backup & monitoring.
```

## FASE 15–24 — Ringkas (lihat docs/ROADMAP.md §3 untuk detail)
| Fase | Prompt inti |
|---|---|
| 15 | Vendor/reseller dasar: tabel vendors + RLS, daftar `?as=vendor`, slug usaha permanen, buat undangan klien, harga jual, "Presented by {Vendor}" di penutup. UI sebut **Vendor**, DB tetap `reseller`. |
| 16 | Kirim WA massal + jadwal + pengingat, tamu private, kunci desain vendor, versi per kelompok tamu lengkap. |
| 17 | Bilingual ID/EN penuh: terjemah otomatis + edit per field, EN per section, i18n UI 100%. |
| 18 | Domain kustom via Vercel Domains API: DNS, verifikasi, SSL, biaya per paket, fallback domain utama. |
| 19 | Vendor lanjutan: level, diskon, poin, bundel kuota, kalkulator keuntungan, etalase + domain vendor. |
| 20A–20C | Buku tamu hari H (docs/18): PWA usher + PIN, QR/tiket, check-in offline, layar sapa, souvenir, meja & menu, hadiah, laporan, disposable camera. |
| 21 | Reveal Date: template video, render di worker (Remotion/ffmpeg + job queue), watermark gratis, MP4 1080×1920. |
| 22A–22C | Studio drag & drop (docs/16 S1–S4): kanvas, layer, aset, widget, animasi, undo/redo, kolaborasi, ekspor gambar. |
| 23 | Live streaming, cover video, undangan versi gambar, filter Instagram, affiliate, event_type. |
| 24 | Hardening: docs/10-CHECKLIST-QA.md penuh, Lighthouse, a11y, RLS lintas tenant, rate limit, Sentry. |

Email transaksional memakai **Resend** (adapter dengan mock sementara) sesuai keputusan pemilik proyek.
Pembayaran otomatis (Midtrans) menyusul di 8B; 8A memakai transfer manual + approval admin.

---
## PROMPT BANTU

### Debug/perbaikan
```
Bug: {deskripsi + langkah reproduksi}. Cari akar masalah dulu (jangan langsung tambal), jelaskan, perbaiki minimal, tambahkan test regresi.
```
### Review performa tema
```
Audit tema {slug}: ukur bundle, LCP/CLS, jumlah layer animasi, fps dengan CPU throttle 4×. Berikan daftar perbaikan berprioritas dan terapkan yang aman.
```
### Menulis Love Story dengan AI (fitur di editor)
```
Kamu penulis undangan pernikahan Indonesia. Tulis {n} bagian love story hangat, sopan, singkat (2–3 kalimat per bagian) dari data: nama {A} & {B}, bertemu {tahun/cara}, momen penting {…}, gaya {islami/umum/lucu}. Keluaran JSON [{"date":"","title":"","text":""}]. Jangan mengarang fakta di luar data.
```
### Aset ilustrasi (generator gambar)
```
Ilustrasi pintu gerbang candi Jawa berukir kayu jati dari depan, simetris, gaya digital painting hangat, detail ukiran emas, kabut lembut, bunga melati & anggrek di bawah, latar transparan terpisah per layer (pintu kiri, pintu kanan, latar candi), portrait 9:16, tanpa teks, tanpa orang, resolusi tinggi
```
```
Amplop vintage warna burgundy dengan segel lilin emas, renda halus, tekstur kertas, foto-foto hitam putih tersebar, tampak atas, flat lay, 9:16, tanpa teks
```
```
Taman rumah kaca gaya cat air (watercolor), air mancur, bunga hydrangea & mawar, pastel lembut, tanpa orang, 9:16, ruang kosong di tengah untuk teks
```
Selalu minta **layer terpisah / latar transparan** agar bisa di-parallax.

### Prompt "tema baru cepat" (variasi warna tanpa ngoding)
```
Buat varian colorway untuk keluarga tema {family} sesuai docs/12 §3 dan docs/19: tambahkan ke
manifest.colorways (id, nama, swatches, tokens) dan pastikan `pnpm themes:check` lulus
(kontras teks ≥4.5:1 tiap varian, bundle ≤ budget) lalu jalankan `pnpm themes:mockups`.
Konten undangan tidak boleh berubah saat varian ditukar.
```
