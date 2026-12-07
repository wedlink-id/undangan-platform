# 16 — Studio Drag & Drop (Editor Visual Gaya Canva) — Fase Lanjutan (P2)

Fitur unggulan paket Eksklusif ke atas: client/vendor menyusun atau mempersonalisasi undangan secara visual. Bangun SETELAH editor form (5B) dan katalog stabil. Jangan dimulai sebelum penjualan berjalan.

## 1. Tujuan
Tema "fleksibel": sebagian tema berjalan dengan **kanvas yang bisa diedit** (posisi/ukuran elemen) selain tema berbasis form. Hasil akhir tetap data JSON (bukan kode), sehingga tetap bisa ganti tema/varian dan dirender cepat.

## 2. Fitur
- **Kanvas** portrait 390×844 (skala), tiap section = satu "halaman" vertikal; zoom, grid, snapping, penggaris/pemandu.
- **Mode Mudah** (taruh, geser, ubah ukuran, putar) dan **Mode Lanjutan** (panel properti: x/y, lebar, z-index, opacity, animasi masuk, delay, durasi).
- **Panel**: Data Undangan (nama, tanggal, foto — sumber data tunggal), **Layer** (urut, kunci, sembunyikan, kelompok), **Aset** (galeri hiasan: floral, botanical, ornamen, ilustrasi; pencarian ID/EN), **Elemen siap pakai** (RSVP, amplop digital, rundown, cerita, galeri, simpan tanggal, peta, countdown, ucapan) yang tinggal ditarik ke kanvas.
- **Teks**: font picker (menampilkan nama mempelai), ukuran, perataan, spasi, warna, bayangan.
- **Gambar**: unggah, crop, mask (bentuk arch/oval), filter.
- **Animasi per elemen**: preset (fade, slide, zoom, rotate, float, parallax) + pemicu (saat masuk layar/saat klik buka).
- **Responsif**: layout dibuat untuk lebar referensi 390 dan diskalakan proporsional (skala berbasis lebar; elemen anchor top/center/bottom); preview HP & laptop.
- **Undo/redo** (≥50 langkah), salin/tempel/duplikat, multi-seleksi, shortcut keyboard.
- **Riwayat versi**: snapshot otomatis berkala, "Lihat" & "Pulihkan", "Kembalikan tata letak ke desain asli tema".
- **Edit bersama** (opsional): undang pasangan/WO sebagai kolaborator, kursor & chat realtime (Supabase Realtime presence).
- **Ekspor**: undangan versi gambar (PNG per section/story 1080×1920).

## 3. Teknologi
| Kebutuhan | Pilihan |
|---|---|
| Kanvas | DOM + CSS transform (agar teks tajam & SEO) dengan lapisan interaksi sendiri; alternatif **Konva** / **Fabric.js** bila perlu |
| Drag/resize/rotate | `react-moveable` + `react-selecto` atau implementasi pointer events |
| State | Zustand + **immer** (patches untuk undo/redo) |
| Kolaborasi | Supabase Realtime (presence + broadcast) atau **Yjs** (CRDT) |
| Aset hiasan | Tabel `assets` + Storage; kategori & tag ID/EN |
| Render publik | Komponen `StudioSection` membaca JSON elemen → absolut-posisi terskala (tanpa library editor di bundle publik) |

## 4. Model data (`invitations.studio` jsonb)
```json
{ "version": 1,
  "sections": [
    { "id":"s1","type":"cover","height":844,"background":{"type":"image","src":"..."},
      "elements":[
        {"id":"e1","kind":"text","bind":"couple.names","x":40,"y":300,"w":310,"rotate":0,"z":3,
         "style":{"font":"Great Vibes","size":56,"color":"#fff"},
         "anim":{"preset":"fade-up","delay":0.2,"dur":0.8,"trigger":"open"}},
        {"id":"e2","kind":"image","src":"...","x":0,"y":0,"w":390,"h":420,"mask":"arch"},
        {"id":"e3","kind":"widget","widget":"rsvp","x":20,"y":600,"w":350}
      ]}
  ],
  "history": []}
```
`bind` mengikat elemen ke data undangan (ubah nama di satu tempat → semua elemen ikut).

## 5. Batas & keamanan
- Maks 150 elemen/section, 12 section, aset ≤ 12MB total di halaman; validasi Zod; tolak HTML/script di teks; SVG unggahan disanitasi atau ditolak.
- Gating: Eksklusif+ ; Basic/Premium melihat pratinjau terkunci.
- Performa halaman publik: animasi hanya transform/opacity, lazy gambar, jumlah elemen beranimasi dibatasi per section.

## 6. Tahapan pengerjaan (agar tidak membengkak)
- **S1**: kanvas + teks/gambar + simpan JSON + render publik.
- **S2**: panel layer, aset hiasan, widget siap pakai, anchor responsif.
- **S3**: animasi per elemen, undo/redo, riwayat versi.
- **S4**: kolaborasi realtime, ekspor gambar.
Tiap tahap = 1–2 sesi agen + QA tersendiri.

## 7. Kriteria selesai
- [ ] Undangan hasil studio tampil sama di preview dan halaman publik (390–430px, tablet, desktop-frame).
- [ ] Ganti nama mempelai → semua elemen terikat ikut.
- [ ] Undo/redo & pulihkan versi bekerja; tidak ada kehilangan data saat dua tab.
- [ ] Bundle halaman publik tidak memuat kode editor.
