# 21 — Halaman Detail Tema, Demo Berpanel Opsi, & Onboarding Tanpa Hambatan

## 1. Halaman detail tema `/design/[slug]`
Tujuan: meyakinkan dan langsung mengonversi. Susunan:
1. **Breadcrumb** Katalog desain › Nama tema. Badge tier (Eksklusif/Luxury).
2. **Judul** + deretan avatar mini pasangan yang memakai (hanya bila ada izin) + teks "Dipakai **N** undangan" (angka nyata dari DB, sembunyikan bila < 5).
3. **Galeri mockup** besar (per varian; ganti saat titik warna diklik) + tombol **Buka pratinjau**.
4. **Tag gaya & warna** sebagai tautan ke filter katalog (`?gaya=vintage`, `?warna=maroon`). Teks "Tersedia N warna" + daftar nama warna.
5. **Tersedia di paket**: daftar paket minimum dengan harga (dari tabel `plans`), tautan Bandingkan paket.
6. **Dua CTA**: **Buat undangan dengan tema ini** dan **Pesan via WhatsApp** (pesan terisi otomatis: "Saya mau pesan undangan dengan desain {nama} [{tier}], mohon dibantu").
7. **Coba langsung**: pratinjau hidup tersemat (iframe `/design/coba/[slug]?varian=`) + catatan "Data contoh, nama/foto/acara diganti milik kalian".
8. **3 langkah**: isi nama & email → tema langsung terpasang & bisa dicoba gratis → isi data lalu aktifkan & bagikan.
9. **Dipakai oleh**: undangan asli (kartu foto sampul + nama + bulan), berhalaman; hanya yang `portfolio_consent = true` dan aktif. Tautan membuka pratinjau publik `/portofolio/[kode]`.
10. **Desain serupa** (kategori/tag yang sama), badge "Desain baru".
11. **CTA penutup** + tombol WhatsApp mengambang.
SEO: JSON-LD Product/Offer, OG gambar mockup, canonical, breadcrumb.

## 2. Halaman demo `/design/coba/[slug]` dengan Panel Opsi
Pratinjau layar penuh dalam bingkai HP (desktop) / layar penuh (HP) dengan tombol melayang **Atur tampilan** yang membuka panel opsi. Opsi mengikuti kemampuan tema (`manifest.options`):

| Opsi | Tipe | Keterangan |
|---|---|---|
| Warna overlay cover | color | lapisan di atas foto cover |
| Opacity overlay | slider 0–100 | |
| Warna teks cover | color | |
| Gaya cover | pilihan: `default`, `modern`, `top`, `space-between` | variasi tata letak cover |
| Pakai foto untuk cover | toggle | |
| Tampilkan nama tamu | toggle | |
| Skema warna (varian) | swatch | `colorwayId` |
| Letak peta & RSVP | pilihan: terpisah / di bawah jadwal | |
| Letak tombol amplop/hadiah | pilihan: bagian sendiri / di dalam tata letak | |
| Mode gambar | foto / ilustrasi / tanpa foto | |

Tombol **Terapkan perubahan**; catatan "ini hanya demo, konfigurasi lanjut setelah login". Pilihan demo ikut terbawa saat klik **Buat undangan** (query `?opsi=`).

### Model data
`ThemeManifest.options: OptionDef[]` (key, label, type, default, choices). `invitations.design.options: Record<string, unknown>` divalidasi Zod terhadap manifest tema aktif (kunci asing diabaikan saat ganti tema; nilai bersama seperti warna/overlay dipertahankan jika kunci sama). Wajib: ganti tema tidak mengubah konten.

## 3. Onboarding tanpa hambatan `/design/buat/[slug]`
Tujuan: dari klik "Buat undangan dengan tema ini" sampai dashboard < 30 detik.
1. Form 2 kolom: **nama panggilan** dan **email** (tanggal acara opsional, boleh menyusul). Tanpa password. Opsi masuk dengan Google.
2. Server: validasi Zod, **Turnstile/captcha ringan** + rate limit per IP/email, buat akun tanpa password (`passwordless`), buat undangan status `trial` (3 hari) dengan `theme_slug`, `colorwayId`, dan opsi demo terpilih, slug otomatis dari nama.
3. Kirim **email** (Resend) berisi tautan sakti (magic link) dan tautan "buat kata sandi". Pengguna langsung masuk ke dashboard (sesi cookie) tanpa menunggu email; email dipakai untuk pemulihan.
4. Wizard 3 langkah (mempelai, acara, foto) → live preview.
5. Akun belum verifikasi email: batasi (tidak bisa bagikan massal/aktivasi sampai verifikasi); draf tak terverifikasi dihapus setelah 7 hari.
6. Pesan via WhatsApp sebagai jalur alternatif untuk pengguna yang ingin dibantu tim.
Keamanan: tidak membocorkan apakah email sudah terdaftar (pesan netral), token sekali pakai berumur pendek, log audit.

## 4. Kriteria selesai
- [ ] Detail tema memuat semua blok §1 dengan data nyata (tanpa angka karangan).
- [ ] Panel opsi demo mengubah pratinjau real-time dan terbawa ke undangan baru.
- [ ] Alur buat undangan dari halaman tema < 30 detik, aman dari spam.
- [ ] Filter katalog mendukung `?warna=` dan `?gaya=`.
- [ ] Lighthouse mobile halaman detail ≥ 85.
