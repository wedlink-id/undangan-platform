import type { MetadataRoute } from 'next';
import { siteBaseUrl } from '@/lib/seo/jsonld';

/**
 * Robots (docs/14 §7). Marketing diindeks; area kerja, pratinjau, dan tautan
 * undangan pribadi tidak — tamu membuka tautan langsung, bukan dari mesin cari.
 */
export default function robots(): MetadataRoute.Robots {
  const base = siteBaseUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/admin',
          '/dashboard',
          '/configuration',
          '/preview',
          '/design/coba',
          '/login',
          '/register',
          '/lupa-password',
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
