import type { Metadata } from 'next';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { breadcrumbJsonLd, collectionJsonLd, marketingOgImage } from '@/lib/seo/jsonld';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CatalogCard } from '@/components/catalog/CatalogCard';
import { CompareToggle } from '@/components/catalog/CompareToggle';
import { FavoriteButton } from '@/components/catalog/FavoriteButton';
import { EmbeddedDemo } from '@/components/catalog/EmbeddedDemo';
import { CompareBar } from '@/components/marketing/CompareBar';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { ThemeGallery } from '@/components/catalog/ThemeGallery';
import { COLOR_CHIPS } from '@/lib/catalog/colors';
import { buildCatalogThemes } from '@/lib/catalog/data';
import { publishedThemeSlugs } from '@/lib/catalog/static-params';
import { GAYA_CHIPS, themeColorFamilies } from '@/lib/catalog/query';
import { waLinkFor } from '@/lib/contact';
import { getTranslator } from '@/lib/i18n';
import { formatRupiah } from '@/lib/marketing/plan-matrix';
import { getRepositories } from '@/lib/repositories';
import { hasTheme } from '@/themes/_core/registry';
import type { PlanTier } from '@/types/dto';

const t = getTranslator('id');

/** "2027-06-12" → "Juni 2027" untuk kartu portofolio. */
function formatMonth(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(date);
}

const TIER_LABEL = {
  basic: 'Basic',
  premium: 'Premium',
  eksklusif: 'Eksklusif',
  luxury: 'Luxury',
} as const;

const TIER_ORDER: Record<PlanTier, number> = {
  basic: 0,
  premium: 1,
  eksklusif: 2,
  luxury: 3,
};

/** Label manusia untuk id pembuka internal (docs/19 §A); jangan tampilkan slug mentah. */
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

/** Ambang bukti sosial per tema (docs/21 §1.2): di bawah ini angkanya disembunyikan. */
const USAGE_MIN = 5;

const GAYA_LABEL = new Map(GAYA_CHIPS.map((chip) => [chip.id, chip.label]));
const WARNA_LABEL = new Map(COLOR_CHIPS.map((chip) => [chip.id, chip.label]));

