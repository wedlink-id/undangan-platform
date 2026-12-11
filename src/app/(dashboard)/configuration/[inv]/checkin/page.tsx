import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckinPanel } from '@/components/checkin/CheckinPanel';
import { UsherPinCard } from '@/components/checkin/UsherPinCard';
import { isUsherPinSet } from '@/lib/checkin/logic';
import { loadInvitationForDashboard } from '@/features/invitations/load';
import { getUserRepositories } from '@/lib/repositories/server';

export const metadata: Metadata = {
  title: 'Buku tamu hari H',
  robots: { index: false, follow: false },
};

/**
 * Halaman check-in hari H (Fase 20A).
 *
 * Dipakai panitia/usher di pintu masuk: catat kehadiran lewat token QR atau
 * dengan mencari nama tamu. Sesi yang dipakai adalah sesi pemilik undangan
 * (PIN khusus usher & antrean offline menyusul).
 */
export default async function CheckinPage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  const actor = { id: invitation.ownerId, role: 'client' as const };
  const repositories = await getUserRepositories();
  const [guests, entries, summary, usherPinHash] = await Promise.all([
    repositories.guests.list(actor, invitation.id),
    repositories.checkin.list(actor, invitation.id),
    repositories.checkin.summary(actor, invitation.id),
    repositories.invitations.getUsherPinHash(invitation.id),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <Link
          href={`/configuration/${invitation.id}?menu=guests`}
          className="text-muted text-xs underline-offset-4 hover:underline"
        >
          ← Kembali ke tamu
        </Link>
        <h1 className="font-display mt-1 text-xl">Buku tamu hari H</h1>
        <p className="text-muted text-xs">
          Catat kedatangan tamu di pintu masuk. Satu tamu hanya tercatat sekali.
        </p>
      </div>

      <UsherPinCard
        invitationId={invitation.id}
        slug={invitation.slug}
        hasPin={isUsherPinSet(usherPinHash)}
      />

      <CheckinPanel
        invitationId={invitation.id}
        guests={guests}
        entries={entries}
        summary={summary}
        ticketHref={`/configuration/${invitation.id}/tiket`}
      />
    </div>
  );
}
