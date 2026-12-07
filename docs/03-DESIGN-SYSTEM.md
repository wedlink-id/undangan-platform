# 03 — Design System & Katalog Tema

## 1. Prinsip desain
Mewah, hangat, "romantis profesional". Ruang putih lega, tipografi elegan, ilustrasi/ornamen khas tiap tema, gerakan halus (bukan norak). Semua tema dirancang **portrait HP 390×844** lebih dulu.

## 2. Token (CSS variables, diinjeksi per undangan)
```css
:root{
  --c-bg:#fffcfc; --c-surface:#ffffff; --c-primary:#e11d48; --c-accent:#c9a24b;
  --c-text:#2a1f23; --c-muted:#7a6a70;
  --f-display:'Playfair Display',serif; --f-script:'Great Vibes',cursive; --f-body:'Inter',sans-serif;
  --radius:20px; --shadow:0 20px 50px -20px rgb(0 0 0/.25);
  --ease:cubic-bezier(.22,1,.36,1); --dur-1:.4s; --dur-2:.8s; --dur-3:1.4s;
  --space-section:clamp(64px,14vw,120px);
}
```
Client bisa menimpa `--c-*` dan `--f-*` dari menu **Tampilan** (disimpan di `invitations.design`).

## 3. Tipografi (Google Fonts, self-host via `next/font`)
| Peran | Opsi |
|---|---|
| Display serif | Playfair Display, Cormorant Garamond, Cinzel, Lora |
| Script (nama mempelai) | Great Vibes, Allura, Pinyon Script, Parisienne, Alex Brush |
| Body | Inter, Poppins, DM Sans, Montserrat |
| Aksara (adat) | Noto Sans Javanese, Noto Sans Balinese, Noto Sans Batak, Noto Naskh Arabic / Amiri (ayat) |
Maks 3 font per tema. Preload hanya font cover.

## 4. Skala & layout
- Spasi 4px-grid. Container maks 480px (frame HP) di desktop, latar luar blur dari foto.
- Radius 12/20/32. Bayangan lembut. Kontras teks ≥ 4.5:1.
- Tap target ≥ 44px. Safe-area iOS (`env(safe-area-inset-*)`).

## 5. Komponen inti (shared)
`Button, Chip, Card, SectionTitle, Ornament, OrnamentDivider, ScriptName, Countdown, MapCard, GalleryGrid, Lightbox, RsvpForm, WishList, GiftCard (salin rekening), MusicFab, ScrollHint, GuestBadge ("Kepada Yth."), QRTicket, LanguageSwitch`.

## 6. Katalog tema (target ≥ 24 untuk jangka panjang; 10 di rilis awal; 3 di M1)
Format: **slug — nama — tier — opening — ciri animasi**

### Adat Nusantara
1. `javanese-3d` — 3D Javanese — luxury/eksklusif — **gerbang candi & pintu kayu ukir terbuka** — parallax 3D, kupu-kupu, kabut
2. `jawa-keraton` — Keraton Gold — eksklusif — gebyok membuka — motif batik parang bergerak halus, gunungan wayang
3. `sunda-kujang` — Sunda Asri — premium — kain tenun menyibak — daun & bambu bergoyang, angklung ikon
4. `minang-bagonjong` — Minang Bagonjong — eksklusif — rumah gadang & songket — tenun emas shimmer
5. `batak-ulos` — Batak Ulos — eksklusif — ulos terbentang — pola gorga animasi garis
6. `bali-pura` — Bali Pura — eksklusif — candi bentar membuka — canang sari, kelopak jatuh, gamelan
7. `betawi-ondel` — Betawi Ceria — premium — ondel-ondel muncul — pola ketupat, warna cerah
8. `bugis-baju-bodo` — Bugis Makassar — eksklusif — songkok & baju bodo — ornamen lipa sabbe

### Islami
9. `islami-minimal` — Islami Minimal — basic — fade + kaligrafi — ayat dengan Amiri, ornamen geometri
10. `masjid-dawn` — Masjid Dawn — premium — kubah & cahaya fajar — gradien langit bergerak, bintang
11. `arabesque-gold` — Arabesque Gold — eksklusif — pintu arabesque membuka — pola geometris berputar pelan

