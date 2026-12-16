import type { Metadata } from 'next';
import Link from 'next/link';
import { marketingOgImage } from '@/lib/seo/jsonld';
import { CatalogBrowser } from '@/components/catalog/CatalogBrowser';
import { CompareBar } from '@/components/marketing/CompareBar';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { FloatingConsult } from '@/components/catalog/FloatingConsult';
import { SocialProofToast } from '@/components/catalog/SocialProofToast';
import { buildCatalogThemes, socialProofFromUsage } from '@/lib/catalog/data';
import { parseCatalogSearch } from '@/lib/catalog/query';
import { buildCatalogRows } from '@/lib/catalog/rows';
import { DESIGN_CUSTOM_WA } from '@/lib/contact';
import { getTranslator } from '@/lib/i18n';
import { getRepositories } from '@/lib/repositories';

const OG_IMAGE = marketingOgImage({
  title: 'Katalog desain undangan digital',
  subtitle: '37 tema beranimasi: adat, islami, floral, minimalis, luxury',
  kind: 'katalog',
});

export const metadata: Metadata = {
  title: 'Desain undangan pernikahan digital — 12 keluarga tema',
  description:
    'Katalog desain undangan pernikahan digital: 12 keluarga tema, 37 template beranimasi penuh, mobile-first. Cari berdasarkan gaya, warna, dan paket, lalu coba langsung.',
  alternates: { canonical: '/design' },
  openGraph: {
    images: [{ url: OG_IMAGE, width: 1200, height: 630 }],
    title: 'Katalog desain undangan digital',
    description:
      'Pilih dari 12 keluarga tema dan 37 template beranimasi. Filter gaya, warna, dan paket; coba demo penuh sebelum memilih.',
    type: 'website',
  },
};

const t = getTranslator('id');

export default async function DesignCatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseCatalogSearch(await searchParams);
  const repositories = getRepositories();
  const records = await repositories.themes.listPublished();
  const themes = buildCatalogThemes(records);
  const rows = buildCatalogRows(themes);
  const socialProof = socialProofFromUsage(themes);

  return (
    <>
      <SiteHeader />
      <main id="konten" className="mx-auto w-full max-w-6xl px-4 pt-6 pb-24 sm:px-6">
        <section className="mt-2 max-w-2xl">
          <h1 className="font-display text-3xl leading-tight sm:text-4xl">
            {t('catalog.title')}{' '}
            <span className="font-script text-primary">{t('catalog.titleAccent')}</span>
          </h1>
          <p className="text-muted mt-2 text-sm">{t('catalog.intro')}</p>
          <Link
            href="/design/kuis"
            data-testid="quiz-cta"
            className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#be123c]/40 bg-[#e11d48]/[0.06] px-4 text-xs font-semibold text-[#be123c]"
          >
            {t('catalog.quizCta')}
          </Link>
        </section>

        <div className="mt-6">
          <CatalogBrowser themes={themes} rows={rows} initialFilters={filters} />
        </div>

        <section id="custom" className="mt-12 rounded-[24px] bg-[#f6f1f3] p-6">
          <h2 className="font-display text-xl">{t('catalog.consultTitle')}</h2>
          <p className="text-muted mt-1 max-w-xl text-sm">{t('catalog.consultBody')}</p>
          <a
            href={DESIGN_CUSTOM_WA}
            target="_blank"
            rel="noreferrer"
            data-testid="catalog-whatsapp"
            className="mt-3 inline-flex min-h-11 items-center rounded-2xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white"
          >
            {t('catalog.whatsappCta')}
          </a>
        </section>

        <FloatingConsult waHref={DESIGN_CUSTOM_WA} />
        <SocialProofToast stats={socialProof} />
      </main>
      <CompareBar />
      <SiteFooter />
    </>
  );
}
