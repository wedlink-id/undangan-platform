import type { NextConfig } from 'next';

/**
 * Header keamanan (Fase 14). CSP dibuat agar tidak merusak Next.js:
 * - `script-src` butuh 'unsafe-inline' karena Next menyisipkan bootstrap inline;
 * - `style-src` butuh 'unsafe-inline' untuk Tailwind/inline style tema;
 * - `frame-src`/`frame-ancestors` hanya domain sendiri → iframe pratinjau
 *   `/preview/{id}` tetap boleh, embed pihak lain tidak.
 */
const isDev = process.env.NODE_ENV !== 'production';

const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://*.vercel-insights.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.resend.com https://*.vercel-insights.com",
  "frame-src 'self' blob:",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: CSP },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(self)' },
  ...(isDev
    ? []
    : [
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
      ]),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // WebP saja. Encoder AVIF milik sharp bisa menggantung pada beberapa
    // kombinasi lebar ganjil (mis. mockup 1040px → 384px), yang membuat
    // permintaan gambar tidak pernah selesai dan event `load` halaman tertahan.
    formats: ['image/webp'],
    remotePatterns: [
      // Supabase Storage (diisi saat project id diketahui)
      { protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' },
    ],
  },
  // Metadata selalu ditulis ke <head>, bukan di-stream ke akhir <body>.
  // Tanpa ini, halaman dinamis (beranda, portofolio, testimoni) mengirim
  // <meta name="description"> di dalam body sehingga crawler dan Lighthouse
  // menganggapnya tidak ada.
  htmlLimitedBots: /.*/,
  experimental: {
    optimizePackageImports: ['lucide-react', 'motion', 'date-fns'],
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
