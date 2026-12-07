import { notFound } from 'next/navigation';
import { ComingSoon } from '@/components/dashboard/ComingSoon';
import { loadInvitationForDashboard } from '@/features/invitations/load';

export default async function SettingsPage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  return (
    <ComingSoon
      invitationId={invitation.id}
      title="Pengaturan"
      description="Slug, bahasa, privasi, dan pengaturan lanjutan undangan."
      items={[
        'Ganti slug dengan cek ketersediaan',
        'Bahasa undangan (ID/EN)',
        'Privasi mesin pencari (noindex)',
        'Domain sendiri (paket Premium+)',
      ]}
    />
  );
}
