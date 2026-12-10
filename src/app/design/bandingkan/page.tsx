import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { CompareBar } from '@/components/marketing/CompareBar';
import { CompareSync } from '@/components/catalog/CompareSync';
import { CompareToggle } from '@/components/catalog/CompareToggle';
import { FavoriteButton } from '@/components/catalog/FavoriteButton';
import { buildCatalogThemes } from '@/lib/catalog/data';
import { compareSearch, parseCompareParam, resolveCompareThemes } from '@/lib/catalog/compare';
import { getTranslator } from '@/lib/i18n';
import { formatRupiah } from '@/lib/marketing/plan-matrix';
import { getRepositories } from '@/lib/repositories';
import { SECTION_LABEL } from '@/themes/_core/layouts';
import type { CatalogTheme } from '@/lib/catalog/types';
import type { PlanTier } from '@/types/dto';

const t = getTranslator('id');

const TIER_LABEL: Record<PlanTier, string> = {
  basic: 'Basic',
  premium: 'Premium',
  eksklusif: 'Eksklusif',
  luxury: 'Luxury',
};

const TIER_ORDER: Record<PlanTier, number> = {
  basic: 0,
  premium: 1,
  eksklusif: 2,
  luxury: 3,
};

const OPENING_LABEL: Record<string, string> = {
  door: 'Pintu terbuka',
  envelope: 'Amplop dibuka',
  curtain: 'Tirai terbuka',
  book: 'Buku terbuka',
  gate: 'Gerbang membelah',
  scroll: 'Gulir lembut',
  'character-select': 'Pilih karakter',
  fade: 'Pudar lembut',
};

export const metadata: Metadata = {
  title: 'Bandingkan desain undangan',
  description:
    'Bandingkan hingga tiga desain undangan berdampingan: mockup, paket, harga mulai, varian warna, dan bagian undangan.',
  alternates: { canonical: '/design/bandingkan' },
  robots: { index: false, follow: true },
};

