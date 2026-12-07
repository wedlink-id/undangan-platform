import { notFound } from 'next/navigation';
import { ComingSoon } from '@/components/dashboard/ComingSoon';
import { loadInvitationForDashboard } from '@/features/invitations/load';

export default async function HelpPage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  return (
    <ComingSoon
      invitationId={invitation.id}
      title="Bantuan"
      description="Panduan singkat mengisi undangan dan jawaban pertanyaan umum."
      items={[
        'Panduan langkah demi langkah',
        'Template kalimat & doa',
        'Kontak WhatsApp bantuan',
        'Kebijakan privasi & syarat',
      ]}
    />
  );
}
