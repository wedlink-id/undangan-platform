import { notFound } from 'next/navigation';
import { ComingSoon } from '@/components/dashboard/ComingSoon';
import { loadInvitationForDashboard } from '@/features/invitations/load';

export default async function ExtrasPage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  return (
    <ComingSoon
      invitationId={invitation.id}
      title="Ekstra"
      description="Fitur tambahan: amplop digital, buku tamu QR, live streaming, kamera."
      items={[
        'Amplop digital (rekening, e-wallet, QRIS)',
        'Buku tamu digital + QR check-in',
        'Live streaming & reveal date',
        'Photobooth AI & desain custom',
      ]}
    />
  );
}
