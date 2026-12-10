import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ActivatePanel } from '@/components/payments/ActivatePanel';
import { loadInvitationForDashboard } from '@/features/invitations/load';
import { getUserRepositories } from '@/lib/repositories/server';
import { withSignedProofs } from '@/lib/storage/proof-urls';
import { midtransSettings } from '@/lib/payments/midtrans';

export const metadata: Metadata = {
  title: 'Aktivasi undangan',
  robots: { index: false, follow: false },
};

export default async function ActivatePage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { session, invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  // Undangan buatan vendor: tagihan ditangani vendor, bukan klien (docs/17 §2).
  if (invitation.vendorId && invitation.vendorId !== session.id) {
    redirect(`/configuration/${invitation.id}?menu=dashboard`);
  }

  const repositories = await getUserRepositories();
  const actor = { id: session.id, role: session.role };
  const [plans, rawOrders] = await Promise.all([
    repositories.plans.listActive(),
    repositories.orders.listForInvitation(actor, invitation.id),
  ]);
  // Bukti transfer privat → signed URL berumur pendek, dibuat di server.
  const orders = await withSignedProofs(rawOrders);

  return (
    <div className="space-y-4">
      <div>
        <Link
          href={`/configuration/${invitation.id}`}
          className="text-muted text-xs underline-offset-4 hover:underline"
        >
          ← Kembali ke dasbor
        </Link>
        <h1 className="font-display mt-1 text-xl">Aktivasi &amp; pembayaran</h1>
        <p className="text-muted text-xs">
          Transfer manual dengan verifikasi admin, atau bayar otomatis (kartu/QRIS) bila aktif.
        </p>
      </div>
      <ActivatePanel
        invitation={invitation}
        plans={plans}
        orders={orders}
        snapEnabled={midtransSettings().enabled}
      />
    </div>
  );
}
