import { notFound } from 'next/navigation';
import type { PublicInvitationDTO } from '@/types/dto';
import { PhoneFrame } from '@/components/invitation/PhoneFrame';
import { TrackOpen } from '@/components/invitation/TrackOpen';
import { PrivateNotice } from '@/components/invitation/private-notice';
import { getSessionUser } from '@/lib/auth/session';
import {
  getCachedPublicInvitation,
  getPublicInvitationByCode,
  getPublicInvitationState,
} from '@/features/invitations/public-data';
import {
  normalizeGuestCode,
  resolvePublicInvitationView,
  shouldTrackOpen,
} from '@/features/invitations/public-view';
import { localizeContent } from '@/lib/content/localize';
import { getRepositories } from '@/lib/repositories';
import { ThemeRenderer } from '@/themes/_core/ThemeRenderer';
import { getCoverComponent } from '@/themes/_core/cover-registry.server';

/**
 * Halaman undangan publik (dipakai /[slug] dan /[slug]/[guestCode]).
 * - slug tidak ada / belum aktif → 404 elegan
 * - undangan privat tanpa kode valid → halaman netral "undangan ini privat"
 *   (tanpa nama/isi; penjagaan sebenarnya di RPC public_invitation)
 * - undangan publik + kode salah → undangan umum tanpa nama
 * - ?to=Nama → sapaan nama saja
 */
export async function PublicInvitationPage({
  slug,
  guestCode,
  to,
}: {
  slug: string;
  guestCode?: string;
  to?: string;
}) {
  const normalizedCode = normalizeGuestCode(guestCode);

  // Privasi diperiksa LEBIH DULU dan tanpa cache: bila undangan privat, cache
  // halaman publik (yang mungkin dibuat saat undangan masih publik) tidak boleh
  // dipakai — kalau tidak, isi undangan bisa bocor lewat cache.
  const state = await getPublicInvitationState(slug);
  const isPrivate = state.found && state.isPrivate;

  if (isPrivate) {
    if (!normalizedCode) return <PrivateNotice slug={slug} />;
    const locked = await getPublicInvitationByCode(slug, normalizedCode);
    if (!locked) return <PrivateNotice slug={slug} />;
    return renderInvitation({ invitation: locked, slug, code: normalizedCode, to });
  }

  let invitation = normalizedCode
    ? await getPublicInvitationByCode(slug, normalizedCode)
    : await getCachedPublicInvitation(slug);

  // Cache bisa menyimpan null dari masa undangan masih privat. Bila undangan
  // sekarang publik, ambil sekali tanpa cache agar tidak salah 404.
  if (!invitation && !normalizedCode) {
    invitation = await getPublicInvitationByCode(slug);
  }
  if (!invitation) notFound();

  return renderInvitation({ invitation, slug, code: normalizedCode, to });
}

async function renderInvitation({
  invitation,
  slug,
  code,
  to,
}: {
  invitation: PublicInvitationDTO;
  slug: string;
  code?: string;
  to?: string;
}) {
  const repositories = getRepositories();
  const guest = code ? await repositories.guests.getByCode(invitation.id, code) : null;

  const view = resolvePublicInvitationView({ invitation, guest, toParam: to });

  const session = await getSessionUser();
  const owned = session
    ? await repositories.invitations.getBySlug({ id: session.id, role: session.role }, slug)
    : null;
  const isOwner = Boolean(owned);
  const track = shouldTrackOpen({ isPreview: false, isOwner });

  const backgroundImage =
    view.invitation.content.cover.backgroundImage ||
    view.invitation.content.hero.photo ||
    undefined;

  return (
    <PhoneFrame backgroundImage={backgroundImage}>
      <ThemeRenderer
        invitation={{
          ...view.invitation,
          content: localizeContent(view.content, view.lang),
          lang: view.lang,
          sectionVisible: view.sectionVisible,
        }}
        guest={view.guest}
        guestName={view.guestName}
        themeSlug={view.invitation.themeSlug}
        coverComponent={getCoverComponent(view.invitation.themeSlug)}
      />
      {track ? <TrackOpen slug={slug} code={guest?.code} /> : null}
    </PhoneFrame>
  );
}
