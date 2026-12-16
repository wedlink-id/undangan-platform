# Prompt OpenCode — dari awal sampai rilis

Salin satu blok per sesi, berurutan. Aturan tetap sudah ada di `AGENTS.md`, jadi prompt di sini tidak mengulangnya.

## Cara pakai

1. Di folder proyek, simpan kondisi sekarang:
   ```bash
   git add -A
   git commit -m "chore: simpan kondisi sebelum V2"
   git checkout -b v2
   ```
2. Salin isi paket ke akar proyek (`README.md` lama akan tergantikan; salinannya aman di commit tadi).
3. Jalankan `opencode`.
4. Untuk tiap fase: `/new` → mode **Plan** (tombol Tab) → tempel prompt → baca rencananya → pindah ke **Build** → ketik `Setuju, kerjakan.`
5. Selesai: lihat hasilnya sendiri di HP dan laptop, baru lanjut.

Pintasan: `/rencana 3` menyiapkan rencana Fase 3, `/cek` memeriksa hasil.

Pakai model terkuat yang Anda punya. Untuk menilai tampilan, pakai model yang bisa membaca gambar.

---

## Fase 0 — Audit (tanpa mengubah kode aplikasi)

```text
FASE 0: AUDIT.
Baca: docs/v2/PRD.md, docs/v2/SCOPE.md, docs/v2/DATABASE.md.

Jangan mengubah kode aplikasi. Buat docs/v2/AUDIT.md berisi:
1. Versi pustaka penting dari package.json (framework, animasi, UI, ikon, form, tes).
2. Daftar route yang ada dan komponen utamanya.
3. Cara tema bekerja sekarang: lokasi, bentuk data, daftar tema dan jumlah aset tiap tema.
4. Tabel, fungsi, dan RLS dari supabase/migrations, dipetakan ke skema sasaran di DATABASE.md
   (sama / beda nama / belum ada / berlebih).
5. Fitur yang berfungsi, setengah jadi, dan hanya tampilan.
6. Hasil pnpm lint, typecheck, test, build apa adanya.
7. Risiko terbesar untuk V2 dan usulan penyesuaian rencana.

Lalu rapikan dokumentasi: cek dulu dengan pencarian apakah ada kode/skrip yang membaca
berkas di docs/. Jika tidak, pindahkan docs/00-* s.d. 24-* dan TUGAS-AKTIF.md ke docs/_arsip/,
dan ganti isi CLAUDE.md dengan satu baris yang menunjuk ke AGENTS.md.

Selesai bila AUDIT.md lengkap dan tidak ada kode aplikasi yang berubah. Berhenti.
```

## Fase 1 — Perbaikan bug dari rekaman

```text
FASE 1: PERBAIKAN BUG.
Baca: docs/v2/PRD.md bagian 2, docs/v2/AUDIT.md.

Untuk tiap bug: reproduksi dulu, jelaskan penyebabnya, perbaiki, buat tes regresi.
1. /design/coba/minimal-mono error 500 MODULE_NOT_FOUND. Periksa apakah penyebabnya cache
   .next yang basi atau impor yang salah, jangan menebak.
2. Demo undangan: tombol "Atur tampilan" menutupi menu bawah dan teks sampul.
   Pindahkan ke sisi layar; tidak boleh menindih apa pun pada lebar 360, 390, 430, 1440.
3. Bagian galeri tanpa latar (judul gelap di atas latar gelap). Semua bagian undangan wajib
   punya latar solid sesuai tema. Periksa semua tema, bukan hanya Rose Garden.
4. Galeri contoh hanya satu kotak kosong: jika tidak ada foto, sembunyikan bagiannya.
5. RSVP di demo tanpa formulir: tampilkan formulir mode contoh yang tidak menyimpan data.
6. Transisi "Buka Undangan" melompat kembali ke sampul: rapikan urutan state.
7. Konten beranda yang tetap pudar bila animasi scroll tidak terpicu: konten harus terlihat
   secara bawaan.
8. Sembunyikan lewat feature flag semua menu/label fitur yang belum jadi (lihat SCOPE Rilis 1).

Jangan mendesain ulang di fase ini. Selesai bila delapan poin lolos dan ada tangkapan layar.
```

## Fase 2 — Database dan keamanan dasar

