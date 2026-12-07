import { notFound } from 'next/navigation';
import { DashboardHome } from '@/components/dashboard/DashboardHome';
import { DraftProvider } from '@/components/editor/DraftProvider';
import { loadInvitationForDashboard, loadInvitationStats } from '@/features/invitations/load';
import { env } from '@/lib/env';
import { preparationProgress, statusBanner } from '@/lib/invitations/draft';

const PLAN_LABEL = {
  basic: 'Basic',
  premium: 'Premium',
  eksklusif: 'Eksklusif',
  luxury: 'Luxury',
} as const;

export default async function DashboardPage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { session, invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  const stats = await loadInvitationStats(invitation, { id: session.id, role: session.role });
  const publicUrl = `${env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')}/${invitation.slug}`;

  return (
    <DraftProvider invitation={invitation}>
      <DashboardHome
        invitation={invitation}
        stats={stats}
        banner={statusBanner(invitation)}
        progress={preparationProgress(invitation.content)}
        publicUrl={publicUrl}
        planLabel={PLAN_LABEL[invitation.plan]}
      />
    </DraftProvider>
  );
}
