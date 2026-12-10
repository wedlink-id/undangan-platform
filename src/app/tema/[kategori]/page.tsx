import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CatalogCard } from '@/components/catalog/CatalogCard';
import { FaqAccordion } from '@/components/marketing/FaqAccordion';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { Eyebrow } from '@/components/marketing/ui';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { buildCatalogThemes } from '@/lib/catalog/data';
import { getRepositories } from '@/lib/repositories';
import { THEME_CATEGORY_PAGES, findThemeCategory, themesForCategory } from '@/lib/seo/categories';
import { breadcrumbJsonLd, collectionJsonLd, faqJsonLd, marketingOgImage } from '@/lib/seo/jsonld';

/**
 * Dirender per permintaan, bukan saat build.
 *
 * Isi halaman ini berasal dari tabel `themes`. Bila halaman diprerender, satu
 * gangguan jaringan ke Supabase saat `next build` menggagalkan seluruh deploy.
 * Daftar kategori sendiri tetap statis (`THEME_CATEGORY_PAGES`); yang dinamis
 * hanya daftar temanya, dan hasilnya ringan (satu query kecil).
 */
export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ kategori: string }>;
}): Promise<Metadata> {
  const { kategori } = await params;
  const page = findThemeCategory(kategori);
  if (!page) return { title: 'Kategori tidak ditemukan' };

  const title = `${page.title} ${page.titleAccent} — katalog tema`;
  const description = page.lead;

  return {
    title,
    description,
    alternates: { canonical: `/tema/${page.slug}` },
    openGraph: {
      title,
      description,
      type: 'website',
      images: [
        {
          url: marketingOgImage({
            title: `${page.title} ${page.titleAccent}`,
            subtitle: page.eyebrow,
            kind: 'kategori',
          }),
          width: 1200,
          height: 630,
        },
      ],
    },
  };
}

export default async function ThemeCategoryPage({
  params,
}: {
  params: Promise<{ kategori: string }>;
}) {
  const { kategori } = await params;
  const page = findThemeCategory(kategori);
  if (!page) notFound();

  const records = await getRepositories().themes.listPublished();
  const themes = buildCatalogThemes(records);
  const matched = themesForCategory(themes, page);

  const breadcrumbs = [
    { name: 'Beranda', path: '/' },
    { name: 'Katalog desain', path: '/design' },
    { name: page.title + ' ' + page.titleAccent, path: `/tema/${page.slug}` },
  ];

  return (
    <>
      <JsonLdScript
        id="ld-category"
        data={collectionJsonLd({
          name: `${page.title} ${page.titleAccent}`,
          description: page.lead,
          path: `/tema/${page.slug}`,
          items: matched.map((theme) => ({ name: theme.name, path: `/design/${theme.slug}` })),
        })}
      />
      <JsonLdScript id="ld-category-breadcrumb" data={breadcrumbJsonLd(breadcrumbs)} />
      <JsonLdScript id="ld-category-faq" data={faqJsonLd(page.faq)} />

      <SiteHeader />
      <main id="konten" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <nav
          aria-label="Remah roti"
          className="text-muted mb-3 flex flex-wrap items-center gap-1 text-[0.68rem]"
        >
          <Link href="/" className="hover:text-ink">
            Beranda
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/design" className="hover:text-ink">
            Desain
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink">{page.eyebrow}</span>
        </nav>

        <Eyebrow>{page.eyebrow}</Eyebrow>
        <h1 className="font-display mt-1.5 max-w-2xl text-3xl leading-tight text-balance sm:text-4xl">
          {page.title} <span className="font-script text-primary">{page.titleAccent}</span>
        </h1>
        <p className="text-muted mt-2 max-w-2xl text-sm leading-relaxed">{page.lead}</p>

        <ul className="mt-4 grid gap-2 sm:grid-cols-3">
          {page.points.map((point) => (
            <li key={point} className="rounded-2xl bg-white p-3 text-[0.72rem] ring-1 ring-black/5">
              {point}
            </li>
          ))}
        </ul>

        <section aria-labelledby="kategori-tema" className="mt-7">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="kategori-tema" className="font-display text-xl">
              {matched.length} tema di kategori ini
            </h2>
            <Link
              href="/design"
              className="text-primary text-xs font-semibold underline underline-offset-4"
            >
              Lihat semua desain →
            </Link>
          </div>

          {matched.length === 0 ? (
            <p className="text-muted mt-3 rounded-2xl border border-dashed border-black/15 p-6 text-center text-sm">
              Belum ada tema yang cocok. Lihat{' '}
              <Link href="/design" className="text-primary underline underline-offset-4">
                seluruh katalog
              </Link>
              .
            </p>
          ) : (
            <ul
              className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
              data-testid="category-grid"
            >
              {matched.map((theme, index) => (
                <li key={theme.slug}>
                  <CatalogCard theme={theme} priority={index < 4} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-6 flex flex-wrap gap-1.5">
          {THEME_CATEGORY_PAGES.filter((item) => item.slug !== page.slug).map((item) => (
            <Link
              key={item.slug}
              href={`/tema/${item.slug}`}
              className="text-muted rounded-full border border-black/10 bg-white px-3 py-1.5 text-[0.7rem]"
            >
              {item.eyebrow}
            </Link>
          ))}
        </div>

        <FaqAccordion
          id="faq-kategori"
          items={page.faq}
          title={`Pertanyaan soal tema ${page.slug}`}
        />
      </main>
      <SiteFooter />
    </>
  );
}
