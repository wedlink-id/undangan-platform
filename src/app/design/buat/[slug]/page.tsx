import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { OnboardingForm } from '@/app/design/buat/[slug]/onboarding-form';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { buildCatalogThemes } from '@/lib/catalog/data';
import { publishedThemeSlugs } from '@/lib/catalog/static-params';
import { getTranslator } from '@/lib/i18n';
import { getRepositories } from '@/lib/repositories';
import { hasTheme } from '@/themes/_core/registry';
import { turnstileSiteKey } from '@/lib/captcha/turnstile';

const t = getTranslator('id');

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
  return {
    title: `Buat undangan dengan tema ${theme.name}`,
    description: `Undangan ${theme.name} langsung jadi. Isi nama dan email, tanpa kata sandi.`,
    // Halaman konversi pribadi; jangan diindeks agar tidak bersaing dengan detail tema.
    robots: { index: false },
    alternates: { canonical: `/design/buat/${theme.slug}` },
  };
}

/**
 * Onboarding tanpa hambatan (Fase 25B, docs/21 §3).
 * Satu layar: nama pasangan + email (+ tanggal opsional) → undangan trial jadi.
 */
export default async function OnboardingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ opsi?: string; nama?: string }>;
}) {
  const { slug } = await params;
  const { opsi, nama } = await searchParams;
  // Nama dari demo hero (Fase 26A) mengisi field otomatis; batasi panjangnya.
  const defaultCoupleName = (nama ?? '').trim().slice(0, 80);
  if (!hasTheme(slug)) notFound();

  const records = await getRepositories().themes.listPublished();
  const theme = buildCatalogThemes(records).find((item) => item.slug === slug);
  if (!theme) notFound();

  const poster = theme.variants[0]?.image ?? theme.previewImage;

  return (
    <>
      <SiteHeader />
      <main id="konten" className="mx-auto w-full max-w-4xl px-4 pt-6 pb-24 sm:px-6">
        <Link
          href={`/design/${theme.slug}`}
          className="text-muted text-xs underline underline-offset-4"
          data-testid="onboarding-back"
        >
          ← {t('catalog.backToDetail')}
        </Link>

        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="order-2 lg:order-1">
            <h1 className="font-display text-3xl leading-tight">{t('onboarding.title')}</h1>
            <p className="text-muted mt-2 max-w-md text-sm">{t('onboarding.lead')}</p>

            <div className="mt-5 rounded-[24px] border border-black/10 bg-white p-4">
              <OnboardingForm
                themeSlug={theme.slug}
                themeName={theme.name}
                optionsParam={opsi ?? ''}
                defaultCoupleName={defaultCoupleName}
                turnstileSiteKey={turnstileSiteKey()}
              />
            </div>

            <ol className="mt-5 grid gap-2 text-xs sm:grid-cols-3" data-testid="onboarding-steps">
              {[t('catalog.step1Title'), t('catalog.step2Title'), t('catalog.step3Title')].map(
                (label, index) => (
                  <li key={label} className="rounded-2xl bg-black/[0.03] p-3">
                    <span className="text-primary font-display">{index + 1}</span>
                    <p className="mt-0.5 font-semibold">{label}</p>
                  </li>
                ),
              )}
            </ol>
          </div>

          <aside className="order-1 lg:order-2">
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[24px] border border-black/10 bg-[#f5f5f4]">
              <Image
                src={poster}
                alt={t('catalog.imageAlt', { name: theme.name })}
                fill
                unoptimized
                sizes="(max-width: 1024px) 100vw, 352px"
                priority
                className="object-cover"
                data-testid="onboarding-poster"
              />
            </div>
            <p
              className="mt-2 text-center text-xs font-semibold"
              data-testid="onboarding-theme-name"
            >
              {theme.name}
            </p>
            <p className="text-muted text-center text-[0.68rem]">{t('onboarding.posterNote')}</p>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
