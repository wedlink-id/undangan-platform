# 19 — Spesifikasi Tampilan Undangan per Keluarga Tema

Dokumen ini menjelaskan TAMPILAN dan GERAKAN setiap keluarga tema (12 keluarga, 37 template) dari cover sampai penutup. Agen wajib mengikuti storyboard ini saat membuat tema (docs/09 Fase 7B–7D) agar setiap keluarga benar-benar berbeda.

## A. Standar yang berlaku untuk SEMUA tema
- Frame HP 390×844 (maks 430px), safe-area iOS, tanpa scroll horizontal.
- **Urutan pengalaman:** Cover (gerbang) → klik "Buka Undangan" → Opening (1.6–3.2 dtk, bisa di-skip, musik mulai) → Hero → … → Penutup. Body dikunci selama opening.
- Cover wajib: label ("The Wedding Of"), nama mempelai, tanggal, blok "Kepada Yth. {salutation} {nama}" + "di tempat", tombol Buka.
- Reveal on scroll tiap section (amount .3, once). Hanya transform/opacity.
- Intensitas: low / medium / high; reduced-motion → fade 0.3s.
- Nama panjang (≥40 karakter) wrap rapi; tanpa foto → ornamen pengganti (monogram).
- Section bisa disembunyikan/diurut; tema tidak boleh bergantung pada urutan tertentu kecuali cover & penutup.
- Tiap section punya minimal 2 preset tata letak (A/B) yang dipilih dari dashboard.
- Aset: layer ornamen dari generator prosedural `themes/_shared/ornaments` (SVG parametrik, warna dari token) sampai ilustrasi asli tersedia.

### Preset tata letak lintas keluarga
| Section | Preset A | Preset B | Preset C |
|---|---|---|---|
| Hero | foto penuh + overlay | terbingkai (arch/oval) | split (teks | foto) |
| Couple | berdampingan | bertumpuk berselang-seling | kartu geser (carousel) |
| Events | kartu vertikal | timeline | tabel/daftar bernomor |
| Gallery | grid 2 kolom | masonry | carousel/film strip |
| Story | timeline vertikal | kartu bertumpuk | slider |
| Gift | kartu rekening | amplop (klik buka) | daftar ringkas |

---
## 1. minimal-mono — "Editorial Hening" (opening: fade)
- **Font:** Playfair Display (judul) + Inter (isi). **Warna:** Mono #111/#fafafa/aksen #8a8a8a · Sage #5f7a61/#f4f6f2 · Sand #b59f84/#faf6ef · Navy #1f2a44/#f5f6fa.
- **Cover:** latar putih bersih, nama kapital besar (12vw) tersusun dua baris, garis hairline, tanggal kecil spasi lebar, tombol outline.
- **Opening:** teks nama muncul per huruf (0.9s) → klik Buka → layar cover bergeser ke atas (translateY −100%, 1.1s ease) menyingkap hero. Fade total ≤1.6s.
- **Hero:** foto grayscale penuh lebar dengan parallax ±8%, nama kapital overlay, tanggal.
- **Section:** indeks "01 / 02 …" di tepi, garis tipis pemisah, radius 2px, banyak ruang putih; Events berupa daftar bernomor; Gallery masonry monokrom (warna muncul saat disentuh).
- **Gerak:** reveal vertikal halus, garis tumbuh dari kiri. **Intensitas default:** low. **Tanpa partikel.**
- **Budget:** chunk tema ≤ 25KB gzip.

