# 24 — Buku Tamu Digital: Paket Layanan & Alur Rinci (melengkapi docs/18)

## 1. Dua bentuk produk
1. **Software** (aplikasi usher PWA + layar sapa + dasbor + laporan) — add-on Luxury atau paket tersendiri.
2. **Layanan lapangan** (sewa tablet/monitor/printer, usher, konten kreator) — bisnis operasional di luar kode. Mulai dengan paket Online (software saja) dulu.

## 2. Paket (CONTOH struktur; harga ditetapkan sendiri, disimpan di tabel `guestbook_packages`)
| Paket | Isi |
|---|---|
| Online | Undangan Luxury + buku tamu digital, tamu & QR tanpa batas, semua fitur software, aplikasi di perangkat sendiri, konsultasi & training online |
| Device | Online + kuota broadcast WhatsApp + tablet & stand + modem + technical support (durasi 4 jam) |
| All In | Device + usher penerima tamu (2) termasuk rias & busana |
| All In Doubled | 2 meja penerima tamu, tablet/usher ganda, TV layar sapa |
Layanan tambahan per 4 jam: usher, content creator, tablet+stand, printer tiket, monitor layar sapa. Akomodasi gratis area tertentu; di luar itu dihitung terpisah. Pelunasan paling lambat H-7.

## 3. Alur detail
**Sebelum hari H**
1. Tamu dimasukkan ke dasbor (jumlah orang per tamu). Tamu private otomatis punya link & QR.
2. Link dengan nama dikirim lewat WhatsApp; **QR terbit setelah tamu konfirmasi hadir**.
3. Alternatif undangan cetak: **unduh kartu QR** tiap tamu (PDF massal) untuk diselipkan.
**Hari H**
4. Usher memindai QR (aplikasi usher, PIN per acara). Lupa QR → **cari nama**; tidak ada di daftar → **input manual** (nama + jumlah orang) agar tetap masuk laporan.
5. Layar sapa menampilkan nama + meja; riwayat "baru datang" (4 terakhir).
6. **Struk kedatangan** dicetak: kategori tamu (VIP), meja, nomor kedatangan, QR untuk kirim foto & ucapan; dipakai menukar souvenir.
7. Selfie check-in (opsional), pencatatan hadiah (angpao/kado/transfer), pilihan menu tercatat sejak RSVP.
**Sesudah**
8. Laporan: tamu hadir, total orang, diwakilkan, hadiah, cara check-in, jam kedatangan & tersibuk, doorprize, foto momen, galeri kehadiran; ekspor Excel/PDF. Dibuka lewat PIN.

## 4. Layar aplikasi usher (spesifikasi UI)
Beranda (total tamu, belum check-in, di venue), daftar semua tamu + cari, layar scan (kamera) dengan tombol "Lupa QR? Cari nama", hasil check-in (nama, kategori, jumlah orang, meja, nomor kedatangan, tombol Cetak struk & Souvenir), detail tamu (selfie, souvenir, print tiket/label hadiah), input manual, mode offline (antre IndexedDB, sinkron saat online), banner status koneksi.

## 5. Dasbor (sisi pemilik)
Denah ruangan (meja bulat/persegi, pelaminan, drag & drop, kapasitas & kursi terisi, unduh denah), manajemen menu & souvenir, layar sapa (tautan layar penuh `/sapa/[token]`), laporan, pengaturan PIN usher, kartu QR cetak.

## 6. Teknis
Detail tabel & teknologi ada di docs/18. Tambahan: `guestbook_packages`, `service_orders` (jasa lapangan), jadwal & penugasan usher (fase lanjut), tautan layar sapa bertoken dengan kedaluwarsa setelah acara.

## 7. Kriteria selesai
- [ ] Check-in 1000 tamu simulasi lancar, offline pulih tanpa duplikat.
- [ ] QR hanya terbit setelah RSVP hadir (atau manual oleh pemilik).
- [ ] Input manual dan cari nama berfungsi dan masuk laporan.
- [ ] Layar sapa < 1 dtk setelah scan.
- [ ] Paket jasa dikelola dari admin tanpa mengubah kode.
