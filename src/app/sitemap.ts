import type { MetadataRoute } from 'next';
import { siteBaseUrl } from '@/lib/seo/jsonld';
import { THEME_CATEGORY_PAGES } from '@/lib/seo/categories';

/**
 * Sitemap marketing (docs/14 §7). Hanya halaman publik yang diindeks.
 * Undangan pribadi, pratinjau, dasbor, dan panel admin sengaja tidak masuk.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteBaseUrl();
  const now = new Date();

  const pages: Array<{
    path: string;
    priority: number;
    changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  }> = [
    { path: '/', priority: 1, changeFrequency: 'weekly' },
    { path: '/design', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/design/kuis', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/pricelist', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/portofolio', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/testimoni', priority: 0.6, changeFrequency: 'weekly' },
    { path: '/buku-tamu-digital', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/reveal-date', priority: 0.6, changeFrequency: 'monthly' },
    { path: '/vendor', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/syarat', priority: 0.3, changeFrequency: 'yearly' },
    { path: '/privasi', priority: 0.3, changeFrequency: 'yearly' },
    { path: '/kontak', priority: 0.5, changeFrequency: 'yearly' },
    ...THEME_CATEGORY_PAGES.map((category) => ({
      path: `/tema/${category.slug}`,
      priority: 0.7,
      changeFrequency: 'monthly' as const,
    })),
  ];

  return pages.map((page) => ({
    url: `${base}${page.path}`,
    lastModified: now,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));
}
