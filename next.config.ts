import type { NextConfig } from 'next';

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
};

export default nextConfig;
