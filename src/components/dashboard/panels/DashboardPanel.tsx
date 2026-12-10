import { DashboardHome } from '@/components/dashboard/DashboardHome';
import type { FeedItem } from '@/components/dashboard/panels/GuestFeed';
import { DraftProvider } from '@/components/editor/DraftProvider';
import { loadInvitationStats } from '@/features/invitations/load';
import { env } from '@/lib/env';
import { preparationProgress, statusBanner } from '@/lib/invitations/draft';
import { aggregateVisits } from '@/lib/invitations/visits';
import { planLabelOf } from '@/lib/dashboard/menu';
import { getUserRepositories } from '@/lib/repositories/server';
import type { SessionUser } from '@/lib/auth/session';
import type { InvitationDTO } from '@/types/dto';

/**
 * Panel Dasbor (docs/15 §2) untuk `/configuration/{id}?menu=dashboard`.
 * Kabar tamu dan grafik kunjungan memakai data nyata dari repository.
 */
export async function DashboardPanel({
  session,
  invitation,
}: {
  session: SessionUser;
  invitation: InvitationDTO;
}) {
  const repositories = await getUserRepositories();
  const actor = { id: session.id, role: session.role };
  const stats = await loadInvitationStats(invitation, actor);
  const publicUrl = `${env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')}/${invitation.slug}`;

  const [wishes, guests, views7, views30] = await Promise.all([
    repositories.wishes.listAll(actor, invitation.id).catch(() => []),
    repositories.guests.list(actor, invitation.id).catch(() => []),
    repositories.guests.listViews(actor, invitation.id, 7).catch(() => []),
    repositories.guests.listViews(actor, invitation.id, 30).catch(() => []),
  ]);

  const feed: FeedItem[] = [
    ...wishes.map((wish) => ({
      id: `wish-${wish.id}`,
      kind: 'ucapan' as const,
      name: wish.name,
      detail: wish.message.length > 70 ? `${wish.message.slice(0, 70)}…` : wish.message,
      at: wish.createdAt,
      pending: !wish.isApproved,
    })),
    ...guests
      .filter((guest) => guest.openedAt)
      .map((guest) => ({
        id: `open-${guest.id}`,
        kind: 'buka' as const,
        name: guest.name,
        detail: 'Membuka tautan undangan',
        at: guest.openedAt as string,
      })),
  ]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 5);

  return (
    <DraftProvider invitation={invitation}>
      <DashboardHome
        invitation={invitation}
        stats={stats}
        banner={statusBanner(invitation)}
        progress={preparationProgress(invitation.content)}
        publicUrl={publicUrl}
        planLabel={planLabelOf(invitation.plan)}
        feed={feed}
        visits={{ stats7: aggregateVisits(views7, 7), stats30: aggregateVisits(views30, 30) }}
      />
    </DraftProvider>
  );
}
