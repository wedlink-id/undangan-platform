import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { coupleTitle } from '@/lib/content/defaults';
import { loadInvitationForDashboard } from '@/features/invitations/load';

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

  return (
    <DashboardShell
      invitationId={invitation.id}
      slug={invitation.slug}
      coupleTitle={coupleTitle(invitation.content)}
      planLabel={PLAN_LABEL[invitation.plan]}
      userName={session.fullName}
    >
      {children}
    </DashboardShell>
  );
}
