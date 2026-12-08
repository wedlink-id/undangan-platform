import type { PlanRecord } from '@/types/dto';
import { TIER_LABEL } from '@/lib/marketing/plan-matrix';

/**
 * Structured data marketing (docs/14 §7). Semua data berasal dari konfigurasi
 * nyata: nama brand, URL, paket & harga dari tabel `plans`, dan FAQ yang memang
 * tampil di halaman. Tidak ada rating/review karangan — Google menindak itu.
 */

export type JsonLd = Record<string, unknown>;

/** Base URL kanonik (sama dengan metadataBase di layout). */
export function siteBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function absoluteUrl(path: string): string {
  if (path.startsWith('http')) return path;
  return `${siteBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Gambar OG marketing. Memakai route dinamis sendiri (bukan gambar tema) agar
 * setiap halaman punya judul yang terbaca saat dibagikan.
 */
export function marketingOgImage(params: {
  title: string;
  subtitle?: string;
  kind?: string;
}): string {
  const search = new URLSearchParams({ title: params.title });
  if (params.subtitle) search.set('subtitle', params.subtitle);
  if (params.kind) search.set('kind', params.kind);
  return `/api/og/site?${search.toString()}`;
}

/** Organization + WebSite (dipasang global di layout marketing). */
export function organizationJsonLd(params: { name: string; description: string }): JsonLd {
  const base = siteBaseUrl();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${base}/#organization`,
        name: params.name,
        url: base,
        description: params.description,
        logo: absoluteUrl('/icon.svg'),
      },
      {
        '@type': 'WebSite',
        '@id': `${base}/#website`,
        url: base,
        name: params.name,
        inLanguage: 'id-ID',
        publisher: { '@id': `${base}/#organization` },
      },
    ],
  };
}

/** Product + Offer per paket (halaman harga). Harga dibaca dari tabel plans. */
export function plansJsonLd(
  plans: PlanRecord[],
  params: { name: string; description: string },
): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${params.name} — paket undangan digital`,
    description: params.description,
    brand: { '@type': 'Brand', name: params.name },
    url: absoluteUrl('/pricelist'),
    offers: plans
      .filter((plan) => plan.isActive)
      .map((plan) => ({
        '@type': 'Offer',
        name: `Paket ${TIER_LABEL[plan.tier]}`,
        price: plan.price,
        priceCurrency: 'IDR',
        url: absoluteUrl(`/pricelist#paket`),
        availability: 'https://schema.org/InStock',
        ...(plan.priceBefore && plan.priceBefore > plan.price
          ? {
              priceSpecification: {
                '@type': 'UnitPriceSpecification',
                price: plan.price,
                priceCurrency: 'IDR',
              },
            }
          : {}),
      })),
  };
}

/** FAQPage dari daftar tanya-jawab yang benar-benar dirender di halaman. */
export function faqJsonLd(items: ReadonlyArray<{ question: string; answer: string }>): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(crumbs: Crumb[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

/** CollectionPage untuk landing kategori tema. */
export function collectionJsonLd(params: {
  name: string;
  description: string;
  path: string;
  items: Array<{ name: string; path: string }>;
}): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: params.name,
    description: params.description,
    url: absoluteUrl(params.path),
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: params.items.length,
      itemListElement: params.items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        url: absoluteUrl(item.path),
      })),
    },
  };
}

/** Escape `</script>` agar JSON-LD tidak bisa keluar dari tag script. */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
