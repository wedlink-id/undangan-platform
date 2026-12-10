# 22 — Beranda Premium & Fitur Pembeda ("Lebih Baik dari Referensi")

Melengkapi docs/14. Semua visual, teks, dan angka ORISINAL dan NYATA.

## 1. Hero yang hidup
- **Kiri**: judul besar serif dengan kata kunci script berwarna aksen, subjudul, 2 CTA (Buat undangan / Lihat desain), dan teks kecil "Coba semua tema gratis 3 hari".
- **Kanan (desktop)**: bingkai HP besar berisi **pratinjau tema sungguhan** yang berganti otomatis tiap 6 detik (fade antar tema), dimuat malas setelah LCP, dengan fallback gambar mockup tajam.
- **Demo interaktif "Coba dengan nama kalian"**: dua kolom input (nama mempelai) di bawah hero; ketikan langsung mengubah nama di pratinjau HP. Tombol "Lanjutkan dengan desain ini" membawa nama ke `/design/buat/[slug]`. (Memakai infrastruktur live preview yang sudah ada.)
- **Mobile**: HP pratinjau di bawah teks, satu tema statis agar ringan.
- **Foto pasangan** (jika dipakai): hanya foto berlisensi komersial atau milik sendiri dengan izin; tidak memakai foto referensi.
- **Tiga pilar bernomor** (Undangan · Buku Tamu · Add-on) dengan garis progres otomatis dan tautan ke tiap halaman.
- **Angka bukti sosial** (kartu kaca di sudut): hanya tampil bila ≥ 100 data nyata; sebelum itu tampilkan "N tema siap pakai" dari katalog.

## 2. Section tambahan di luar 14 section docs/14
| Section | Isi |
|---|---|
| **Temukan tema** (kuis 3 pertanyaan) | gaya (adat/modern/floral/…), suasana (mewah/hangat/minimalis), warna favorit → menampilkan 3–6 tema cocok + tautan filter |
| **Bandingkan tema** | pilih sampai 3 tema di katalog → tampilan berdampingan (mockup, paket, fitur, varian) |
| **Favorit** | ikon hati di kartu tema, tersimpan di localStorage (try/catch) lalu dibawa saat daftar |
| **Kalkulator biaya** | pilih paket + add-on (buku tamu, reveal date, domain) → total transparan, termasuk biaya admin bayar otomatis |
| **Proses 4 langkah** | pilih desain → isi data → bagikan → pantau; dengan animasi garis tumbuh |
| **Jaminan** | aktif selamanya, bisa diedit, data bisa dihapus atas permintaan, bantuan WhatsApp |
| **Untuk vendor** | cuplikan kalkulator keuntungan + tombol daftar vendor |

## 3. Perilaku & kinerja
- Navbar mengambang dengan tautan jangkar (Desain, Studio, Tamu) + halaman (Beranda, Desain, Buku Tamu, Harga, Vendor, Produk lain ▾) dan CTA tetap terlihat di HP.
- Scroll-margin pada semua anchor; latar blur tipis pada navbar.
- Animasi reveal/parallax halus (transform/opacity), frame-sequence opsional untuk hero (maks 60 frame WebP ≤ 40KB, dimuat bertahap, dinonaktifkan di HP lemah dan saat reduced-motion).
- Toast bukti sosial hanya dari aktivitas nyata (disamarkan, mis. "Ar** & Nu** membagikan undangan"), diberi opsi matikan, tidak muncul di halaman checkout.
- Target: LCP < 2.5s, CLS < 0.1, Lighthouse mobile ≥ 90.

## 4. Pedoman visual (orisinal)
- Palet: krem hangat #fffcfc, aksen merah-pink #e11d48 → #fb7185, teks #2a1f23, netral hangat.
- Tipografi: judul serif (Cormorant/Playfair) + script untuk kata kunci; isi Inter/DM Sans.
- Ilustrasi sudut (mawar, wisteria, melati) dibuat sendiri/dilisensi; ornamen prosedural dari generator kita.
- Fotografi: pasangan Indonesia, nuansa hangat, 3–4 foto utama (berlisensi). Direktori `public/brand/` + `docs/ASET-BRAND.md` mendaftar aset yang harus disiapkan (logo, monogram, hero, ornamen sudut, OG default).

## 5. Kriteria selesai
- [ ] Hero interaktif berfungsi (nama berubah di pratinjau) di desktop; versi ringan di HP.
- [x] Kuis tema, bandingkan, favorit berjalan dan teruji (Fase 26B).
- [ ] Kalkulator biaya berjalan dan teruji (Fase 26C).
- [ ] Semua angka/testimoni/portofolio nyata atau disembunyikan.
- [ ] Lighthouse mobile ≥ 90 pada beranda.