```text
FASE 2: DATABASE & KEAMANAN.
Baca: docs/v2/DATABASE.md, docs/v2/AUDIT.md.

1. Buat rencana migrasi TAMBAHAN dari skema yang ada ke skema sasaran. Tampilkan tabel
   perubahan dan dampaknya pada kode yang ada. Tunggu persetujuan saya.
2. Setelah disetujui: tulis migrasi, RLS, trigger, fungsi RPC, dan seed paket.
3. Isi data yang sudah ada dengan aman (backfill) sebelum menambah batasan NOT NULL.
4. Buat tipe TypeScript database dan lapisan akses data server.
5. Buat tes RLS sesuai daftar "Tes RLS wajib".

Uji hanya di database lokal atau proyek pengembangan. Jangan menyentuh produksi.
Selesai bila semua tes RLS lulus dan fitur lama masih jalan.
```

## Fase 3 — Sistem desain

```text
FASE 3: SISTEM DESAIN.
Baca: docs/v2/DESIGN-BRIEF.md bagian 2, 6, 9.

1. Pasang token warna, huruf (next/font), spasi, radius, bayangan, dan gerak.
2. Rapikan/buat komponen wajib pada brief, termasuk Loader bermerek, Skeleton, EmptyState,
   BottomSheet, PhoneFrame.
3. Buat halaman /dev/ui (hanya mode development) yang menampilkan semua komponen dan keadaannya.
4. Ganti pemakaian lama secara bertahap tanpa mengubah perilaku.

Selesai bila tidak ada teks < 12 px, target sentuh ≥ 44 px, kontras lolos.
```

## Fase 4 — Mesin tema

```text
FASE 4: MESIN TEMA.
Baca: docs/v2/DESIGN-BRIEF.md bagian 5-7, docs/v2/ASET.md, docs/v2/AUDIT.md.

1. Skema Zod untuk manifest tema (lihat ASET.md bagian 5) dan content undangan.
2. Komponen: ThemeProvider, Scene, ParallaxLayer, Particles, OpeningTransition
   (jenis: split-gate, curtain, batik-wipe, seal-break, mask-reveal, draw-door),
   SectionShell (latar wajib), BottomNav, MusicToggle, ThemeLoader.
3. Mode Hemat: reduced-motion, saveData, atau perangkat lemah.
4. Aset adegan berikutnya dimuat lebih dulu; video dan musik dimuat belakangan.
5. Skrip pnpm theme:check <slug>: gagal bila berkas wajib hilang atau melebihi batas.
6. Migrasikan tema lama ke mesin ini TANPA mengubah data undangan yang ada. Tema yang belum
   punya aset lengkap diberi status draft, tetapi undangan lama yang memakainya tetap tampil.

Selesai bila satu konten bisa dipindah antar tema tanpa hilang dan tes mesin tema lulus.
```

## Fase 5 — Tema percontohan: Rose Garden

> Sebelum fase ini: letakkan aset di `public/themes/rose-garden/` (lihat `ASET.md`).

```text
FASE 5: TEMA PERCONTOHAN ROSE GARDEN.
Baca: docs/v2/DESIGN-BRIEF.md bagian 5, 6, 7, 10, docs/v2/ASET.md.

Jalankan dulu pnpm theme:check rose-garden. Jika ada aset kurang, tuliskan daftarnya dan BERHENTI.

Bangun dengan urutan, ambil tangkapan layar tiap langkah:
1. Sampul berlapis (bg, mid, frame, partikel) + nama tamu + tombol Buka.
2. Koreografi pembuka gerbang bunga sesuai waktu di brief bagian 6.
3. Mempelai, acara, hitung mundur, peta.
4. Kisah, galeri (lightbox geser), RSVP, ucapan, hadiah, dress code, penutup.
5. Tiga varian warna.
6. Mode Hemat.

Ukur performa (Lighthouse mobile) dan laporkan angkanya apa adanya.
Selesai bila semua butir "Cek terima visual" lolos. Lalu berhenti dan minta penilaian saya.
Jangan mulai tema lain.
```

## Fase 6 — Lima tema lain (satu tema per sesi)

Ganti `[NAMA]` dan `[slug]`.

```text
FASE 6: TEMA [NAMA] ([slug]).
Baca: docs/v2/DESIGN-BRIEF.md bagian 7 dan 10, docs/v2/ASET.md, kode tema rose-garden.

Jalankan pnpm theme:check [slug]; bila aset kurang, daftar dan berhenti.
Pakai mutu dan struktur rose-garden sebagai standar minimum, TETAPI komposisi sampul,
transisi pembuka, bingkai, dan susunan bagian harus khas konsep tema ini pada brief.
Dilarang sekadar mengganti warna.
Ikuti palet, font, gerak khas, dan varian pada tabel. Sediakan data contoh yang wajar.
Selesai bila cek terima visual lolos dan theme:check lulus.
```

## Fase 7 — Demo dan tampilan desktop

