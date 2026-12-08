import { notFound } from 'next/navigation';
import { ExtrasPanel } from '@/components/dashboard/panels/ExtrasPanel';
import { loadInvitationForDashboard } from '@/features/invitations/load';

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

  return <ExtrasPanel invitation={invitation} formKey={form ?? 'reveal'} />;
}
