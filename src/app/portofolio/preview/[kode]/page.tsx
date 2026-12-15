import type { Metadata } from 'next';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { breadcrumbJsonLd, marketingOgImage } from '@/lib/seo/jsonld';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { UseThemeButton } from '@/components/marketing/UseThemeButton';
import { withDemoPhotos } from '@/lib/demo/photos';
import { MOCK_RAW_CONTENT_A } from '@/lib/repositories/mock/data';
import { contentSchema } from '@/lib/zod-schemas/content';
import { ThemeRenderer } from '@/themes/_core/ThemeRenderer';
import { getCoverComponent } from '@/themes/_core/cover-registry.server';
import { getThemeManifest, hasTheme } from '@/themes/_core/registry';
import type { PublicInvitationDTO } from '@/types/dto';

const SECTION_ORDER = [
  'cover',
  'hero',
  'quote',
  'couple',
  'countdown',
  'events',
  'location',
  'story',
  'gallery',
  'rsvp',
  'wishes',
  'gift',
  'dresscode',
  'closing',
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ kode: string }>;
}): Promise<Metadata> {
  const { kode } = await params;
  if (!hasTheme(kode)) return { title: 'Pratinjau tidak ditemukan' };
  const manifest = getThemeManifest(kode);
  return {
    title: `Pratinjau portofolio — ${manifest.name}`,
    description: `Pratinjau undangan contoh tema ${manifest.name} (pasangan demo Laras & Bima) dalam bingkai ponsel.`,
    robots: { index: false, follow: true },
    openGraph: {
      images: [
        {
          url: marketingOgImage({
            title: `Pratinjau tema ${manifest.name}`,
            subtitle: 'Contoh undangan dari portofolio',
            kind: 'portofolio',
          }),
          width: 1200,
          height: 630,
        },
      ],
    },
  };
}

/**
 * Pratinjau portofolio (docs/14 §4) dalam bingkai HP.
 * Isinya undangan demo resmi platform (Laras & Bima) — bukan undangan klien —
 * dan kartu/panelnya menyebut hal itu secara terbuka.
 */
export default async function PortfolioPreviewPage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  if (!hasTheme(kode)) notFound();
  const manifest = getThemeManifest(kode);
  const session = await getSessionUser();

  const demo: PublicInvitationDTO = {
    id: '88888888-8888-4888-8888-888888888888',
    slug: 'portofolio',
    themeSlug: manifest.slug,
    plan: manifest.tier,
    status: 'trial',
    lang: 'id',
    content: withDemoPhotos(contentSchema.parse(MOCK_RAW_CONTENT_A)),
    design: {},
    sectionOrder: SECTION_ORDER,
    sectionVisible: { video: false, livestream: false },
    music: {},
    isIndexable: false,
    isPrivate: false,
  };

  return (
    <>
      <JsonLdScript
        id="ld-preview-breadcrumb"
        data={breadcrumbJsonLd([
          { name: 'Beranda', path: '/' },
          { name: 'Portofolio', path: '/portofolio' },
          { name: manifest.name, path: `/portofolio/preview/${kode}` },
        ])}
      />
      <SiteHeader />
      <main id="konten" className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <Link href="/portofolio" className="text-muted text-xs underline underline-offset-4">
          ← Semua portofolio
        </Link>

        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="min-w-0">
            <div
              className="mx-auto w-full max-w-[24rem] overflow-hidden rounded-[2rem] border border-black/10 bg-[#1b1418] p-2 shadow-[0_30px_60px_-40px_rgba(0,0,0,0.6)]"
              data-testid="portfolio-preview-frame"
            >
              <div className="max-h-[80dvh] overflow-x-hidden overflow-y-auto rounded-[1.6rem]">
                <ThemeRenderer
                  invitation={demo}
                  coverComponent={getCoverComponent(demo.themeSlug)}
                />
              </div>
            </div>
            <p className="text-muted mt-2 text-center text-[0.65rem]">
              Gulir di dalam bingkai untuk melihat seluruh undangan.
            </p>
          </div>

          <aside className="min-w-0 space-y-3">
            <div className="rounded-[22px] border border-black/5 bg-white p-4">
              <span className="inline-flex rounded-full bg-black/70 px-2 py-0.5 text-[0.5rem] font-semibold tracking-wide text-white uppercase">
                Contoh undangan
              </span>
              <h1 className="font-display mt-2 text-xl leading-tight">{manifest.name}</h1>
              <p className="text-muted mt-1 text-xs leading-relaxed">{manifest.description}</p>
              <dl className="text-muted mt-3 space-y-1 text-[0.7rem]">
                <div className="flex justify-between gap-2">
                  <dt>Pasangan</dt>
                  <dd className="text-ink font-medium">Laras &amp; Bima (demo)</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Kota</dt>
                  <dd className="text-ink font-medium">Bandung</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Tanggal</dt>
                  <dd className="text-ink font-medium">12 Juni 2027</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Paket tema</dt>
                  <dd className="text-ink font-medium capitalize">{manifest.tier}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-[22px] border border-black/5 bg-white p-4">
              <p className="text-xs font-semibold">Suka tampilan ini?</p>
              <p className="text-muted mt-1 text-[0.7rem]">
                Pakai tema yang sama untuk undangan Anda; isinya bisa diganti kapan saja.
              </p>
              <div className="mt-2 flex flex-col gap-1.5">
                <UseThemeButton
                  themeSlug={manifest.slug}
                  themeName={manifest.name}
                  isLoggedIn={Boolean(session)}
                  loginHref={`/login?next=${encodeURIComponent(
                    `/configuration/new?theme=${manifest.slug}`,
                  )}`}
                />
                <Link
                  href={`/design/${manifest.slug}`}
                  className="rounded-xl border border-black/10 px-3 py-1.5 text-center text-[0.7rem] font-semibold"
                >
                  Lihat detail tema
                </Link>
              </div>
            </div>

            <p className="text-muted text-[0.65rem] leading-relaxed">
              Pratinjau ini memakai data demo platform. Undangan klien hanya ditampilkan di sini
              bila pemiliknya memberi izin tertulis.
            </p>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