```text
FASE 7: DEMO & DESKTOP.
Baca: DESIGN-BRIEF bagian 5, USER-FLOW bagian 2.

1. Desktop ≥1024px: panel seni penuh di kiri (desk.webp), undangan 430px di kanan.
2. Demo /design/coba/[slug]: CTA "Buat undangan dengan tema ini" (bisa ditutup),
   pemilih warna di sisi, pengaturan tampilan dalam panel samping, nama dari query
   (disanitasi) terpasang di sampul.
3. Loader bertema dengan progres nyata dan batas waktu 4 detik.
4. Demo memakai komponen yang sama persis dengan undangan asli.

Selesai bila demo tiap tema terbit lolos di 390 dan 1440 tanpa area polos.
```

## Fase 8 — Beranda

```text
FASE 8: BERANDA.
Baca: DESIGN-BRIEF bagian 1-3, PRD F-01 dan F-05.

Bangun ulang "/" mengikuti urutan bagian di brief. Ponsel di hero menampilkan tema asli
(poster dulu, gerak setelah interaktif). "Coba dengan nama kalian" langsung mengubah ponsel
dan membawa nama ke demo serta formulir buat.
Hanya tampilkan fitur yang benar-benar berfungsi. Tanpa angka atau testimoni karangan.
Selesai bila LCP < 2,5 dtk pada profil mobile dan CTA terlihat tanpa scroll di 390x844.
```

## Fase 9 — Katalog

```text
FASE 9: KATALOG.
Baca: DESIGN-BRIEF bagian 4, PRD F-02 s.d. F-04.

1. Kartu memakai tangkapan layar asli tema (buat skrip Playwright untuk menghasilkan card.webp).
2. Filter menempel; hasil filter tersimpan di URL.
3. Baris kategori hanya bila ≥4 tema; kurang dari 12 tema pakai grid.
4. Modal pratinjau cepat (bottom sheet di HP), bisa ditutup dengan Esc, fokus terkunci.
5. Keadaan kosong dengan tombol reset filter.
Selesai bila tidak ada kartu tertindih banner dan navigasi keyboard berjalan.
```

## Fase 10 — Buat instan

```text
FASE 10: BUAT INSTAN.
Baca: USER-FLOW bagian 2, PRD F-10 dan F-11.

Di /configuration/new: pratinjau tema di kiri, formulir di kanan (dua nama, tanggal opsional,
email). Masuk lewat tautan email Supabase. Isian tidak hilang saat menunggu email.
Buat slug unik (hindari nama route), status trial 3 hari.
Tangani semua keadaan khusus di USER-FLOW. Pengguna lama dengan password tetap bisa masuk.
Tes e2e: dari demo sampai editor terbuka.
```

## Fase 11 — Editor

```text
FASE 11: EDITOR.
Baca: DESIGN-BRIEF bagian 8, USER-FLOW bagian 3, PRD F-12 s.d. F-16.

1. Ringkasan: angka, daftar kelengkapan, tombol Sebarkan.
2. Formulir per bagian dengan simpan otomatis dan pengunci versi (content_version).
3. Pratinjau langsung memakai komponen undangan asli.
4. Unggah foto: kompres di klien, validasi tipe/ukuran di server, atur titik fokus.
5. Ganti tema/varian, pilih musik, terbitkan.
6. HP: tab Edit/Lihat.
Selesai bila saya bisa membuat undangan lengkap hanya dari HP. Tambahkan tes e2e.
```

## Fase 12 — Tamu dan WhatsApp

```text
FASE 12: TAMU.
Baca: USER-FLOW bagian 4, PRD F-30 s.d. F-32, DATABASE (guests).

Daftar tamu dengan cari, filter status, grup, tambah banyak sekaligus (tempel baris nama),
templat pesan dengan {nama} dan {link}, tombol wa.me (normalisasi 08.. menjadi 628..),
tandai terkirim, status dibuka dan RSVP. Tampilkan sisa kuota paket.
Pastikan log_open tidak dipanggil oleh bot pratinjau tautan (panggil setelah "Buka Undangan").
```

## Fase 13 — RSVP, ucapan, hadiah

```text
FASE 13: INTERAKSI TAMU.
Baca: USER-FLOW bagian 5, PRD F-20 s.d. F-26.

RSVP, ucapan (paginasi), konfirmasi hadiah, salin nomor, QRIS, simpan kalender (.ics dan
Google), peta. Semua lewat fungsi RPC dengan validasi server dan pembatasan laju per IP.
Tampilkan semua keadaan pada tabel USER-FLOW. Pemilik bisa menyembunyikan ucapan.
Tes e2e alur tamu lengkap.
```