## 2. rose-garden — "Taman Mawar Romantis" (opening: door)
- **Font:** Cormorant Garamond + Great Vibes (nama) + Inter. **Warna:** Blush #f4c9cf/#fff7f6/#b23a48 · Burgundy #7a1f33/#fbf1f1 · Peach #f6c7a8/#fffaf5 · Lavender #b9a6d6/#f8f5fc.
- **Cover:** arch bunga SVG membingkai nama, dua daun pintu taman (gerbang kisi) menutup layar, mawar mekar di sudut.
- **Opening:** pintu kiri/kanan membuka (rotateY ±100°, perspective 1200, 1.5s) sambil bunga depan zoom & memudar, kelopak mulai jatuh.
- **Hero:** foto dalam bingkai arch, nama script besar, mawar menjuntai berayun (±2°, 8s).
- **Section:** kartu membulat rose, polaroid miring untuk galeri, divider ranting; Couple bertumpuk berselang-seling.
- **Gerak khas:** kelopak jatuh (partikel 20–30), bunga mekar saat scroll (scale+rotate), tombol RSVP berdenyut lembut. **Intensitas default:** high.

## 3. vintage-letter — "Surat Lama" (opening: envelope)
- **Font:** Cormorant + Pinyon Script + Special Elite untuk cap (opsional). **Warna:** Burgundy #6b1d2b/#f5ecd9/emas #b08d57 · Navy-Ivory #1f2f4f/#f4efe3 · Forest #2f4a3a/#f1ecde · Sepia #7a5a3a/#f3e7d1.
- **Cover:** amplop kertas tekstur (SVG feTurbulence), segel lilin dengan monogram, nama dicap di depan, perangko dan cap pos dengan tanggal.
- **Opening:** segel pecah (scale+rotate+retak, 0.5s) → flap rotateX −180° (0.9s) → kartu naik (translateY −60%) → kartu membesar menjadi layar penuh (0.8s) → konten.
- **Hero:** kartu surat dengan garis ganda emas, foto sepia bersudut foto-photo-corner, tulisan tangan (script) untuk sapaan.
- **Section:** kertas krem, tepi sobek, foto hitam-putih bingkai sepia bertumpuk, Gift dalam bentuk amplop yang diklik terbuka, Story sebagai kumpulan surat.
- **Gerak:** debu emas melayang (partikel ringan), halaman "diputar" antar section. **Intensitas default:** medium.

## 4. islami-geometric — "Arabesque" (opening: door arabesque)
- **Font:** Cinzel/Cormorant + Amiri (ayat Arab, RTL) + Inter. **Warna:** Emerald-Gold #0f5132/#f7f3e8/#c9a24b · Navy-Gold #14213d/#fbf8ef/#c9a24b · Cream #f5efe0/#2a3b2f · Black-Gold #121212/#f6f0dc/#c9a24b.
- **Cover:** gerbang arabesque (lengkung ogee) dengan pola bintang 8 segi SVG, kaligrafi basmalah/salam di atas nama.
- **Opening:** dua daun pintu pola geometris membuka ke sisi (translateX ±100%, 1.4s) sambil pola berputar pelan (rotate 0→45°) lalu memudar.
- **Hero:** lengkung masjid membingkai foto, hilal & bintang kecil.
- **Section:** Quote menonjolkan ayat (Arab besar RTL + terjemah), border pola tessellation, Events dengan ikon masjid/cincin, Gift "amplop digital" bernuansa sopan.
- **Gerak:** pola geometris berotasi ≥40s (sangat lambat), kilau emas menyapu judul. **Intensitas default:** medium. **Tanpa foto bersentuhan lawan jenis dalam contoh demo** (jaga kepatutan konten demo).

## 5. javanese-batik — "Gebyok & Batik" (opening: door gebyok)
- **Font:** Cormorant + Noto Serif Javanese/aksara untuk hiasan + Inter. **Warna:** Soga #5a3a22/#f3e6cf/#c9a24b · Gold-Black #151515/#d4af37 · Indigo #1f2a5c/#f2ecd9 · Maroon #6b1a1a/#f4e9d2.
- **Cover:** pintu gebyok kayu ukir (SVG pola ukiran), tepi batik parang/kawung, gunungan wayang di puncak.
- **Opening:** gebyok membelah (translateX ±100%, 1.6s, ease out) disertai zoom ke dalam pendopo, kabut tipis lewat.
- **Hero:** foto dalam bingkai joglo/lengkung, motif batik sebagai border penuh.
- **Section:** pembuka bahasa Jawa opsional (preset kata sambutan), Events: Siraman, Midodareni, Ijab, Panggih (preset adat), divider kawung, latar batik bertekstur halus.
- **Gerak:** pola batik bergeser sangat lambat, kupu-kupu Lottie, ukiran "tumbuh" (stroke draw). **Intensitas default:** medium.

