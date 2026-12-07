import { notFound } from 'next/navigation';
import { ComingSoon } from '@/components/dashboard/ComingSoon';
import { loadInvitationForDashboard } from '@/features/invitations/load';

export default async function AppearancePage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  return (
    <ComingSoon
      invitationId={invitation.id}
      title="Tampilan"
      description="Ganti desain kapan saja tanpa kehilangan konten yang sudah diisi."
      items={[
        'Katalog tema (filter kategori, warna, paket)',
        'Ganti warna & font per undangan',
        'Urutkan & sembunyikan section (drag & drop)',
        'Unggah musik latar',
      ]}
    />
  );
}
