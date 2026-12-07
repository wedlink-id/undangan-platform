import { notFound } from 'next/navigation';
import { ComingSoon } from '@/components/dashboard/ComingSoon';
import { loadInvitationForDashboard } from '@/features/invitations/load';

export default async function GuestsPage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  return (
    <ComingSoon
      invitationId={invitation.id}
      title="Tamu"
      description="Kelola daftar tamu, grup, dan link personal."
      items={[
        'Tambah/edit/hapus tamu & grup',
        'Impor CSV/Excel dengan validasi duplikat',
        'Kode tamu unik + salin link & kirim WhatsApp',
        'Status dibuka / RSVP per tamu',
      ]}
    />
  );
}