## 6. bali-ornament — "Candi Bentar" (opening: gate)
- **Font:** Cinzel + Cormorant + Inter. **Warna:** Gold-Green #c9a24b/#1f3d2b/#fbf6e6 · Sunset #d9772b/#3a1c10/#fff3df · White #ffffff/#c9a24b/#2d2d2d.
- **Cover:** candi bentar (dua menara terbelah) dari SVG ukiran, janur dan canang sari, nama di tengah gerbang.
- **Opening:** dua sisi candi bergeser keluar (1.5s) dan latar zoom masuk ke pura, kelopak kamboja/gemerlap emas berjatuhan.
- **Hero:** foto dalam bingkai gapura, hiasan penjor di sisi.
- **Section:** ornamen ukiran Bali (karang bentulu) sebagai border, Events preset "Mekala-kalaan/Resepsi", ikon bunga kamboja.
- **Gerak:** daun kelapa berayun, partikel kelopak emas, gamelan (musik opsional). **Intensitas default:** high.

## 7. royal-gold — "Tirai Beludru" (opening: curtain)
- **Font:** Cinzel + Playfair + Pinyon. **Warna:** Gold-Black #0e0e0e/#d4af37 · Ivory-Gold #fbf7ec/#b8902f · Burgundy-Gold #5b1424/#d4af37.
- **Cover:** tirai beludru dua panel (gradasi + lipatan CSS), lampu sorot di tengah, monogram emas.
- **Opening:** tirai menyibak ke sisi (scaleX→0 dengan lipatan, 1.8s), lampu menyala, debu emas naik.
- **Hero:** bingkai emas ganda, foto dengan vinyet, nama emas berkilau (sweep highlight).
- **Section:** panel gelap/gading bertepi emas, Events kartu undangan emas, Gift dengan kartu "black card" gaya VIP.
- **Gerak:** kilau menyapu teks, partikel debu emas (maks 30 di HP). **Intensitas default:** high.

## 8. dark-moody — "Sinematik Gelap" (opening: spotlight/fade)
- **Font:** Playfair Display besar + Inter ringan. **Warna:** Noir #0b0b0c/#f2efe9/#c8b27a · Forest-Dark #0f1a14/#e9efe9 · Wine #1b0d12/#f3e8ea.
- **Cover:** layar hitam, sorot cahaya mengikuti sentuhan/gyro (spotlight radial gradient), teks tipis muncul.
- **Opening:** sorot melebar (radial-gradient 0→100%, 1.5s) menyingkap foto hitam-putih penuh.
- **Hero:** foto sinematik rasio lebar dengan film grain (SVG noise), judul raksasa kapital.
- **Section:** kontras tinggi, galeri strip film, Events seperti "jadwal tayang", teks besar berjalan (marquee) tipis.
- **Gerak:** grain halus berkedip, parallax kuat, teks mask-reveal. **Intensitas default:** medium.

## 9. korean-polaroid — "Studio Polaroid" (opening: polaroid drop)
- **Font:** Poppins/DM Sans + script ringan (Caveat). **Warna:** Grey #e9e9eb/#2b2b2e · Pink #f6d6dc/#3a2a2e · Cream #f6f0e6/#34302a.
- **Cover:** latar studio abu lembut, tumpukan polaroid kosong, nama dengan tulisan tangan.
- **Opening:** 5 polaroid jatuh berurutan dan menumpuk miring (spring, 1.8s) lalu tumpukan membesar menjadi hero.
- **Hero:** foto studio bersih, caption tulisan tangan.
- **Section:** kartu foto miring, stiker kecil (hati, bintang), Gallery berupa tumpukan yang bisa digeser (swipe), Story gaya chat bubble.
- **Gerak:** polaroid "bernapas" saat disentuh, swipe card. **Intensitas default:** medium.

