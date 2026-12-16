# Design Brief — Undangan Digital V2

Terkait: [PRD](PRD.md) · [ASET](ASET.md) · [USER-FLOW](USER-FLOW.md)

## 1. Arah rasa

**"Kartu undangan cetak yang mahal, lalu hidup di layar."**
Hangat, berlapis, bertekstur, tenang. Kemewahan datang dari ilustrasi, ruang, dan gerak yang rapi, bukan dari banyak efek.

Tiga kata uji untuk setiap layar: **berlapis, hangat, jelas.** Layar yang hanya berisi kotak warna dan teks = belum selesai.

## 2. Identitas situs (beranda, katalog, dasbor)

Punya identitas sendiri, tidak meniru pesaing.

| Token | Nilai | Pakai |
|---|---|---|
| `--bg` | `#FBF7F2` gading | latar |
| `--surface` | `#FFFFFF` | kartu |
| `--ink` | `#231A1D` | teks utama (15,9:1) |
| `--muted` | `#6B5B60` | teks sekunder (6,0:1) |
| `--primary` | `#A3174A` delima | tombol, tautan (teks putih 7,6:1) |
| `--accent` | `#8A6A2F` emas tua | aksen, label (4,7:1) |
| `--success` | `#55654E` sage | status berhasil |
| `--line` | `#EADFD6` | garis |

- **Judul:** Fraunces (500–600). **Isi & UI:** Plus Jakarta Sans. Font tulis hanya di dalam undangan.
- Skala huruf (HP / desktop): display 40/64, h1 32/44, h2 26/34, isi 16/17, kecil 13/14. **Tidak ada teks di bawah 12 px.**
- Spasi kelipatan 4. Jarak antar bagian 64 px (HP), 112 px (desktop).
- Radius: tombol penuh, kartu 20 px, input 12 px.
- Bayangan lembut dua lapis; hindari bayangan hitam pekat.
- Ikon: satu set garis saja (ikuti yang sudah terpasang).

Komponen wajib: Button (primary/secondary/ghost, dengan loading), Input, Select, Chip filter, Card tema, Modal/Sheet (bottom sheet di HP), Tabs, Toast, Skeleton, EmptyState, Loader bermerek, PhoneFrame.

## 3. Beranda (urutan bagian)

1. **Hero:** kiri judul + CTA; kanan 3 ponsel bertumpuk berisi undangan yang **benar-benar bergerak**, latar foto/lukisan lembut. Di HP ponsel di atas, CTA tetap terlihat.
2. **Coba dengan nama kalian:** ketik dua nama, ponsel langsung berubah.
3. **Desain unggulan:** satu tema besar berganti otomatis (ada tombol jeda).
4. **Galeri tema:** chip kategori + carousel.
5. **Cara kerja:** 3 langkah bergambar.
6. **Kelola tamu:** tangkapan layar dasbor asli + gelembung WhatsApp.
7. **Harga ringkas.**
8. **FAQ.**
9. **CTA penutup + footer.**

Aturan: tiap bagian punya minimal satu visual; paragraf ≤ 2 kalimat; konten tidak boleh tetap transparan jika animasi scroll gagal jalan.

## 4. Katalog

- Chip filter menempel saat scroll (satu baris, bisa digeser).
- Baris: "Unggulan", "Baru", lalu kategori. **Baris hanya muncul bila berisi ≥ 4 tema.** Selama tema < 12, gunakan grid biasa.
- Kartu: gambar 4:3 berisi 3 ponsel miring di latar bertekstur, nama, label paket, titik warna. Hover (desktop): kartu naik, muncul tombol pratinjau.
- Banner konsultasi tidak boleh menutupi kartu; bisa ditutup dan diingat.

## 5. Kerangka undangan

### HP
- 100dvh per adegan bila cocok; hormati safe area.
- Sampul: ilustrasi penuh, nama pasangan, tanggal, "Kepada Yth." + nama tamu, tombol **Buka Undangan**.
- Menu bawah maksimal 5 ikon (Awal, Mempelai, Acara, Galeri, Ucapan).
- Tombol musik pojok kanan atas. Tombol demo (ganti warna, atur tampilan) di **sisi**, tidak pernah menutupi menu.

### Desktop (≥ 1024 px)
```
┌──────────────────────────────┬──────────────┐
│ Panel seni: foto/lukisan     │ Undangan     │
│ penuh sesuai tema, nama &    │ 430 px       │
│ tanggal di kiri bawah        │ scroll sendiri│
└──────────────────────────────┴──────────────┘
```
Dilarang: sisi hitam atau abu polos.

### Memuat
Latar warna tema + monogram + garis progres nyata (aset sampul). Maksimal 4 detik, lalu tampilkan versi statis.

## 6. Bahasa gerak

