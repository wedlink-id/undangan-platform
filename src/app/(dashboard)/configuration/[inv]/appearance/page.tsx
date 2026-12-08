import { notFound } from 'next/navigation';
import { AppearancePanel } from '@/components/dashboard/panels/AppearancePanel';
import { loadInvitationForDashboard } from '@/features/invitations/load';

/** Rute lama: tetap bekerja dan merender panel yang sama dengan `?menu=appearance`. */
export default async function AppearancePage({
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

  return <AppearancePanel invitation={invitation} formKey={form ?? 'design'} />;
}
