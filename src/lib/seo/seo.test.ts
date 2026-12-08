import { describe, expect, it } from 'vitest';
import {
  absoluteUrl,
  breadcrumbJsonLd,
  collectionJsonLd,
  faqJsonLd,
  marketingOgImage,
  organizationJsonLd,
  plansJsonLd,
  serializeJsonLd,
} from '@/lib/seo/jsonld';
import { THEME_CATEGORY_PAGES, findThemeCategory, themesForCategory } from '@/lib/seo/categories';
import type { CatalogTheme } from '@/lib/catalog/types';
import type { PlanRecord } from '@/types/dto';

function theme(partial: Partial<CatalogTheme> & { slug: string }): CatalogTheme {
  return {
    name: partial.slug,
    description: '',
    category: [],
    tags: [],
    tier: 'premium',
    variants: [],
    previewImage: '',
    usageCount30d: 0,
    isNew: false,
    ...partial,
  } as CatalogTheme;
}

const PLANS = [
  {
    id: 'p1',
    tier: 'basic',
    name: 'Basic',
    price: 50000,
    priceBefore: 75000,
    isActive: true,
  },
  {
    id: 'p2',
    tier: 'premium',
    name: 'Premium',
    price: 110000,
    priceBefore: null,
    isActive: true,
  },
  { id: 'p3', tier: 'luxury', name: 'Luxury', price: 280000, isActive: false },
] as unknown as PlanRecord[];

describe('SEO — structured data', () => {
  it('organization memuat Organization dan WebSite dengan url absolut', () => {
    const data = organizationJsonLd({ name: 'Undangan', description: 'Deskripsi' });
    const graph = data['@graph'] as Array<Record<string, unknown>>;
    expect(graph.map((item) => item['@type'])).toEqual(['Organization', 'WebSite']);
    expect(String(graph[0]?.url)).toMatch(/^https?:\/\//);
  });

  it('plansJsonLd hanya memakai paket aktif dan harga apa adanya', () => {
    const data = plansJsonLd(PLANS, { name: 'Undangan', description: 'Paket' });
    const offers = data.offers as Array<Record<string, unknown>>;
    expect(offers).toHaveLength(2);
    expect(offers[0]?.price).toBe(50000);
    expect(offers[0]?.priceCurrency).toBe('IDR');
    expect(offers.some((offer) => offer.name === 'Paket Luxury')).toBe(false);
  });

  it('faqJsonLd mempertahankan urutan tanya-jawab', () => {
    const data = faqJsonLd([
      { question: 'A?', answer: 'a' },
      { question: 'B?', answer: 'b' },
    ]);
    const items = data.mainEntity as Array<Record<string, unknown>>;
    expect(items.map((item) => item.name)).toEqual(['A?', 'B?']);
    expect((items[0]?.acceptedAnswer as Record<string, unknown>).text).toBe('a');
  });

  it('breadcrumbJsonLd memberi posisi berurutan mulai 1', () => {
    const data = breadcrumbJsonLd([
      { name: 'Beranda', path: '/' },
      { name: 'Desain', path: '/design' },
    ]);
    const items = data.itemListElement as Array<Record<string, unknown>>;
    expect(items.map((item) => item.position)).toEqual([1, 2]);
    expect(items[1]?.item).toBe(absoluteUrl('/design'));
  });

  it('collectionJsonLd menghitung jumlah item', () => {
    const data = collectionJsonLd({
      name: 'Adat',
      description: 'Tema adat',
      path: '/tema/adat',
      items: [
        { name: 'A', path: '/design/a' },
        { name: 'B', path: '/design/b' },
      ],
    });
    const main = data.mainEntity as Record<string, unknown>;
    expect(main.numberOfItems).toBe(2);
  });

  it('serializeJsonLd menetralkan </script>', () => {
    const raw = serializeJsonLd({ name: '</script><img src=x>' });
    expect(raw).not.toContain('</script>');
    expect(JSON.parse(raw)).toEqual({ name: '</script><img src=x>' });
  });

  it('marketingOgImage meng-encode judul sebagai query', () => {
    const url = marketingOgImage({ title: 'Harga & paket', kind: 'harga' });
    expect(url.startsWith('/api/og/site?')).toBe(true);
    expect(url).toContain('title=Harga+%26+paket');
    expect(url).toContain('kind=harga');
  });
});

describe('SEO — kategori tema', () => {
  it('setiap kategori punya slug unik dan naskah lengkap', () => {
    const slugs = THEME_CATEGORY_PAGES.map((page) => page.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const page of THEME_CATEGORY_PAGES) {
      expect(page.title.length).toBeGreaterThan(3);
      expect(page.lead.length).toBeGreaterThan(20);
      expect(page.points.length).toBeGreaterThanOrEqual(3);
      expect(page.faq.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('findThemeCategory mengembalikan undefined untuk slug asing', () => {
    expect(findThemeCategory('adat')?.slug).toBe('adat');
    expect(findThemeCategory('tidak-ada')).toBeUndefined();
  });

  it('themesForCategory hanya memilih tema yang cocok kategori/tag/slug', () => {
    const themes = [
      theme({ slug: 'javanese-batik', category: ['adat'], tags: ['batik'] }),
      theme({ slug: 'minimal-mono', category: ['minimalis'], tags: ['minimalis'] }),
      theme({ slug: 'royal-gold', category: ['luxury'], tags: ['emas'] }),
    ];
    const adat = THEME_CATEGORY_PAGES.find((page) => page.slug === 'adat');
    const minimalis = THEME_CATEGORY_PAGES.find((page) => page.slug === 'minimalis');
    const elegan = THEME_CATEGORY_PAGES.find((page) => page.slug === 'elegan');
    expect(adat && themesForCategory(themes, adat).map((item) => item.slug)).toEqual([
      'javanese-batik',
    ]);
    expect(minimalis && themesForCategory(themes, minimalis).map((item) => item.slug)).toEqual([
      'minimal-mono',
    ]);
    expect(elegan && themesForCategory(themes, elegan).map((item) => item.slug)).toEqual([
      'royal-gold',
    ]);
  });

  it('themesForCategory tidak memaksakan tema yang tidak cocok', () => {
    const themes = [theme({ slug: 'plain', category: ['lain'], tags: [] })];
    for (const page of THEME_CATEGORY_PAGES) {
      expect(themesForCategory(themes, page)).toHaveLength(0);
    }
  });
});