function featureRow(theme: CatalogTheme): string {
  return theme.supports
    .map((section) => SECTION_LABEL[section] ?? section)
    .filter(Boolean)
    .join(' · ');
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const slugs = parseCompareParam(params.banding);

  const repositories = getRepositories();
  const records = await repositories.themes.listPublished();
  const themes = buildCatalogThemes(records);
  const selected = resolveCompareThemes(themes, slugs);
  const plans = await repositories.plans.listActive();

  /** Harga mulai = paket termurah yang bisa memakai tema ini. */
  const priceFor = (theme: CatalogTheme): number | null => {
    const available = plans
      .filter((plan) => TIER_ORDER[plan.tier] >= TIER_ORDER[theme.tier])
      .sort((a, b) => a.price - b.price);
    return available[0]?.price ?? null;
  };

  const enough = selected.length >= 2;

  return (
    <>
      <SiteHeader />
      <CompareSync hasSelection={slugs.length > 0} />
      <main id="konten" className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6">
        <Link
          href="/design"
          className="text-muted text-xs underline underline-offset-4"
          data-testid="compare-back"
        >
          ← {t('catalog.compareBack')}
        </Link>

        <section className="mt-3 max-w-2xl">
          <h1 className="font-display text-3xl leading-tight sm:text-4xl">
            {t('catalog.compareTitle')}
          </h1>
          <p className="text-muted mt-2 text-sm">{t('catalog.compareIntro')}</p>
        </section>

        {selected.length === 0 ? (
          <div
            data-testid="compare-empty"
            className="mt-6 rounded-[24px] border border-dashed border-black/15 bg-white/70 p-8 text-center"
          >
            <p className="font-display text-lg">{t('catalog.compareEmpty')}</p>
            <Link
              href="/design"
              className="mt-4 inline-flex min-h-11 items-center rounded-2xl bg-black px-5 text-sm font-semibold text-white"
            >
              {t('catalog.compareBack')}
            </Link>
          </div>
        ) : (
          <>
            {!enough ? (
              <p className="text-muted mt-4 text-xs" data-testid="compare-hint">
                {t('catalog.compareEmpty')}
              </p>
            ) : null}

            <div className="mt-5 overflow-x-auto pb-2" data-testid="compare-table">
              <table className="w-full min-w-[42rem] border-separate border-spacing-x-2 border-spacing-y-0 text-left text-sm">
                <caption className="sr-only">{t('catalog.compareTitle')}</caption>
                <thead>
                  <tr>
                    <th scope="col" className="w-32 align-bottom">
                      <span className="sr-only">{t('catalog.compareRow')}</span>
                    </th>
                    {selected.map((theme) => (
                      <th
                        key={theme.slug}
                        scope="col"
                        className="w-1/3 min-w-[13rem] rounded-t-2xl bg-white p-3 align-top"
                        data-testid={`compare-column-${theme.slug}`}
                      >
                        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#f5f5f4]">
                          <Image
                            src={theme.variants[0]?.image ?? theme.previewImage}
                            alt={t('catalog.imageAlt', { name: theme.name })}
                            fill
                            unoptimized
                            sizes="(max-width: 768px) 50vw, 280px"
                            className="object-cover"
                          />
                        </div>
                        <div className="mt-2 flex items-start justify-between gap-1">
                          <Link
                            href={`/design/${theme.slug}`}
                            className="font-display text-base leading-tight underline-offset-4 hover:underline"
                            data-testid={`compare-name-${theme.slug}`}
                          >
                            {theme.name}
                          </Link>
                          <FavoriteButton slug={theme.slug} />
                        </div>
                        <Link
                          href={`/design/bandingkan${compareSearch(
                            slugs.filter((slug) => slug !== theme.slug),
                          )}`}
                          data-testid={`compare-remove-${theme.slug}`}
                          className="mt-1 inline-block text-[0.65rem] font-semibold text-[#e11d48] underline underline-offset-4"
                        >
                          {t('catalog.compareRemove')}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="[&>tr>td]:bg-white [&>tr>th]:bg-white">
                  <tr>
                    <th scope="row" className="p-3 align-top text-xs font-semibold">
                      {t('catalog.compareRowTier')}
                    </th>
                    {selected.map((theme) => (
                      <td key={theme.slug} className="p-3 align-top text-xs font-semibold">
                        {TIER_LABEL[theme.tier]}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="p-3 align-top text-xs font-semibold">
                      {t('catalog.compareRowPrice')}
                    </th>
                    {selected.map((theme) => {
                      const price = priceFor(theme);
                      return (
                        <td
                          key={theme.slug}
                          className="p-3 align-top text-xs tabular-nums"
                          data-testid={`compare-price-${theme.slug}`}
                        >
                          {price === null ? '—' : formatRupiah(price)}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row" className="p-3 align-top text-xs font-semibold">
                      {t('catalog.compareRowFeatures')}
                    </th>
                    {selected.map((theme) => (
                      <td key={theme.slug} className="p-3 align-top text-[0.72rem] leading-relaxed">
                        {featureRow(theme)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="p-3 align-top text-xs font-semibold">
                      {t('catalog.compareRowVariants')}
                    </th>
                    {selected.map((theme) => (
                      <td key={theme.slug} className="p-3 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {theme.variants.slice(0, 6).map((variant) => (
                            <span
                              key={variant.id}
                              title={variant.name}
                              className="size-4 rounded-full border border-black/15"
                              style={{ backgroundColor: variant.swatches[0] ?? theme.palette[0] }}
                            />
                          ))}
                          <span className="text-muted ml-1 text-[0.65rem]">
                            {theme.variants.length} varian
                          </span>
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="p-3 align-top text-xs font-semibold">
                      {t('catalog.compareRowSections')}
                    </th>
                    {selected.map((theme) => (
                      <td key={theme.slug} className="p-3 align-top text-[0.72rem]">
                        {theme.supports.length} bagian
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="p-3 align-top text-xs font-semibold">
                      {t('catalog.compareRowOpening')}
                    </th>
                    {selected.map((theme) => (
                      <td
                        key={theme.slug}
                        className="p-3 align-top text-[0.72rem]"
                        data-testid={`compare-opening-${theme.slug}`}
                      >
                        {OPENING_LABEL[theme.opening] ?? t('catalog.openingFade')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="rounded-b-2xl p-3 align-top text-xs font-semibold">
                      {t('catalog.compareRowUsage')}
                    </th>
                    {selected.map((theme) => (
                      <td
                        key={theme.slug}
                        className="rounded-b-2xl p-3 align-top text-[0.72rem]"
                        data-testid={`compare-usage-${theme.slug}`}
                      >
                        {theme.usageCount30d.toLocaleString('id-ID')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="p-3" />
                    {selected.map((theme) => (
                      <td key={theme.slug} className="p-3">
                        <CompareToggle slug={theme.slug} />
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
      <CompareBar />
      <SiteFooter />
    </>
  );
}
