# 02 — Tech Stack (Bahasa & Library yang Dipakai)

## Keputusan utama
**Bahasa: TypeScript (strict) + HTML/CSS (Tailwind) + SQL (PostgreSQL).**
**Framework: Next.js 15 (App Router) + React 19.**

Alasan: SSR/ISR membuat undangan cepat & preview link WhatsApp (OG tag) benar; satu bahasa untuk frontend+backend; ekosistem animasi terbaik di React; mudah dideploy ke Vercel; Claude Code sangat kuat di TypeScript.

## Tabel stack
| Lapisan | Pilihan | Fungsi |
|---|---|---|
| Framework | **Next.js 15**, React 19 | Halaman publik (SSR/ISR), dashboard, API route/Server Actions |
| Bahasa | **TypeScript 5 strict** | Keamanan tipe |
| Styling | **Tailwind CSS 4** + CSS variables | Token tema dinamis |
| Komponen UI dashboard | **shadcn/ui** + Radix | Form, dialog, tabel dashboard |
| Animasi UI & transisi | **Framer Motion (motion)** | Reveal, layout, gesture, opening |
| Animasi timeline/scroll | **GSAP + ScrollTrigger** | Parallax, scroll-scrub, urutan rumit |
| Smooth scroll | **Lenis** | Scroll halus ala premium |
| Animasi vektor | **lottie-react / dotLottie** | Bunga, kupu-kupu, ornamen |
| Efek partikel | **tsParticles** atau Canvas custom | Kelopak, bintang, confetti |
| 3D (tema premium) | **Three.js + @react-three/fiber + drei** | Gerbang 3D, efek parallax 3D |
| Sprite/game | **PixiJS** (opsional) | Tema game "Isometric Village" |
| Database | **Supabase (PostgreSQL)** | Data, Auth, Storage, Realtime |
| ORM/Query | **Drizzle ORM** (atau Supabase client + tipe generate) | Query bertipe |
| Auth | **Supabase Auth** | Email, Google, peran |
| Storage | **Supabase Storage / Cloudflare R2** + CDN | Foto, musik, video |
| Validasi | **Zod** | Skema form & API |
| Form | **React Hook Form** | Form editor |
| State klien | **Zustand** | State editor + live preview |
| Data fetching | **TanStack Query** | Cache dashboard |
| Live preview | `iframe` + `postMessage` | Editor ↔ preview real-time |
| Gambar | `next/image`, **sharp** | Resize, WebP/AVIF |
| Impor tamu | **papaparse** (CSV), **xlsx** | Bulk import |
| QR | **qrcode** (generate), **html5-qrcode** (scan) | Tiket tamu & check-in |
| Tanggal | **date-fns** + `date-fns-tz` | WIB/WITA/WIT |
| Kalender | **ics** | File .ics |
| Pembayaran | **Midtrans Snap** atau **Xendit** | VA, QRIS, e-wallet |
| WhatsApp | Link `wa.me` (awal), **Fonnte/Wablas/WA Cloud API** (lanjutan) | Blast undangan |
| Email | **Resend** | Notifikasi |
| Rate limit | **Upstash Redis** | Lindungi RSVP/ucapan dari spam |
| Analitik | **Vercel Analytics** + tabel `invitation_views` | Statistik buka |
| Error monitoring | **Sentry** | Pantau bug |
| Test | **Vitest**, **Playwright** | Unit & E2E |
| Lint/format | **ESLint, Prettier**, Husky | Kualitas kode |
| Package manager | **pnpm** | Cepat |
| Hosting | **Vercel** | Deploy otomatis |
| DNS/CDN/domain kustom | **Cloudflare** + Vercel Domains API | Domain per client |

## Versi minimum
Node 20 LTS+, pnpm 9+, Next 15, React 19, Tailwind 4, TS 5.5+.

## Mengapa bukan opsi lain
- **HTML/JS murni per tema**: tiap ganti desain harus ngoding ulang → tidak sesuai tujuan.
- **WordPress/Elementor**: sulit dibuat multi-tenant, tamu personal, & performa animasi buruk.
- **Laravel/PHP**: bisa, tapi animasi & live preview React lebih natural; pilih ini hanya jika tim Anda hanya menguasai PHP.

## Arsitektur tema (inti sistem)
```
Konten undangan (JSON di DB)  ──┐
Tema (registry komponen React) ─┼─► Renderer ─► Halaman undangan
Pengaturan tema (warna/font)  ──┘
```
- `themes/{slug}/index.ts` mengekspor **manifest** (nama, kategori, tier, section yang didukung, token default, aset) dan **komponen section** (Cover, Hero, Couple, dst).
- `ThemeRenderer` membaca `invitation.theme_slug`, memuat tema via `dynamic import`, lalu merender section sesuai urutan `invitation.sections`.
- Tiap tema WAJIB mengimplementasi kontrak `ThemeContract` (lihat 04) sehingga bisa saling tukar.

## Variabel lingkungan (.env.example)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=
NEXT_PUBLIC_APP_URL=
MIDTRANS_SERVER_KEY=
MIDTRANS_CLIENT_KEY=
RESEND_API_KEY=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
SENTRY_DSN=
VERCEL_API_TOKEN=        # untuk domain kustom
```
