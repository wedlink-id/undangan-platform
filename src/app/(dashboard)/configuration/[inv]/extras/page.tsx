import { notFound } from 'next/navigation';
import { ExtrasPanel } from '@/components/dashboard/panels/ExtrasPanel';
import { loadInvitationForDashboard } from '@/features/invitations/load';
import { getUserRepositories } from '@/lib/repositories/server';
import { planLabel } from '@/lib/plans/gating';

export default async function ExtrasPage({
  params,
  searchParams,
}: {
  params: Promise<{ inv: string }>;
  searchParams: Promise<{ form?: string }>;
}) {
  const { inv } = await params;
  const { form } = await searchParams;
  const { invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  const plan = await (await getUserRepositories()).plans.get(invitation.plan);
  return (
    <ExtrasPanel
      invitation={invitation}
      formKey={form ?? 'reveal'}
      features={plan?.features}
      planLabel={planLabel(invitation.plan)}
    />
  );
}
