import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminOrders } from '@/components/admin/AdminOrders';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { formatRupiah } from '@/lib/payments/pricing';
import { withSignedProofs } from '@/lib/storage/proof-urls';

export const metadata: Metadata = { title: 'Pesanan · Admin', robots: { index: false } };

export default async function AdminOrdersPage() {
  const session = await requireRole(['super_admin']);
  // Bukti transfer disimpan privat: tautan berumur pendek dibuat di server.
  const orders = await withSignedProofs(
    await (
      await getUserRepositories()
    ).orders.listForReview({
      id: session.id,
      role: session.role,
    }),
  );

  const waiting = orders.filter((order) => order.status === 'pending_review');
  const approved = orders.filter((order) => order.status === 'approved');
  const revenue = approved.reduce((total, order) => total + order.amount, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl">Pesanan &amp; bukti pembayaran</h2>
          <p className="text-muted text-xs">
            Setujui bukti transfer untuk mengaktifkan undangan. Aksi idempoten dan email keputusan
            dikirim otomatis (Resend bila kuncinya ada).
          </p>
        </div>
        <Link href="/admin" className="text-sm font-medium underline-offset-4 hover:underline">
          ← Ringkasan
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3" data-testid="order-stats">
        <div className="bg-surface rounded-card border border-black/5 p-4">
          <p className="text-muted text-xs">Menunggu verifikasi</p>
          <p className="font-display text-2xl">{waiting.length}</p>
        </div>
        <div className="bg-surface rounded-card border border-black/5 p-4">
          <p className="text-muted text-xs">Disetujui</p>
          <p className="font-display text-2xl">{approved.length}</p>
        </div>
        <div className="bg-surface rounded-card border border-black/5 p-4">
          <p className="text-muted text-xs">Total nominal disetujui</p>
          <p className="font-display text-2xl">{formatRupiah(revenue)}</p>
        </div>
      </div>

      <AdminOrders orders={orders} />
    </div>
  );
}
