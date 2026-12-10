import type { Metadata } from 'next';
import Link from 'next/link';
import { CreateClientForm } from '@/components/vendor/CreateClientForm';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { formatRupiah } from '@/lib/payments/pricing';
import { vendorLevel } from '@/lib/vendor/format';
import { VENDOR_LEVELS } from '@/lib/vendor/profit';

export const metadata: Metadata = { title: 'Ringkasan vendor', robots: { index: false } };

export default async function MitraPage() {
  const session = await requireRole(['reseller', 'super_admin']);
  const actor = { id: session.id, role: session.role };
  const repositories = await getUserRepositories();
  const vendor = await repositories.vendors.getOwn(actor);
  const [profiles, invitations, plans, prices] = await Promise.all([
    repositories.profiles.listByReseller(session.id).catch(() => []),
    repositories.invitations.list(actor),
    repositories.plans.listActive(),
    repositories.vendors.listPrices(actor).catch(() => []),
  ]);

  const clients = profiles.filter((profile) => profile.resellerId === session.id);
  const clientIds = new Set(clients.map((client) => client.id));
  const myInvitations = invitations.filter(
    (invitation) => invitation.vendorId === session.id || clientIds.has(invitation.ownerId),
  );
  const activeCount = myInvitations.filter((invitation) => invitation.status === 'active').length;
  const level = vendorLevel(activeCount);
  const nextLevel = VENDOR_LEVELS.find((item) => item.minActive > activeCount) ?? null;

  return (
    <div className="space-y-4">
      <section className="grid gap-3 sm:grid-cols-4" data-testid="vendor-stats">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-muted text-[0.6rem] tracking-[0.14em] uppercase">Undangan aktif</p>
          <p className="font-display text-2xl" data-testid="vendor-active-count">
            {activeCount}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-muted text-[0.6rem] tracking-[0.14em] uppercase">Klien</p>
          <p className="font-display text-2xl">{clients.length}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-muted text-[0.6rem] tracking-[0.14em] uppercase">Level</p>
          <p className="font-display text-2xl" data-testid="vendor-level">
            {level.label}
          </p>
          <p className="text-muted text-[0.65rem]">Diskon modal {level.discountPct}%</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-muted text-[0.6rem] tracking-[0.14em] uppercase">Poin</p>
          <p className="font-display text-2xl">{Math.round(vendor?.rewardPoints ?? 0)}</p>
          <p className="text-muted text-[0.65rem]">1 poin = Rp1</p>
        </div>
      </section>

      {nextLevel ? (
        <p className="text-muted rounded-2xl bg-white px-4 py-3 text-[0.7rem] shadow-sm">
          {nextLevel.minActive - activeCount} undangan aktif lagi untuk naik ke{' '}
          <strong>{nextLevel.label}</strong> (diskon {nextLevel.discountPct}%).
        </p>
      ) : null}

      {vendor ? (
        <section className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">Etalase usaha</h2>
              <p className="text-muted text-[0.68rem]">
                Halaman publik vendor: <code>/v/{vendor.slug}</code>
              </p>
            </div>
            <Link
              href={`/v/${vendor.slug}`}
              className="rounded-xl border border-black/10 px-3 py-2 text-xs font-semibold"
            >
              Lihat etalase
            </Link>
          </div>
          <p className="text-muted mt-2 text-[0.7rem]">
            {vendor.welcomeText || 'Belum ada sapaan.'}
          </p>
        </section>
      ) : null}

      <CreateClientForm />

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Klien Anda</h2>
        {clients.length === 0 ? (
          <p className="text-muted rounded-2xl border border-dashed border-black/15 p-5 text-center text-xs">
            Belum ada klien. Tambahkan lewat formulir di atas.
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2" data-testid="vendor-clients">
            {clients.map((client) => {
              const clientInvitations = myInvitations.filter(
                (invitation) => invitation.ownerId === client.id,
              );
              return (
                <li key={client.id}>
                  <Link
                    href={`/mitra/klien/${client.id}`}
                    className="block rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5"
                    data-testid="vendor-client-row"
                  >
                    <p className="text-xs font-semibold">{client.fullName}</p>
                    <p className="text-muted text-[0.66rem]">{client.email}</p>
                    <p className="text-muted mt-1 text-[0.66rem]">
                      {clientInvitations.length} undangan ·{' '}
                      {clientInvitations.filter((item) => item.status === 'active').length} aktif
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Harga jual Anda</h2>
          <Link href="/mitra/harga" className="text-primary text-xs font-semibold underline">
            Atur harga
          </Link>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2" data-testid="vendor-price-summary">
          {plans.map((plan) => {
            const price = prices.find((item) => item.plan === plan.tier);
            const modal = Math.round(plan.price * (1 - level.discountPct / 100));
            return (
              <li key={plan.tier} className="rounded-2xl bg-white p-3 text-xs shadow-sm">
                <p className="font-semibold">{plan.name}</p>
                <p className="text-muted">
                  Jual {price ? formatRupiah(price.sellPrice) : 'belum diatur'} · modal{' '}
                  {formatRupiah(modal)}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Undangan klien</h2>
        {myInvitations.length === 0 ? (
          <p className="text-muted rounded-2xl border border-dashed border-black/15 p-5 text-center text-xs">
            Buka salah satu klien lalu tekan “Buat undangan untuk klien ini”.
          </p>
        ) : (
          <ul className="space-y-1.5" data-testid="vendor-invitations">
            {myInvitations.map((invitation) => (
              <li
                key={invitation.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs shadow-sm"
              >
                <span>
                  /{invitation.slug}{' '}
                  <span className="text-muted">
                    · {invitation.plan} · {invitation.status}
                  </span>
                </span>
                <Link
                  href={`/configuration/${invitation.id}`}
                  className="text-primary text-[0.68rem] font-semibold underline"
                >
                  Buka dasbor
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
