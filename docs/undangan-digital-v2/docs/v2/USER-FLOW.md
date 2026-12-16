# User Flow — V2

Diagram memakai Mermaid (VS Code: pasang ekstensi pratinjau Mermaid).

## 1. Peta halaman

Pertahankan route yang sudah ada.

```mermaid
flowchart TD
  H["/"] --> D["/design"]
  H --> P["/pricelist"]
  H --> V["/vendor"]
  H --> L["/login"]
  H --> N["/configuration/new"]
  D --> DD["/design/[slug]"]
  D --> T["/design/coba/[slug]"]
  DD --> T
  DD --> N
  T --> N
  N --> APP["Dasbor"]
  L --> APP
  APP --> PUB["/[slug] dan /[slug]/[kode]"]
```

Route dasbor mengikuti yang sudah ada di kode (dicatat pada Fase 0).
`slug` undangan tidak boleh sama dengan nama route: `design, dev, pricelist, vendor, login, configuration, buku-tamu-digital, portofolio, reveal-date, api, admin, dashboard`.

## 2. Pengunjung → undangan pertama

```mermaid
flowchart TD
  A[Buka beranda] --> B[Ketik dua nama / pilih desain]
  B --> C[Coba demo dengan nama sendiri]
  C --> E{Suka?}
  E -- belum --> B
  E -- ya --> F[Isi nama, tanggal opsional, email]
  F --> G{Valid?}
  G -- tidak --> F
  G -- ya --> H[Kirim tautan masuk ke email]
  H --> I[Klik tautan]
  I --> J[Undangan dibuat: masa coba 3 hari]
  J --> K[Editor terbuka dengan daftar kelengkapan]
```

Keadaan khusus:
- Email belum diklik: layar "cek email" dengan tombol kirim ulang (jeda 60 detik). Isian tema dan nama disimpan sehingga tidak perlu mengulang.
- Tautan kedaluwarsa: minta tautan baru.
- Slug bentrok: tambahkan akhiran angka, bisa diubah nanti.

## 3. Edit dan terbit

```mermaid
flowchart TD
  A[Editor] --> B[Mempelai]
  B --> C[Acara & peta]
  C --> D[Foto & galeri]
  D --> E[Tema, warna, musik]
  E --> F[Amplop digital]
  F --> G{Wajib lengkap?}
  G -- tidak --> H[Tunjukkan yang kurang] --> A
  G -- ya --> I[Terbitkan]
  I --> J[Tambah tamu & sebarkan]
```

Wajib: nama kedua mempelai dan minimal satu acara. Simpan otomatis 800 ms setelah berhenti mengetik. Jika versi di server lebih baru (diedit di perangkat lain), tampilkan pilihan "Muat ulang" atau "Timpa".

## 4. Sebarkan ke tamu

```mermaid
flowchart LR
  A[Tambah tamu] --> B[Pilih templat pesan]
  B --> C[Tombol WhatsApp]
  C --> D[wa.me terbuka, pesan terisi]
  D --> E[Tandai terkirim]
  E --> F[Tamu membuka: status Dibuka]
  F --> G[RSVP: Hadir / Tidak / Ragu]
```

Kuota habis: jelaskan batas paket dan tawarkan naik paket. Paket Basic: hanya tautan umum.

## 5. Tamu

```mermaid
flowchart TD
  A[Buka tautan] --> B{Undangan aktif?}
  B -- tidak --> X[Halaman 'belum tersedia']
  B -- ya --> C[Loader bertema]
  C --> D[Sampul + nama tamu]
  D --> E[Buka Undangan: transisi + musik]
  E --> F[Gulir: mempelai, acara, galeri]
  F --> G[RSVP]
  F --> H[Ucapan]
  F --> I[Salin rekening / QRIS]
  F --> J[Peta / kalender]
```

| Keadaan | Perilaku |
|---|---|
| Kode tamu salah atau tanpa kode | "Tamu Undangan", tanpa formulir RSVP |
| Musik diblokir browser | Tombol musik berkedip halus |
| Koneksi lambat | Mode Hemat |
| Gagal kirim RSVP/ucapan | Isian tetap ada, tombol coba lagi |
| Terlalu banyak ucapan | "Tunggu sebentar sebelum mengirim lagi" |
| Acara sudah lewat | Hitung mundur diganti ucapan terima kasih |

## 6. Pembayaran (transfer manual)

```mermaid
sequenceDiagram
  participant U as Pembeli
  participant S as Sistem
  participant A as Admin
  U->>S: Pilih paket (hanya yang mendukung tema terpilih)
  S->>S: Hitung harga, buat order "pending"
  S-->>U: Nomor rekening dan nominal
  U->>S: Unggah bukti
  S->>A: Order "menunggu verifikasi"
  alt disetujui
    A->>S: Setujui
    S-->>U: Undangan aktif
  else ditolak
    A->>S: Tolak + alasan
    S-->>U: Unggah ulang
  end
```

Masa coba habis sebelum disetujui: tautan tamu nonaktif sementara, data aman. Admin menerima notifikasi agar verifikasi < 1×24 jam.

## 7. Admin dan owner

1. Antrean order → verifikasi.
2. Buat undangan klien → pilih tema → isi → aktifkan lewat order.
3. Kelola tema: draf → cek aset → review → terbit.
4. Moderasi laporan konten.

## 8. Vendor (rilis 3)

Daftar → disetujui admin → atur logo, slug, harga jual → buat undangan klien → klien mendapat dasbor terbatas → laporan untung.

## 9. Penerima tamu (rilis 3)

Login usher → unduh daftar tamu → pindai QR / cari nama → simpan lokal → layar sapa → sinkron saat daring (`client_uuid` mencegah data ganda).
