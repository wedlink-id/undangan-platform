import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { DashboardFrame } from '@/components/dashboard/frame/DashboardFrame';
import { coupleTitle } from '@/lib/content/defaults';
import { loadInvitationForDashboard, loadInvitationStats } from '@/features/invitations/load';
import { getUserRepositories } from '@/lib/repositories/server';
import { env } from '@/lib/env';
import { preparationProgress, statusBanner } from '@/lib/invitations/draft';

export const metadata: Metadata = {
  title: 'Dashboard undangan',
  robots: { index: false, follow: false },
};

const PLAN_LABEL = {
  basic: 'Basic',
  premium: 'Premium',
  eksklusif: 'Eksklusif',
  luxury: 'Luxury',
} as const;

export default async function InvitationDashboardLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ inv: string }>;
}) {
  const { inv } = await params;
  const { session, invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  // Versi "Saat undangan aktif" dibuat sekali, tanpa menghalangi render.
  if (invitation.status === 'active') {
    await (
      await getUserRepositories()
    ).versions
      .ensureActivationVersion({ id: session.id, role: session.role }, invitation.id)
      .catch(() => undefined);
  }

  const stats = await loadInvitationStats(invitation, { id: session.id, role: session.role });
  const progress = preparationProgress(invitation.content);
  const publicUrl = `${env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')}/${invitation.slug}`;

  return (
    <DashboardFrame
      invitationId={invitation.id}
      userId={session.id}
      slug={invitation.slug}
      coupleTitle={coupleTitle(invitation.content)}
      plan={invitation.plan}
      planLabel={PLAN_LABEL[invitation.plan]}
      statusKind={statusBanner(invitation).kind}
      progress={{ done: progress.done, total: progress.total, percent: progress.percent }}
      publicUrl={publicUrl}
      createdAt={invitation.createdAt}
      updatedAt={invitation.updatedAt}
      groupCount={stats.versions}
    >
      {children}
    </DashboardFrame>
  );
}