| Token | Durasi | Easing | Pakai |
|---|---|---|---|
| `micro` | 150 ms | ease-out | tekan tombol |
| `ui` | 250 ms | cubic-bezier(.2,.8,.2,1) | modal, tab |
| `reveal` | 700 ms | cubic-bezier(.16,1,.3,1) | isi muncul (naik 24 px) |
| `scene` | 1200 ms | cubic-bezier(.65,0,.35,1) | transisi antar adegan |

Koreografi **Buka Undangan** (± 1,8 detik):
1. 0 ms: tombol mengecil, musik mulai.
2. 150 ms: elemen sampul membelah/terbuka sesuai tema.
3. 700 ms: latar adegan pertama muncul dengan zoom 1,08 → 1.
4. 1100 ms: nama ditulis/muncul per baris (jeda 90 ms).
5. 1500 ms: ornamen depan masuk, menu bawah naik.

Tidak boleh ada kedipan balik ke sampul. Adegan berikutnya dimuat saat sampul masih tampil.

Parallax: belakang 0,15× · tengah 0,4× · depan 0,8×. Partikel maksimal 24. Gerak diam (ayun daun, kilau) pelan, 4–8 detik.

**Mode Hemat:** tanpa parallax dan partikel, transisi hanya pudar 200 ms, video diganti poster.

## 7. Enam tema unggulan

Meningkatkan tema yang sudah ada, satu per satu.

| Tema | Konsep | Palet | Font (nama / isi) | Gerak khas | Varian |
|---|---|---|---|---|---|
| **Rose Garden** (percontohan, Premium) | Taman mawar cat air dengan gerbang lengkung | blush `#F4D9DC`, rose `#A8324E`, daun `#5F7052`, krem `#FBF4EE` | Great Vibes / Cormorant Garamond | Gerbang bunga terbuka ke dua sisi, kelopak jatuh | Blush, Burgundy, Sage |
| **Javanese Batik** (Eksklusif) | Pendopo saat senja, potongan kertas berlapis | sogan `#5B2E1F`, emas `#B8893B`, gading `#F3E6D0` | Marcellus / EB Garamond | Tirai batik menyapu antar adegan | Sogan, Biru Indigo |
| **Islami Geometric** (Premium) | Halaman masjid saat fajar, lengkung dan lentera | hijau `#1F4E45`, emas `#C2A15A`, pasir `#F1EAD9` | Amiri / Lora | Pola geometri menggambar diri lalu pintu terbuka | Zamrud, Navy |
| **Vintage Letter** (Premium) | Amplop, segel lilin, foto lama | marun `#6E1F2A`, kertas `#EFE6D6`, tinta `#2B211D` | Pinyon Script / Libre Caslon | Segel pecah, surat keluar dari amplop | Marun, Zaitun |
| **Royal Gold** (Luxury) | Aula gelap, tirai beludru, lampu sorot, sampul video | hitam `#0F0D0C`, emas `#CFAE6A`, gading `#F2EBDD` | Italiana / Cormorant | Tirai terbuka, kilau emas | Emas, Perak |
| **Minimal Mono** (Basic) | Majalah editorial, foto besar, tipografi tegas | `#111111`, `#FAFAF7`, abu `#8A8A85` | Playfair Display / Inter | Foto tersingkap dengan masker, huruf raksasa bergeser | Terang, Gelap |

Setiap tema wajib punya: sampul, pembuka, ayat/kutipan, mempelai, acara, hitung mundur, peta, kisah, galeri, RSVP, ucapan, hadiah, dress code, penutup. Latar **tidak pernah transparan** dan tiap bagian punya kontras teks cukup.

## 8. Dasbor dan editor

- Desktop: menu kiri (Ringkasan, Isi, Tampilan, Tamu, RSVP, Hadiah, Paket) · formulir tengah · pratinjau ponsel kanan.
- HP: tab bawah; editor punya tombol "Lihat".
- Ringkasan: 4 angka (dibuka, hadir, tidak hadir, ucapan) + daftar kelengkapan + tombol Sebarkan.
- Status simpan selalu terlihat: Menyimpan… / Tersimpan / Gagal, coba lagi.

## 9. Suara tulisan

Bahasa Indonesia, sapaan "kalian" untuk pasangan, "Bapak/Ibu/Saudara/i" di undangan. Tombol memakai kata kerja ("Buat undangan", "Salin nomor"). Pesan galat menyebut cara memperbaiki.

## 10. Cek terima visual

Ambil tangkapan layar 390×844 dan 1440×900. Lolos bila:
- [ ] Tidak ada placeholder, siluet, atau kotak kosong.
- [ ] Ada minimal 3 lapisan kedalaman di sampul.
- [ ] Tidak ada elemen tertindih atau terpotong.
- [ ] Teks terbaca di atas semua latar.
- [ ] Desktop tidak punya area polos.
- [ ] Orang lain bisa membedakan tema tanpa membaca namanya.
