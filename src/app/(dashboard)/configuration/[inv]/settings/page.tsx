import { notFound } from 'next/navigation';
import { SettingsPanel } from '@/components/dashboard/panels/SettingsPanel';
import { loadInvitationForDashboard } from '@/features/invitations/load';

/** Rute lama /settings menampilkan sub-menu "Lainnya" (perilaku sebelumnya). */
export default async function SettingsPage({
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

  return <SettingsPanel invitation={invitation} formKey={form ?? 'lainnya'} />;
}
