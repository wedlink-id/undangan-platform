import type { Metadata } from 'next';
import Link from 'next/link';
import { CatalogBrowser } from '@/components/catalog/CatalogBrowser';
import { FloatingConsult } from '@/components/catalog/FloatingConsult';
import { SocialProofToast } from '@/components/catalog/SocialProofToast';
import { buildCatalogThemes, socialProofFromUsage } from '@/lib/catalog/data';
import { parseCatalogSearch } from '@/lib/catalog/query';
import { buildCatalogRows } from '@/lib/catalog/rows';
import { DESIGN_CUSTOM_WA } from '@/lib/contact';
import { getTranslator } from '@/lib/i18n';
import { getRepositories } from '@/lib/repositories';

export const metadata: Metadata = {
  title: 'Desain undangan pernikahan digital — 12 keluarga tema',
  description:
    'Katalog desain undangan pernikahan digital: 12 keluarga tema, 37 template beranimasi penuh, mobile-first. Cari berdasarkan gaya, warna, dan paket, lalu coba langsung.',
  alternates: { canonical: '/design' },
  openGraph: {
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
    <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-24 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="font-script text-primary text-2xl">
          Undangan Digital
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/design" className="font-medium underline underline-offset-4">
            Desain
          </Link>
          <Link href="/pricelist" className="text-muted hover:text-ink">
            Harga
          </Link>
          <Link
            href="/configuration"
            className="rounded-full bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 py-2 text-xs font-semibold text-white"
          >
            Masuk dasbor
          </Link>
        </nav>
      </header>

      <section className="mt-6 max-w-2xl">
        <h1 className="font-display text-3xl leading-tight sm:text-4xl">
          {t('catalog.title')}{' '}
          <span className="font-script text-primary">{t('catalog.titleAccent')}</span>
        </h1>
        <p className="text-muted mt-2 text-sm">{t('catalog.intro')}</p>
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
          className="mt-3 inline-flex rounded-2xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white"
        >
          {t('catalog.whatsappCta')}
        </a>
      </section>

      <FloatingConsult waHref={DESIGN_CUSTOM_WA} />
      <SocialProofToast stats={socialProof} />
    </main>
  );
}
