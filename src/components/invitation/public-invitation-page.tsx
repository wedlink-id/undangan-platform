import { notFound } from 'next/navigation';
import { PhoneFrame } from '@/components/invitation/PhoneFrame';
import { TrackOpen } from '@/components/invitation/TrackOpen';
import { getSessionUser } from '@/lib/auth/session';
import { getCachedPublicInvitation } from '@/features/invitations/public-data';
import {
  normalizeGuestCode,
  resolvePublicInvitationView,
  shouldTrackOpen,
} from '@/features/invitations/public-view';
import { getRepositories } from '@/lib/repositories';
import { ThemeRenderer } from '@/themes/_core/ThemeRenderer';
import { getCoverComponent } from '@/themes/_core/cover-registry.server';

/**
 * Halaman undangan publik (dipakai /[slug] dan /[slug]/[guestCode]).
 * - slug tidak ada / belum aktif → 404 elegan
 * - kode tamu salah → undangan umum tanpa nama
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
  const invitation = await getCachedPublicInvitation(slug);
  if (!invitation) notFound();

  const repositories = getRepositories();
  const normalizedCode = normalizeGuestCode(guestCode);
  const guest = normalizedCode
    ? await repositories.guests.getByCode(invitation.id, normalizedCode)
    : null;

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
        invitation={{ ...view.invitation, content: view.content }}
        guest={view.guest}
        guestName={view.guestName}
        themeSlug={view.invitation.themeSlug}
        coverComponent={getCoverComponent(view.invitation.themeSlug)}
      />
      {track ? <TrackOpen slug={slug} code={guest?.code} /> : null}
    </PhoneFrame>
  );
}
