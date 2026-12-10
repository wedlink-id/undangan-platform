# 23 — Reveal Date: Video Save the Date (Fase 21, menggantikan bagian Reveal Date di docs/18)

## 1. Konsep
Video pendek vertikal (22–32 dtk, MP4 1080×1920) berisi 4 adegan: **Kabar bahagia → Nama kalian → Save the date → Tanggal & tempat**. Pengguna memilih tema, mengisi nama/tanggal/tempat, melihat pratinjau gratis (berwatermark), membayar saat unduh. Luxury: 1 video gratis.

## 2. Temuan penting: render di browser
Referensi membuat video **di HP pengguna** (ada anjuran memakai Chrome/Safari terbaru bila gagal). Maka kita tidak butuh worker server:
- Adegan = animasi kanvas/DOM di browser (GSAP/Canvas), direkam ke video dengan **WebCodecs (VideoEncoder) + muxer MP4 (mp4-muxer)** atau fallback **MediaRecorder** (WebM) lalu konversi ffmpeg.wasm bila perlu.
- Tanpa audio secara default (agar bisa dipakai bersama lagu Instagram/TikTok); opsi tambah lagu dari pustaka berlisensi atau dari HP.
- Fallback: bila perangkat gagal, tombol "Bantu buatkan lewat WhatsApp" (layanan tim) atau render server opsional (job queue) di fase belakangan.

## 3. Katalog tema (target 17: 8 adat + 9 modern; NAMA & ILUSTRASI ORISINAL kita)
Adat: Jawa (wayang/gunungan), Sunda (payung/angklung), Betawi (ondel-ondel), Minang (songket/rumah gadang), Batak (ulos/gorga), Bali (candi bentar), Bugis (pinisi/baju bodo), Melayu (tepak sirih/tropis).
Modern: Floral taman, Eropa/Tuscany, Dongeng kerajaan, Amplop minimalis, Surat vintage, Vintage maroon, Rumah impian, Panggung kertas, Lempar buket.
Tiap tema: 4 adegan, transisi khas, font nama script, palet, gambar pasangan adat (orisinal) yang bisa diganti.

## 4. Alur pengguna `/reveal-date`
1. Landing: input nama pertama & kedua → "Buat videonya", galeri 17 tema dengan poster/putar otomatis, 4 adegan, penjelasan gambar pasangan, harga, FAQ.
2. `/reveal-date/buat`: pilih tema (kategori, pratinjau putar) → isi nama, tanggal, tempat, kota (video berubah real-time) → ganti gambar pasangan (karakter berlatar polos dipotong otomatis; foto biasa dibingkai) → pratinjau berwatermark.
3. Bayar (QRIS, e-wallet, transfer, kartu — melalui Midtrans fase 8B) atau pakai kuota gratis Luxury (login akun undangan, menu Ekstra).
4. Render & unduh MP4; tautan tonton untuk dibagikan; kirim tautan ke email pembeli.
5. Aturan: satu pembayaran per pasangan; ganti tema/tanggal/tempat/gambar bebas; **nama dapat diganti 2×**; unduh ulang tanpa biaya.

## 5. Data & keamanan
Tabel `reveal_videos` (id, email, invitation_id?, theme, payload jsonb, name_edits int default 0, paid_at, order_id, watch_token, created_at), `reveal_assets` (gambar unggahan, ukuran ≤ 5MB, tipe whitelist, strip EXIF). Tautan tonton memakai token acak, bukan ID berurutan. Pratinjau berwatermark tidak boleh diekstrak sebagai file tanpa watermark (watermark di kanvas render, bukan hanya CSS).

## 6. Harga (konfigurasi)
`products.reveal_date_price` (contoh Rp25.000), kuota gratis per paket (Luxury = 1). Biaya admin bayar otomatis mengikuti aturan umum.

## 7. Kriteria selesai
- [ ] ≥ 8 tema pada rilis pertama (lalu bertahap ke 17); tiap tema 4 adegan, 22–32 dtk.
- [ ] Render di Chrome Android & Safari iOS terbaru menghasilkan MP4 1080×1920 yang bisa diputar di galeri/IG/WA.
- [ ] Pratinjau berwatermark; unduh tanpa watermark hanya setelah pembayaran/kuota.
- [ ] Batas ganti nama 2× ditegakkan di server.
- [ ] Fallback bantuan WhatsApp tersedia.
