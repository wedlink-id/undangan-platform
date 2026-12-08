import type { Metadata } from 'next';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { breadcrumbJsonLd, collectionJsonLd, marketingOgImage } from '@/lib/seo/jsonld';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CatalogCard } from '@/components/catalog/CatalogCard';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { ThemeGallery } from '@/components/catalog/ThemeGallery';
import { buildCatalogThemes } from '@/lib/catalog/data';
import { getTranslator } from '@/lib/i18n';
import { getRepositories } from '@/lib/repositories';
import { hasTheme } from '@/themes/_core/registry';

const t = getTranslator('id');

const TIER_LABEL = {
  basic: 'Basic',
  premium: 'Premium',
  eksklusif: 'Eksklusif',
  luxury: 'Luxury',
} as const;

const TIER_NOTE = {
  basic: 'Cocok untuk acara intim dengan fitur inti undangan.',
  premium: 'Muat semua bagian undangan, galeri, musik, dan RSVP.',
  eksklusif: 'Animasi penuh, ornamen khusus, dan pendampingan desain.',
  luxury: 'Kartu besar, animasi sinematik, dan penyesuaian warna menyeluruh.',
} as const;

/** Fitur yang selalu ada di setiap tema (bukan klaim paket). */
const BASE_FEATURES = [
  'Link personal per tamu dengan nama tamu di cover',
  'RSVP, ucapan & doa, dan buku tamu digital',
  'Countdown, peta lokasi, dan galeri foto',
  'Amplop digital dan musik latar',
  'Konten bisa diganti kapan saja tanpa mengubah desain',
] as const;

export async function generateStaticParams() {
  const records = await getRepositories().themes.listPublished();
  return records.map((record) => ({ slug: record.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const records = await getRepositories().themes.listPublished();
  const theme = buildCatalogThemes(records).find((item) => item.slug === slug);
  if (!theme) return { title: 'Desain tidak ditemukan' };

  const description = `${theme.description} ${theme.variants.length} varian warna. Coba demo penuh sebelum memilih.`;

  return {
    title: `${theme.name} — desain undangan digital`,
    description,
    alternates: { canonical: `/design/${theme.slug}` },
    openGraph: {
      title: `${theme.name} — desain undangan digital`,
      description,
      type: 'website',
      images: [
        {
          url: marketingOgImage({
            title: `Tema ${theme.name}`,
            subtitle: theme.description,
            kind: 'tema',
          }),
          width: 1200,
          height: 630,
          alt: theme.name,
        },
      ],
    },
  };
}

export default async function ThemeDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!hasTheme(slug)) notFound();

  const records = await getRepositories().themes.listPublished();
  const themes = buildCatalogThemes(records);
  const theme = themes.find((item) => item.slug === slug);
  if (!theme) notFound();

  const similar = themes
    .filter(
      (item) =>
        item.slug !== theme.slug &&
        (item.category.some((category) => theme.category.includes(category)) ||
          item.tags.some((tag) => theme.tags.includes(tag))),
    )
    .slice(0, 4);

  return (
    <>
      <JsonLdScript
        id="ld-theme-breadcrumb"
        data={breadcrumbJsonLd([
          { name: 'Beranda', path: '/' },
          { name: 'Katalog desain', path: '/design' },
          { name: theme.name, path: `/design/${theme.slug}` },
        ])}
      />
      <JsonLdScript
        id="ld-theme-product"
        data={collectionJsonLd({
          name: theme.name,
          description: theme.description,
          path: `/design/${theme.slug}`,
          items: theme.variants.map((variant) => ({
            name: `${theme.name} — ${variant.name}`,
            path: `/design/coba/${theme.slug}?varian=${variant.id}`,
          })),
        })}
      />
      <SiteHeader />
      <main id="konten" className="mx-auto w-full max-w-6xl px-4 pt-6 pb-24 sm:px-6">
        <Link
          href="/design"
          className="text-muted text-xs underline underline-offset-4"
          data-testid="detail-back"
        >
          ← {t('catalog.backToCatalog')}
        </Link>

        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div>
            <ThemeGallery theme={theme} />
          </div>

          <div className="space-y-6">
            <div>
              <h1 className="font-display text-3xl leading-tight">{theme.name}</h1>
              <p className="text-muted mt-2 text-sm">{theme.description}</p>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-black/[0.03] p-3">
                <dt className="text-muted">{t('catalog.minPlan')}</dt>
                <dd className="mt-0.5 text-sm font-semibold">{TIER_LABEL[theme.tier]}</dd>
              </div>
              <div className="rounded-2xl bg-black/[0.03] p-3">
                <dt className="text-muted">{t('catalog.variantLabel')}</dt>
                <dd className="mt-0.5 text-sm font-semibold">{theme.variants.length} varian</dd>
              </div>
            </dl>
            <p className="text-muted text-xs">{TIER_NOTE[theme.tier]}</p>

            <section>
              <h2 className="font-display text-lg">{t('catalog.features')}</h2>
              <ul className="mt-2 space-y-1.5 text-xs">
                {BASE_FEATURES.map((feature) => (
                  <li key={feature} className="flex gap-2">
                    <span aria-hidden="true" className="text-emerald-600">
                      ✓
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
                <li className="flex gap-2">
                  <span aria-hidden="true" className="text-emerald-600">
                    ✓
                  </span>
                  <span>
                    {t('catalog.badgeFlexible')} — warna, font, dan tata letak bisa diubah.
                  </span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-display text-lg">{t('catalog.opening')}</h2>
              <p className="text-muted mt-1 text-xs">{theme.opening}</p>
            </section>
          </div>
        </div>

        {similar.length > 0 ? (
          <section className="mt-12" data-testid="detail-similar">
            <h2 className="font-display text-xl">{t('catalog.similar')}</h2>
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {similar.map((item) => (
                <li key={item.slug}>
                  <CatalogCard theme={item} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </>
  );
}
