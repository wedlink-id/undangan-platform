import type { Metadata } from 'next';
import Link from 'next/link';
import { getRepositories } from '@/lib/repositories';
import { withDemoPhotos } from '@/lib/demo/photos';
import { MOCK_RAW_CONTENT_A } from '@/lib/repositories/mock/data';
import { contentSchema } from '@/lib/zod-schemas/content';
import { ThemeRenderer } from '@/themes/_core/ThemeRenderer';
import { getCoverComponent } from '@/themes/_core/cover-registry.server';
import { THEME_MANIFESTS, THEME_SLUGS, normalizeThemeSlug } from '@/themes/_core/registry';
import type { GuestDTO, PublicInvitationDTO } from '@/types/dto';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Preview Tema',
  robots: { index: false, follow: false },
};

/** Data contoh Laras & Bima (dipakai bila repository tidak menyediakan). */
function demoInvitation(themeSlug: string): PublicInvitationDTO {
  return {
    id: '55555555-5555-4555-8555-555555555555',
    slug: 'laras-bima',
    themeSlug,
    plan: 'premium',
    status: 'active',
    lang: 'id',
    content: withDemoPhotos(contentSchema.parse(MOCK_RAW_CONTENT_A)),
    design: {},
    sectionOrder: [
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
    ],
    sectionVisible: { video: false, livestream: false },
    music: {},
    isIndexable: false,
    isPrivate: false,
  };
}

function demoGuest(invitationId: string, name: string): GuestDTO {
  return {
    id: 'bbbbbbbb-0000-4000-8000-000000000005',
    invitationId,
    groupId: null,
    name,
    salutation: 'Bapak/Ibu',
    phone: '081200000001',
    email: null,
    code: 'budi-x5',
    qrToken: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    waStatus: 'belum',
    waStatusAt: null,
    paxLimit: 2,
    rsvpStatus: 'pending',
    rsvpPax: null,
    contentOverride: {},
    openedAt: null,
    openCount: 0,
  };
}

export default async function ThemePreviewPage({
  searchParams,
}: {
  searchParams: Promise<{
    theme?: string;
    to?: string;
    live?: string;
    plan?: string;
    code?: string;
    nophoto?: string;
  }>;
}) {
  const { theme, to, live, plan, code, nophoto } = await searchParams;
  const slug = normalizeThemeSlug(theme);
  const repositories = getRepositories();

  const stored = await repositories.invitations.getPublic('laras-bima').catch(() => null);
  const base: PublicInvitationDTO = stored ?? demoInvitation(slug);
  // Dev-only: ?plan=eksklusif untuk menguji gating fitur (mis. switch bahasa),
  // ?live=1 untuk mengaktifkan submit RSVP/ucapan nyata (repository mock).
  const planOverride =
    plan === 'basic' || plan === 'premium' || plan === 'eksklusif' || plan === 'luxury'
      ? plan
      : base.plan;
  const invitation: PublicInvitationDTO = { ...base, plan: planOverride };
  // Dev-only: ?nophoto=1 mengosongkan semua foto agar placeholder/monogram diuji
  // (docs/19 §A: "tanpa foto → ornamen pengganti").
  if (nophoto === '1') {
    invitation.content = {
      ...invitation.content,
      hero: { ...invitation.content.hero, photo: '' },
      couple: {
        bride: { ...invitation.content.couple.bride, photo: '' },
        groom: { ...invitation.content.couple.groom, photo: '' },
      },
      gallery: invitation.content.gallery.map((item) => ({ ...item, url: '' })),
    };
  }
  const isPreview = live !== '1';
  const storedGuest = code
    ? await repositories.guests.getByCode(invitation.id, code).catch(() => null)
    : null;
  const guest = storedGuest ?? demoGuest(invitation.id, to?.trim() || 'Bapak Budi Santoso');
  const guestName = to?.trim() || guest.name;

  return (
    <div className="min-h-dvh bg-[#0f0d0e] py-4 text-white">
      <div className="mx-auto w-full max-w-[480px] space-y-3 px-3">
        <header className="space-y-1">
          <p className="text-[0.6rem] tracking-[0.3em] text-white/50 uppercase">
            Dev · Preview Tema
          </p>
          <h1 className="font-display text-lg">Laras &amp; Bima</h1>
          <p className="text-[0.65rem] text-white/50">
            Data contoh · tamu: {guestName} · ganti tema lewat tautan di bawah
          </p>
        </header>

        <nav aria-label="Pilih tema" className="flex flex-wrap gap-2">
          {THEME_SLUGS.map((themeSlug) => {
            const manifest = THEME_MANIFESTS[themeSlug];
            const active = themeSlug === slug;
            return (
              <Link
                key={themeSlug}
                href={`/dev/theme-preview?theme=${themeSlug}&to=${encodeURIComponent(guestName)}`}
                data-testid={`theme-link-${themeSlug}`}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-[0.7rem] font-medium transition-colors',
                  active
                    ? 'border-white bg-white text-black'
                    : 'border-white/25 text-white/75 hover:border-white/60',
                )}
              >
                {manifest?.name ?? themeSlug}
              </Link>
            );
          })}
        </nav>

        <p className="text-[0.6rem] text-white/40">
          Opening: {THEME_MANIFESTS[slug]?.opening} · Tier: {THEME_MANIFESTS[slug]?.tier} · Section
          tema: {THEME_MANIFESTS[slug]?.supports.length ?? 0}/16 (sisanya fallback ke _shared)
        </p>

        <div className="overflow-hidden rounded-[30px] border border-white/15 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]">
          <ThemeRenderer
            key={slug}
            invitation={invitation}
            guest={{ ...guest, name: guestName }}
            themeSlug={slug}
            isPreview={isPreview}
            coverComponent={getCoverComponent(slug)}
          />
        </div>

        <p className="pb-6 text-center text-[0.6rem] text-white/35">
          Halaman dev (noindex). Halaman publik /[slug] dibuat pada Fase 4.
        </p>
      </div>
    </div>
  );
}