export async function generateStaticParams() {
  // Tidak boleh menggagalkan seluruh build bila database tidak terjangkau.
  return (await publishedThemeSlugs()).map((slug) => ({ slug }));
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

  const repositories = getRepositories();
  const records = await repositories.themes.listPublished();
  const themes = buildCatalogThemes(records);
  const theme = themes.find((item) => item.slug === slug);
  if (!theme) notFound();

  const plans = await repositories.plans.listActive();
  // Paket yang bisa dipakai tema ini: paket minimum tema dan di atasnya.
  const availablePlans = plans
    .filter((plan) => TIER_ORDER[plan.tier] >= TIER_ORDER[theme.tier])
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const cheapest = availablePlans[0];

  const gayaTags = theme.category.filter((id) => GAYA_LABEL.has(id));
  const warnaFamilies = themeColorFamilies(theme);

  // Blok "Dipakai oleh" (docs/21 §1.9): HANYA undangan aktif yang pemiliknya
  // memberi izin eksplisit. Bila kosong, seluruh blok disembunyikan.
  const portfolio = await repositories.invitations
    .listPortfolioByTheme(theme.slug, 6)
    .catch(() => []);

  const similar = themes
    .filter(
      (item) =>
        item.slug !== theme.slug &&
        (item.category.some((category) => theme.category.includes(category)) ||
          item.tags.some((tag) => theme.tags.includes(tag))),
    )
    .slice(0, 4);

  const waHref = waLinkFor(
    `Halo, saya mau pesan undangan dengan desain ${theme.name} [${TIER_LABEL[theme.tier]}], mohon dibantu.`,
  );
  // CTA utama menuju onboarding tanpa kata sandi (Fase 25B). Alur lama
  // `/configuration/new?theme=` tetap hidup untuk pengguna yang sudah punya akun.
  const createHref = `/design/buat/${theme.slug}`;
  const advancedHref = `/configuration/new?theme=${theme.slug}`;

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

        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div>
            <ThemeGallery theme={theme} />
          </div>

          <div className="space-y-6">
            <div>
              <h1 className="font-display text-3xl leading-tight">{theme.name}</h1>
              <p className="text-muted mt-2 text-sm">{theme.description}</p>
              {theme.usageCount30d >= USAGE_MIN ? (
                <p className="mt-2 text-xs font-medium text-emerald-700" data-testid="detail-usage">
                  {t('catalog.usageCount', { count: theme.usageCount30d })}
                </p>
              ) : null}
              <div className="mt-3 flex flex-wrap items-center gap-2" data-testid="detail-actions">
                <CompareToggle slug={theme.slug} />
                <FavoriteButton slug={theme.slug} className="border border-black/10" />
              </div>
            </div>

            {/* "Buat undangan" sudah jadi CTA utama di galeri (ThemeGallery),
                jadi di sini hanya jalur kedua docs/21 §1.6: pesan via WhatsApp. */}
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              data-testid="detail-whatsapp"
              className="flex min-h-12 items-center justify-center rounded-2xl border border-emerald-700 px-5 text-sm font-semibold text-emerald-800"
            >
              {t('catalog.orderWhatsapp')}
            </a>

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

            {availablePlans.length > 0 ? (
              <section data-testid="detail-plans">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-lg">{t('catalog.availableIn')}</h2>
                  <Link
                    href="/pricelist"
                    className="text-muted text-xs underline underline-offset-4"
                    data-testid="detail-compare-plans"
                  >
                    {t('catalog.comparePlans')}
                  </Link>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {availablePlans.map((plan) => (
                    <li
                      key={plan.tier}
                      className="flex items-center justify-between gap-2 rounded-xl bg-black/[0.03] px-3 py-2 text-xs"
                    >
                      <span className="font-semibold">{TIER_LABEL[plan.tier]}</span>
                      <span className="text-muted tabular-nums">
                        {formatRupiah(plan.price)}
                        {/* Harga coret tetap kontras AA di atas latar berwarna tipis:
                            jangan pakai text-muted/opacity yang menurunkan rasio. */}
                        {plan.priceBefore && plan.priceBefore > plan.price ? (
                          <s className="ml-1.5 text-black/70">{formatRupiah(plan.priceBefore)}</s>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-muted mt-1.5 text-[0.68rem]">
                  {t('catalog.priceFrom', {
                    price: formatRupiah(cheapest?.price ?? 0),
                  })}
                </p>
              </section>
            ) : null}

            {gayaTags.length > 0 || warnaFamilies.length > 0 ? (
              <section data-testid="detail-tags">
                <h2 className="font-display text-lg">{t('catalog.tagTitle')}</h2>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {gayaTags.map((id) => (
                    <li key={`gaya-${id}`}>
                      <Link
                        href={`/design?gaya=${id}`}
                        data-testid={`detail-gaya-${id}`}
                        className="inline-flex min-h-9 items-center rounded-full border border-black/10 bg-white px-3 text-xs font-medium"
                      >
                        {GAYA_LABEL.get(id)}
                      </Link>
                    </li>
                  ))}
                  {warnaFamilies.map((id) => (
                    <li key={`warna-${id}`}>
                      <Link
                        href={`/design?warna=${id}`}
                        data-testid={`detail-warna-${id}`}
                        className="inline-flex min-h-9 items-center rounded-full border border-black/10 bg-white px-3 text-xs font-medium"
                      >
                        {WARNA_LABEL.get(id)}
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="text-muted mt-1.5 text-[0.68rem]">
                  {t('catalog.colorCount', { count: theme.variants.length })}
                </p>
              </section>
            ) : null}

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
              <p className="text-muted mt-1 text-xs" data-testid="detail-opening">
                {OPENING_LABEL[theme.opening] ?? t('catalog.openingFade')}
              </p>
            </section>
          </div>
        </div>

        <section className="mt-12 rounded-[24px] bg-[#f6f1f3] p-6" data-testid="detail-steps">
          <h2 className="font-display text-xl">{t('catalog.stepsTitle')}</h2>
          <ol className="mt-3 grid gap-3 sm:grid-cols-3">
            {[
              { title: t('catalog.step1Title'), body: t('catalog.step1Body') },
              { title: t('catalog.step2Title'), body: t('catalog.step2Body') },
              { title: t('catalog.step3Title'), body: t('catalog.step3Body') },
            ].map((step, index) => (
              <li key={step.title} className="rounded-2xl bg-white/70 p-4">
                <span className="text-primary font-display text-lg">{index + 1}</span>
                <p className="mt-1 text-sm font-semibold">{step.title}</p>
                <p className="text-muted mt-1 text-xs">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <EmbeddedDemo
          slug={theme.slug}
          variantId={theme.variants[0]?.id}
          themeName={theme.name}
          poster={theme.variants[0]?.image ?? theme.previewImage}
        />

        {portfolio.length > 0 ? (
          <section className="mt-12" data-testid="detail-portfolio">
            <h2 className="font-display text-xl">{t('catalog.usedBy')}</h2>
            <p className="text-muted mt-1 text-xs">{t('catalog.usedByNote')}</p>
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {portfolio.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`/${item.slug}`}
                    className="block rounded-2xl border border-black/10 bg-white p-3"
                    data-testid={`portfolio-${item.slug}`}
                  >
                    <p className="truncate text-sm font-semibold">
                      {item.brideName} &amp; {item.groomName}
                    </p>
                    <p className="text-muted mt-0.5 text-[0.68rem]">
                      {item.eventDate ? formatMonth(item.eventDate) : t('catalog.usedByNoDate')}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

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

        <section className="mt-12 rounded-[24px] bg-black p-6 text-white" data-testid="detail-cta">
          <h2 className="font-display text-xl">{t('catalog.closingTitle')}</h2>
          <p className="mt-1 max-w-xl text-sm text-white/70">{t('catalog.closingBody')}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href={createHref}
              className="inline-flex min-h-11 items-center rounded-2xl bg-white px-5 text-sm font-semibold text-black"
            >
              {t('catalog.createWithTheme')}
            </Link>
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center rounded-2xl border border-white/30 px-5 text-sm font-semibold"
            >
              {t('catalog.whatsappCta')}
            </a>
          </div>
          <p className="mt-3 text-[0.68rem] text-white/60">
            Sudah punya akun?{' '}
            <Link
              href={advancedHref}
              className="underline underline-offset-4"
              data-testid="detail-create-account"
            >
              Buat langsung dari dasbor
            </Link>
          </p>
        </section>
      </main>
      <CompareBar />
      <SiteFooter />
    </>
  );
}