### Floral
12. `glass-wonder` — Glass Wonder — **luxury** — rumah kaca & air mancur cat air — countdown dalam lengkung taman
13. `wisteria-bridge` — Wisteria Bridge — eksklusif — jembatan taman (gaya Monet) — kelopak wisteria jatuh
14. `rose-garden` — Rose Garden — premium — pintu taman — mawar mekar saat scroll
15. `watercolor-bloom` — Watercolor Bloom — basic — tinta menyebar — bunga cat air tumbuh

### Minimalis & Modern
16. `minimal-mono` — Minimal Mono — basic — fade — tipografi besar, garis tipis
17. `modern-editorial` — Modern Editorial — premium — split-screen — gaya majalah, teks marquee
18. `korean-studio` — Korean Studio — premium — polaroid jatuh — foto studio, font bersih, abu lembut
19. `scandi-sage` — Scandi Sage — basic — fade — hijau sage, daun eucalyptus

### Luxury & Elegan
20. `royal-gold` — Royal Gold — luxury — tirai beludru terbuka — emas berkilau, partikel debu emas
21. `burgundy-vintage` — Burgundy Vintage — **luxury** — **amplop marun dibuka**, surat & renda, foto hitam-putih
22. `black-marble` — Black Marble — eksklusif — retakan marmer — urat emas animasi
23. `crystal-white` — Crystal White — eksklusif — kristal pecah ke partikel — kilau

### Unik / Game / Sinema
24. `isometric-village` — Isometric Village — **luxury** — **tamu memilih karakter, berjalan di desa piksel** menuju undangan (PixiJS/Canvas)
25. `cinema-ticket` — Cinema Ticket — eksklusif — tiket bioskop — countdown gaya papan jadwal
26. `rustic-wood` — Rustic Wood — premium — papan kayu — daun kering, lampu string
27. `vintage-letter` — Vintage Letter — premium — buku/surat dibuka — kertas tua, stempel
28. `starry-night` — Starry Night — eksklusif — langit bintang — rasi bintang, bintang jatuh
29. `beach-sunset` — Beach Sunset — premium — ombak — gradien senja, camar
30. `forest-fairy` — Forest Fairy — eksklusif — gerbang hutan — kunang-kunang

> **Target jumlah tema (resmi):**
> - **M1: 3 tema** — `minimal-mono` (#16), `rose-garden` (#14), `burgundy-vintage` (#21, opening amplop dibuat SVG/CSS sehingga tidak butuh banyak aset gambar).
> - **Rilis awal: 10 tema** — tambah `islami-minimal` (#9), `glass-wonder` (#12), `korean-studio` (#18), `royal-gold` (#20), `javanese-3d` (#1), `isometric-village` (#24), `watercolor-bloom` (#15).
> - **Jangka panjang: 24+ tema** sesuai daftar di atas, ditambah satu per iterasi fase tema.
> Tambah kategori **Acara lain** (ulang tahun, khitan, aqiqah) di fase berikutnya.

## 7. Aturan wajib tiap tema
1. Lolos `ThemeContract` (04) & punya `manifest.ts` lengkap.
2. Punya **opening** animasi + tombol "Buka Undangan" (juga memicu musik, karena browser memblokir autoplay).
3. Punya demo di `/design/coba/{slug}` dengan data contoh (Laras & Bima).
4. Semua 16 section didukung atau fallback ke `_shared`.
5. Aset memenuhi budget di `07`; animasi sesuai `06`.
6. Uji di 360px, 390px, 430px, tablet, desktop.
7. Teks panjang (nama 40+ karakter) tidak merusak layout.
8. Tier menentukan akses: basic ⊂ premium ⊂ eksklusif ⊂ luxury.

## 8. Filter katalog
Pernikahan / Acara lain · Gaya (adat, islami, floral, minimalis, luxury, vintage, game) · Warna (palette) · Paket · Baru rilis · Populer. Kartu: sampul + badge + judul + 1 kalimat deskripsi + **Coba langsung** + **Info desain**.

## 9. Dashboard UI
Sidebar ikon (Dasbor, Tampilan, Tamu, Pengaturan, Ekstra, Bantuan). Panel tengah putih lembut radius 28, aksen merah-pink (#e11d48 → #fb7185 gradien) untuk kartu sambutan. Panel kanan: **bingkai HP live preview** + toggle HP/laptop. Maskot/asisten bantuan pojok kanan bawah (opsional). Progress "Persiapan undangan n/3".
