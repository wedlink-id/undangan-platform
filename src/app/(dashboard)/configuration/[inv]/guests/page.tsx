import { notFound } from 'next/navigation';
import { GuestsPanel } from '@/components/dashboard/panels/GuestsPanel';
import { loadInvitationForDashboard } from '@/features/invitations/load';

/** Rute lama: default tetap "Daftar tamu" seperti sebelumnya. */
export default async function GuestsPage({
  params,
  searchParams,
}: {
  params: Promise<{ inv: string }>;
  searchParams: Promise<{ form?: string }>;
}) {
  const { inv } = await params;
  const { form } = await searchParams;
  const { session, invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  return <GuestsPanel session={session} invitation={invitation} formKey={form ?? 'daftar'} />;
}
