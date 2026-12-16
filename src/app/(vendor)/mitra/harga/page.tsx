import type { Metadata } from 'next';
import { VendorPriceForm } from '@/components/vendor/VendorPriceForm';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { vendorLevel } from '@/lib/vendor/format';

export const metadata: Metadata = { title: 'Harga jual', robots: { index: false } };

export default async function MitraHargaPage() {
  const session = await requireRole(['reseller', 'super_admin']);
  const actor = { id: session.id, role: session.role };
  const repositories = await getUserRepositories();
  const [plans, prices, invitations, levels] = await Promise.all([
    repositories.plans.listActive(),
    repositories.vendors.listPrices(actor).catch(() => []),
    repositories.invitations.list(actor),
    repositories.vendors.getLevels().catch(() => []),
  ]);

  const active = invitations.filter(
    (invitation) => invitation.vendorId === session.id && invitation.status === 'active',
  ).length;
  const level = vendorLevel(active, levels);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="font-display text-xl">Harga jual</h1>
        <p className="text-muted text-xs">
          Anda menentukan harga ke klien. Modal Anda = harga paket platform dikurangi diskon level{' '}
          {level.label} ({level.discountPct}%). Harga di bawah modal ditolak server.
        </p>
      </header>
      <VendorPriceForm
        plans={plans.map((plan) => ({ tier: plan.tier, name: plan.name, price: plan.price }))}
        prices={prices.map((price) => ({ plan: price.plan, sellPrice: price.sellPrice }))}
        discountPct={level.discountPct}
      />
    </div>
  );
}
