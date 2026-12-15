import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { UseThemeButton } from '@/components/marketing/UseThemeButton';
import { getSessionUser } from '@/lib/auth/session';
import { withDemoPhotos } from '@/lib/demo/photos';
import { contentSchema } from '@/lib/zod-schemas/content';
import { MOCK_RAW_CONTENT_A } from '@/lib/repositories/mock/data';
import { ThemeRenderer } from '@/themes/_core/ThemeRenderer';
import { getCoverComponent } from '@/themes/_core/cover-registry.server';
import { getThemeManifest, hasTheme } from '@/themes/_core/registry';
import { DisplayOptionsPanel } from '@/components/catalog/DisplayOptionsPanel';
import { parseOptionsParam, resolveThemeOptions } from '@/themes/_core/options';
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
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!hasTheme(slug)) return { title: 'Desain tidak ditemukan' };
  const manifest = getThemeManifest(slug);
  return {
    title: `Demo ${manifest.name}`,
    description: `Coba desain undangan ${manifest.name} dengan data contoh Laras & Bima.`,
    robots: { index: false, follow: true },
  };
}

export default async function ThemeDemoPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ varian?: string; mockup?: string; opsi?: string }>;
}) {
  const { slug } = await params;
  if (!hasTheme(slug)) notFound();
  const manifest = getThemeManifest(slug);
  const session = await getSessionUser();
  const query = await searchParams;

  // Varian warna (docs/12 §3) — id divalidasi terhadap manifest, bukan input bebas.
  const colorway =
    query.varian && manifest.colorways?.find((item) => item.id === query.varian)
      ? query.varian
      : undefined;
  // Opsi tampilan (Fase 25C): divalidasi terhadap manifest tema aktif, jadi
  // nilai dari tema lain atau kunci asing tidak pernah ikut dipakai.
  const optionValues = resolveThemeOptions(manifest.options, parseOptionsParam(query.opsi));
  // Mode mockup: tanpa bar demo agar tangkapan layar bersih (docs/12 §5).
  const mockupMode = query.mockup === '1';

  const demo: PublicInvitationDTO = {
    id: '99999999-9999-4999-8999-999999999999',
    slug: 'demo',
    themeSlug: manifest.slug,
    plan: manifest.tier,
    status: 'trial',
    lang: 'id',
    content: withDemoPhotos(contentSchema.parse(MOCK_RAW_CONTENT_A)),
    design: {
      ...(colorway ? { colorwayId: colorway } : {}),
      ...(manifest.options ? { options: optionValues } : {}),
    },
    sectionOrder: SECTION_ORDER,
    sectionVisible: { video: false, livestream: false },
    music: {},
    isIndexable: false,
    isPrivate: false,
  };

  const meta = demo.content.couple;

  return (
    <div className="min-h-dvh bg-[#1b1418]">
      {mockupMode ? null : (
        <div className="relative z-[60] flex flex-wrap items-center justify-between gap-2 bg-black/90 px-4 py-2 text-white">
          <div className="min-w-0">
            <p className="text-[0.6rem] tracking-[0.2em] text-white/60 uppercase">Demo desain</p>
            <p className="truncate text-sm font-semibold">
              {manifest.name} · {meta.bride.name} &amp; {meta.groom.name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/design/${manifest.slug}`}
              className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold"
            >
              Detail
            </Link>
            <Link
              href="/design"
              className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold"
            >
              Katalog
            </Link>
            {/* Tamu yang belum masuk diarahkan ke daftar/masuk dulu, lalu
                kembali ke pembuatan undangan dengan tema ini terpilih. */}
            <UseThemeButton
              themeSlug={manifest.slug}
              themeName={manifest.name}
              isLoggedIn={Boolean(session)}
              loginHref={`/login?next=${encodeURIComponent(
                `/configuration/new?theme=${manifest.slug}`,
              )}`}
            />
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-[480px] bg-[var(--c-bg)]">
        <ThemeRenderer invitation={demo} coverComponent={getCoverComponent(demo.themeSlug)} />
      </div>

      {!mockupMode && manifest.options && manifest.options.length > 0 ? (
        <DisplayOptionsPanel
          slug={manifest.slug}
          variantId={colorway}
          defs={manifest.options}
          values={optionValues}
        />
      ) : null}
    </div>
  );
}