## Fase 14 — Paket, pembayaran, admin

> Siapkan nomor rekening dan WhatsApp admin.

```text
FASE 14: PAKET & ADMIN.
Baca: PRD bagian 7 dan 5.5, USER-FLOW bagian 6-7, DATABASE (orders).

1. Halaman harga membaca tabel packages.
2. Order transfer manual, unggah bukti privat, status jelas.
3. Hanya tawarkan paket yang mendukung tema terpilih.
4. Admin: antrean verifikasi (verify_order), kelola tema (terbit hanya bila theme:check lulus).
5. Tegakkan batas fitur per paket di server, bukan hanya menyembunyikan tombol.
Payment gateway jangan dikerjakan (Rilis 2). Tes akses admin vs pengguna biasa.
```

## Fase 15 — Performa, aksesibilitas, SEO

```text
FASE 15: MUTU.
Baca: PRD bagian 8.

Ukur dulu, tampilkan tabel sebelum-sesudah untuk /, /design, demo tiap tema, undangan.
Optimalkan gambar, huruf, pemecahan kode, cache. Periksa keyboard, fokus, label, kontras,
reduced-motion. SEO untuk halaman publik; undangan noindex tetapi punya gambar pratinjau
WhatsApp yang bagus. Uji throttling 4G dan CPU 4x. Angka yang tidak tercapai laporkan jujur.
```

## Fase 16 — Keamanan dan QA akhir

```text
FASE 16: KEAMANAN & QA.
Baca: DATABASE (Aturan akses, Storage, Tes RLS), PRD seluruhnya.

1. Audit: RLS tiap tabel, hak fungsi, kebijakan storage, kebocoran service_role ke klien,
   validasi server, XSS, open redirect, batas unggah, pembatasan laju.
2. Uji e2e: pengunjung→buat→edit→tamu→RSVP→bayar→verifikasi.
3. Buat docs/v2/QA.md: tiap ID fitur P0 di PRD → lulus/gagal beserta bukti.
Jangan menandai lulus tanpa benar-benar menguji. Perbaiki yang kritis, daftar sisanya.
```

## Fase 17 — Deploy

```text
FASE 17: DEPLOY.
Buat docs/v2/DEPLOY.md: variabel lingkungan (nama saja), urutan migrasi produksi,
cadangan dan cara rollback, pengaturan Auth (URL redirect, email), storage, domain, pemantauan error.
Pandu saya langkah demi langkah. Jangan menjalankan perintah yang mengubah produksi
tanpa persetujuan saya untuk tiap perintah.
```

---

## Setelah rilis 1

```text
RILIS 2, fitur: [sebutkan satu, mis. impor Excel].
Baca: SCOPE, PRD (ID terkait), AUDIT. Tulis rencana dan kriteria terima dulu, tunggu setuju,
lalu kerjakan hanya fitur itu dengan tes.
```

Buku tamu (rilis 3): pakai pola yang sama, acuan USER-FLOW bagian 9 dan tabel `checkins`.

---

## Prompt bantuan

**Tampilan kurang bagus** (lampirkan tangkapan layar):
```text
Ini hasil sekarang (gambar 1) dan acuan rasa (gambar 2). Jangan tiru desain gambar 2; bandingkan
mutunya: kedalaman lapisan, hierarki huruf, ruang, warna, gerak. Sebutkan 5 kekurangan terbesar
menurut DESIGN-BRIEF, urut dari yang paling terlihat. Tunggu saya memilih sebelum mengubah.
Bila penyebabnya aset, katakan aset apa yang harus saya ganti.
```

**Ada error:**
```text
Ini error dan langkah memunculkannya: [tempel]. Reproduksi, cari akar masalah, jelaskan,
baru perbaiki dengan perubahan sekecil mungkin dan tes regresi.
```

**AI mulai melenceng:**
```text
Berhenti. Baca ulang AGENTS.md dan prompt fase ini. Sebutkan perubahan di luar lingkup,
lalu batalkan yang tidak diminta.
```

**Sesi terlalu panjang:**
```text
Tulis ke docs/v2/PROGRES.md apa yang selesai, apa yang tersisa, dan keputusan penting,
supaya sesi baru bisa melanjutkan.
```

**Sebelum lanjut fase** (sesi baru, mode Plan):
```text
Periksa hasil Fase [N] terhadap kriteria selesainya di PROMPT-OPENCODE.md. Jalankan pengujiannya.
Laporkan yang belum terpenuhi dengan bukti. Jangan mengubah kode.
```
