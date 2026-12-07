# 06 — Animasi (Full Animasi, Tetap Ringan)

## 1. Pembagian tugas library
| Kebutuhan | Pakai |
|---|---|
| Reveal on scroll, stagger, transisi komponen, opening sederhana | **Framer Motion** |
| Parallax, scroll-scrub, timeline kompleks, SVG path draw | **GSAP + ScrollTrigger** |
| Scroll halus | **Lenis** (sinkron dengan ScrollTrigger) |
| Ornamen/bunga/kupu-kupu bergerak | **Lottie / dotLottie** (JSON ≤ 150KB) |
| Kelopak, bintang, debu emas, confetti | **tsParticles** / Canvas 2D custom |
| Gerbang 3D, kedalaman | **react-three-fiber** (hanya tema 3D, lazy load) |
| Tema game | **PixiJS** |
| Sprite sequence (rumah kaca dsb.) | Canvas frame-sequence (WebP, scrub saat scroll) |

Aturan: **satu library utama per section**. Jangan campur GSAP & Framer pada elemen yang sama.

## 2. Tipe opening (wajib salah satu per tema)
| Kode | Efek | Cara |
|---|---|---|
| `door` | Dua daun pintu/gebyok terbuka | 2 div, `rotateY` ±100°, perspective, atau sprite |
| `gate` | Gerbang candi membelah + zoom masuk | Layer PNG (kiri/kanan/belakang), `translateX` + `scale` |
| `envelope` | Amplop terbuka, surat naik | SVG flap `rotateX`, kartu `translateY` |
| `curtain` | Tirai menyibak | Dua panel `scaleX`→0 dari sisi |
| `book` | Buku/surat dibuka | `rotateY` halaman |
| `scroll` | Gulungan terbentang | clip-path/height |
| `character-select` | Pilih karakter → berjalan | PixiJS |
| `fade` | Fade + blur halus | opacity/filter |
Durasi total 1.6–3.2 dtk. Boleh dilewati (tap).

## 3. Pola animasi per section
- **Reveal**: `opacity 0→1`, `y 30→0`, durasi .8s, ease `--ease`, `viewport={{once:true, amount:.3}}`.
- **Stagger**: anak muncul berurutan 0.08–0.15 dtk.
- **Teks nama**: split per huruf, `y 100%→0` dengan mask overflow.
- **Parallax foto**: translateY ±8–15% terhadap scroll.
- **Garis timeline**: `stroke-dashoffset` scrub.
- **Countdown**: angka flip (rotateX) per detik.
- **Gallery**: masuk berbeda arah, zoom halus saat hover/press.
- **Ornamen sudut**: ayunan lambat (`rotate ±2°`, 6–10 dtk, infinite alternate).
- **Partikel**: 20–60 partikel (mobile maks 30), pause saat tab tidak aktif.
- **Tombol**: pulse lembut pada CTA "Buka Undangan".

## 4. Hook & util (`themes/_core/motion/`)
```ts
useReveal(opts)       // wrapper Framer reveal
useParallax(ref, speed)
useReducedMotion()    // dari Framer, global
useScrollLock(bool)
usePageVisibility()   // pause animasi saat tab hidden
<Particles preset="petals|sparkles|stars|fireflies" count={n} />
<LottieOrnament src="/themes/x/bunga.lottie" loop />
```
Preset intensitas: `low` (hanya reveal), `medium` (+parallax, ornamen), `high` (+partikel, 3D). Perangkat lemah (`navigator.hardwareConcurrency<=4` / `deviceMemory<=2`) otomatis turun satu level.

## 5. Aturan performa
- Animasikan hanya `transform` & `opacity`; `will-change` seperlunya, lepas setelah selesai.
- Hindari animasi `width/height/top/left/box-shadow/filter blur besar`.
- Layer besar → `translateZ(0)`; batasi blur ≤ 12px.
- Lottie/3D/Pixi **dynamic import** setelah cover tampil.
- Frame-sequence: maks 60 frame, WebP ≤ 40KB/frame, preload bertahap.
- Target 60fps di HP kelas menengah; uji dengan CPU throttle 4× di DevTools.
- Total JS awal halaman undangan ≤ 180KB gzip (di luar chunk tema).

## 6. Reduced motion
Jika `prefers-reduced-motion: reduce`: matikan parallax, partikel, loop; ganti dengan fade 0.3s; opening jadi `fade`.

## 7. Musik
- Format MP3/AAC ≤ 3MB, loop, fade-in 1.5s saat mulai.
- Putar hanya setelah gestur user (tombol Buka Undangan).
- FAB berputar saat play. Simpan preferensi mute di `sessionStorage`.
- Pustaka musik bawaan (royalty-free) + upload sendiri (Premium+).

## 8. Resep contoh — Opening `gate` (3D Javanese)
1. Layer: `bg` (candi), `gate-left`, `gate-right`, `mist`, `flowers-front`.
2. Idle: kabut bergeser pelan, kupu-kupu Lottie melayang.
3. Klik: `gate-left` `x:-100%`, `gate-right` `x:100%` (1.4s, ease out), bg `scale 1→1.15`, bunga depan `scale 1.4 + opacity 0`, cover fade-out, scroll ke Hero.

## 9. Resep contoh — `envelope` (Burgundy Vintage)
Amplop SVG marun → segel pecah (scale+rotate) → flap `rotateX(-180deg)` → kartu `y:-60%` → kartu membesar menjadi layar → konten.
