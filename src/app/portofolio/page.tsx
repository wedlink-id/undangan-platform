import type { Metadata } from 'next';
import { marketingOgImage } from '@/lib/seo/jsonld';
import Image from 'next/image';
import Link from 'next/link';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { Eyebrow } from '@/components/marketing/ui';
import { buildCatalogThemes } from '@/lib/catalog/data';
import {
  PORTFOLIO_LABEL,
  buildPortfolioThemes,
  filterPortfolio,
  parsePortfolioFilters,
  portfolioCategories,
  portfolioCities,
  toPortfolioFiltersString,
} from '@/lib/marketing/portfolio';
import { getRepositories } from '@/lib/repositories';

export const metadata: Metadata = {
  title: 'Portofolio undangan',
  description:
    'Contoh undangan dari platform ini: dua belas keluarga tema dengan tampilan penuh. Semua kartu bertanda contoh adalah undangan demo resmi kami.',
  alternates: { canonical: '/portofolio' },
  openGraph: {
    images: [
      {
        url: marketingOgImage({
          title: 'Portofolio desain undangan',
          subtitle: 'Contoh undangan dari tema yang tersedia',
          kind: 'portofolio',
        }),
        width: 1200,
        height: 630,
      },
    ],
  },
};

/** Kota & tanggal dari data acara demo (bukan karangan). */
const DEMO_EVENT = { city: 'Bandung', dateLabel: '12 Juni 2027' };

export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parsePortfolioFilters(await searchParams);
  const records = await getRepositories().themes.listPublished();
  const themes = buildCatalogThemes(records);
  const items = buildPortfolioThemes(themes, DEMO_EVENT);
  const visible = filterPortfolio(items, filters);
  const categories = portfolioCategories(items);
  const cities = portfolioCities(items);

  const chipHref = (next: { kategori?: string; kota?: string }) =>
    `/portofolio${toPortfolioFiltersString({ ...filters, ...next })}`;

  return (
    <>
      <SiteHeader />
      <main id="konten" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <Eyebrow>Portofolio</Eyebrow>
        <h1 className="font-display mt-1.5 max-w-2xl text-3xl leading-tight text-balance sm:text-4xl">
          {PORTFOLIO_LABEL.title}{' '}
          <span className="font-script text-primary">{PORTFOLIO_LABEL.titleAccent}</span>
        </h1>
        <p className="text-muted mt-2 max-w-2xl text-sm leading-relaxed">{PORTFOLIO_LABEL.lead}</p>

        <div className="mt-5 space-y-2" data-testid="portfolio-filters">
          <div className="flex flex-wrap gap-1.5">
            <Link
              href="/portofolio"
              aria-current={filters.kategori === 'semua' ? 'true' : undefined}
              data-testid="portfolio-filter-semua"
              className={
                filters.kategori === 'semua'
                  ? 'rounded-full bg-black px-3 py-1.5 text-xs font-semibold text-white'
                  : 'rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium'
              }
            >
              Semua
            </Link>
            {categories.map((category) => (
              <Link
                key={category}
                href={chipHref({ kategori: category })}
                aria-current={filters.kategori === category ? 'true' : undefined}
                data-testid={`portfolio-filter-${category}`}
                className={
                  filters.kategori === category
                    ? 'rounded-full bg-black px-3 py-1.5 text-xs font-semibold text-white'
                    : 'rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium'
                }
              >
                {category}
              </Link>
            ))}
          </div>
          {cities.length > 1 ? (
            <div className="flex flex-wrap gap-1.5">
              {cities.map((city) => (
                <Link
                  key={city}
                  href={chipHref({ kota: city })}
                  data-testid={`portfolio-city-${city}`}
                  className={
                    filters.kota === city
                      ? 'rounded-full bg-[#e11d48] px-3 py-1.5 text-xs font-semibold text-white'
                      : 'text-muted rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs'
                  }
                >
                  {city}
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        <p className="text-muted mt-3 text-xs" data-testid="portfolio-count">
          {visible.length} contoh ditampilkan
        </p>

        {visible.length === 0 ? (
          <div className="mt-4 rounded-[22px] border border-dashed border-black/15 bg-white/70 p-8 text-center">
            <p className="text-sm font-semibold">{PORTFOLIO_LABEL.emptyFilter}</p>
            <Link
              href="/portofolio"
              className="text-primary mt-2 inline-block text-xs font-semibold underline underline-offset-4"
            >
              Kembali ke semua
            </Link>
          </div>
        ) : (
          <ul
            className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
            data-testid="portfolio-grid"
          >
            {visible.map((item) => (
              <li key={item.code}>
                <article
                  data-testid={`portfolio-card-${item.slug}`}
                  className="flex h-full flex-col overflow-hidden rounded-[22px] border border-black/5 bg-white"
                >
                  <Link
                    href={`/portofolio/preview/${item.code}`}
                    className="relative block aspect-[4/3] bg-[#f5f2f1]"
                  >
                    <Image
                      src={item.image}
                      alt={`Contoh undangan tema ${item.themeName}`}
                      fill
                      sizes="(max-width: 640px) 45vw, 280px"
                      loading="lazy"
                      className="object-cover"
                    />
                    <span className="absolute top-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[0.5rem] font-semibold tracking-wide text-white uppercase">
                      {PORTFOLIO_LABEL.exampleBadge}
                    </span>
                  </Link>
                  <div className="flex flex-1 flex-col gap-1 p-3">
                    <p className="font-display text-sm leading-tight">{item.themeName}</p>
                    <p className="text-muted text-[0.65rem]">
                      {item.coupleLabel} · {item.city}
                    </p>
                    <p className="text-muted text-[0.6rem]">{item.dateLabel}</p>
                    <Link
                      href={`/portofolio/preview/${item.code}`}
                      className="mt-auto rounded-xl border border-black/10 px-2 py-1.5 text-center text-[0.68rem] font-semibold"
                    >
                      {PORTFOLIO_LABEL.preview}
                    </Link>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}

        <p className="text-muted mt-6 text-xs">{PORTFOLIO_LABEL.soon}</p>
      </main>
      <SiteFooter />
    </>
  );
}