## 10. starry-night — "Langit Bintang" (opening: scroll/fade)
- **Font:** Cormorant + Alex Brush. **Warna:** Navy #0b1230/#f2e9c9/#e8d9a0 · Purple #1b1038/#efe6ff/#c9b6ff.
- **Cover:** canvas bintang (parallax 3 lapis), bulan sabit/rasi bintang SVG membentuk monogram, meteor sesekali.
- **Opening:** kamera "naik" menembus bintang (zoom lapisan dengan kecepatan berbeda, 2s) menuju hero.
- **Hero:** foto dalam bingkai bulan/lingkaran bercahaya, nama dengan glow tipis.
- **Section:** panel kaca (glassmorphism ringan), Countdown seperti rasi bintang, garis penghubung bintang untuk Story.
- **Gerak:** bintang berkedip, bintang jatuh acak (≤1 per 6 dtk), pause saat tab tersembunyi. **Intensitas default:** high (turun otomatis di HP lemah).

## 11. beach-sunset — "Senja Pantai" (opening: fade + ombak)
- **Font:** Cormorant + Pacifico/Parisienne + Inter. **Warna:** Sunset #ff9a62→#f06d8a gradien/#fff7f0 · Aqua #7fd1d6/#f4fdfd/#17606b.
- **Cover:** gradasi langit senja, siluet palem, ombak SVG berlapis bergerak, burung camar.
- **Opening:** ombak naik menyapu layar (path morph/translateY, 1.6s) lalu surut menyingkap hero.
- **Hero:** foto dengan tepi ombak (mask SVG bergelombang).
- **Section:** pembatas ombak antar section, ikon kerang/bintang laut, Events "jadwal pasang surut" gaya kartu pasir.
- **Gerak:** ombak horizontal loop lambat, pantulan cahaya berkilau. **Intensitas default:** medium.

## 12. rustic-wood — "Rustic Kayu & Lampu" (opening: scroll)
- **Font:** Playfair + Caveat/Amatic SC + Inter. **Warna:** Natural #8a5a33/#f6efe3/#4a6b3a · White-wash #e9e2d6/#fbfaf7/#7a8a6a.
- **Cover:** papan kayu (tekstur CSS+noise), tali dengan lampu string berkedip, daun kering/eucalyptus.
- **Opening:** gulungan kertas kraft terbentang vertikal (height 0→100%, 1.4s) menampilkan nama; lampu menyala satu per satu.
- **Hero:** foto dengan klip jepit di tali (polaroid gantung), tulisan kapur.
- **Section:** kartu kertas kraft bertepi sobek, ikon sketsa, Gallery foto digantung di tali, Gift dalam toples/amplop kraft.
- **Gerak:** lampu string berkedip lembut, foto berayun ringan. **Intensitas default:** medium.

---
## B. Jaminan "berbeda" antar keluarga
Tabel kontrol (diisi di manifest & diverifikasi `pnpm themes:check`): opening unik, pasangan font unik, bentuk ornamen unik, gerak khas unik, preset tata letak default unik. Pemeriksa gagal bila dua keluarga memiliki ≥3 atribut sama.

## C. Tahap berikutnya (setelah 12 keluarga)
`javanese-3d` (gerbang 3D, R3F), `isometric-game` (PixiJS, pilih karakter), `glass-greenhouse` (frame-sequence cat air — butuh ilustrasi asli), adat lain (minang, batak, bugis, sunda, betawi), acara lain (ulang tahun, khitan, aqiqah).

## D. Aset asli yang paling meningkatkan kualitas (prioritas pembelian/pembuatan)
1. Ilustrasi gerbang/pintu untuk javanese-batik, bali-ornament, rose-garden (layer terpisah).
2. Amplop & segel untuk vintage-letter.
3. Foto/ilustrasi hero untuk 4 tema unggulan di beranda.
4. Set hiasan floral/botanical untuk studio (doc 16).
5. 5–10 lagu royalty-free instrumental (lisensi komersial).
