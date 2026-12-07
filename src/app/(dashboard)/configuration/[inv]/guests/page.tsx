import { notFound } from 'next/navigation';
import { GuestManager } from '@/components/guests/GuestManager';
import { loadInvitationForDashboard } from '@/features/invitations/load';
import { env } from '@/lib/env';
import { getRepositories } from '@/lib/repositories';

export default async function GuestsPage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { session, invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  const repositories = getRepositories();
  const actor = { id: session.id, role: session.role };
  const [guests, groups, plan] = await Promise.all([
    repositories.guests.list(actor, invitation.id),
    repositories.guestGroups.listGroups(actor, invitation.id),
    repositories.plans.get(invitation.plan),
  ]);
  if (!plan) notFound();

  return (
    <GuestManager
      invitation={invitation}
      plan={plan}
      initialGuests={guests}
      initialGroups={groups}
      publicBaseUrl={env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')}
    />
  );
}
