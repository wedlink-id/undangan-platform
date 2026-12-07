# 18 — Buku Tamu Digital & Produk Hari H (Fase 12–13)

Add-on bernilai tinggi (paket buku tamu referensi bernilai jutaan rupiah). Bangun setelah undangan inti dan penjualan berjalan.

## 1. Komponen
1. **Aplikasi penerima tamu (PWA)** untuk usher di HP/tablet; login PIN per acara.
2. **Layar sapa** (monitor venue): menampilkan nama tamu yang baru check-in, foto pasangan, tanggal.
3. **Tiket/QR tamu**: QR online (setelah RSVP) dan kartu QR cetak (PDF per tamu, massal).
4. **Check-in**: scan QR, cari nama, input manual (tamu lupa QR), tamu check-in mandiri (opsional), selfie check-in (bucket privat).
5. **Souvenir**: penukaran, status diambil/belum, struk kedatangan cetak (printer thermal via Web Bluetooth/jaringan atau cetak browser).
6. **Meja & menu**: denah meja bulat/persegi drag & drop, kapasitas & kursi terisi, tamu memilih menu saat RSVP, usher melihat meja & menu saat check-in.
7. **Catat hadiah**: angpao/kado/transfer per tamu, label hadiah, total realtime.
8. **Laporan**: tamu hadir, total orang, diwakilkan, cara check-in, grafik jam kedatangan & jam tersibuk, total hadiah, ekspor Excel/PDF, galeri selfie, **undian doorprize**, foto momen dari tamu.
9. **Foto momen & ucapan dari tiket**: tamu scan QR di struk → kirim foto & ucapan.
10. **Disposable camera**: tamu memotret lewat HP (15 jepretan/tamu), galeri untuk pasangan, unduh ZIP.

## 2. Teknologi
PWA (Next.js + service worker, mode offline-first untuk check-in), `html5-qrcode`, Supabase Realtime (layar sapa & sinkronisasi antar usher), IndexedDB antrean offline → sinkron saat online, `qrcode`, `pdf-lib`/`@react-pdf/renderer` (kartu QR), `xlsx` (laporan), Web Share/Print API, Supabase Storage privat + signed URL (selfie/foto).

## 3. Tabel tambahan
```sql
alter table guests add column qr_token text unique, add column guest_type text default 'reguler',
  add column souvenir_taken_at timestamptz, add column arrival_no int, add column arrival_method text;
create table tables (id uuid primary key default gen_random_uuid(), invitation_id uuid references invitations on delete cascade,
  name text, shape text, capacity int, x numeric, y numeric);
create table meals (id uuid primary key default gen_random_uuid(), invitation_id uuid references invitations on delete cascade, name text, note text);
alter table guests add column table_id uuid references tables, add column meal_id uuid references meals;
create table checkin_events (id bigserial primary key, invitation_id uuid, guest_id uuid, usher_id uuid, method text, pax int, at timestamptz default now());
create table guest_photos (id uuid primary key default gen_random_uuid(), invitation_id uuid, guest_id uuid, kind text, url text, created_at timestamptz default now());
create table doorprize_draws (id uuid primary key default gen_random_uuid(), invitation_id uuid, guest_id uuid, prize text, drawn_at timestamptz default now());
create table usher_sessions (id uuid primary key default gen_random_uuid(), invitation_id uuid, pin_hash text, name text, active boolean default true);
```
RLS: pemilik undangan + sesi usher (token terbatas pada undangan itu, hanya aksi check-in/hadiah). QR token acak 128-bit, bukan kode tamu publik.

## 4. Alur hari H
Tamu tiba → tunjukkan QR → usher scan → validasi (belum check-in, pax) → catat → layar sapa menampilkan nama → struk/souvenir/meja & menu tampil → laporan terbarui realtime. Offline: antre di perangkat, sinkron nanti, deteksi duplikat.

## 5. Paket penjualan (contoh model, tetapkan sendiri)
Online (aplikasi saja), Device (tablet+modem sewa), All In (+usher). Harga & sewa perangkat jadi konfigurasi/bisnis di luar kode.

## 6. Reveal Date (produk kecil)
Template video save-the-date (adat/modern/floral/eropa). Data nama & tanggal dari undangan. Render: Remotion atau ffmpeg di worker (jangan di Vercel serverless; gunakan job queue + storage). Coba gratis (watermark), bayar saat unduh (konfigurasi harga), Luxury gratis 1. Output MP4 1080×1920.

## 7. Kriteria selesai
- [ ] Check-in 1000 tamu simulasi tanpa lag, mode offline pulih tanpa duplikat.
- [ ] Layar sapa tampil < 1 dtk setelah scan.
- [ ] Laporan ekspor Excel/PDF benar.
- [ ] Privasi: selfie hanya diakses pemilik; hapus otomatis atas permintaan.
