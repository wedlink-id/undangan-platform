import type { Metadata } from 'next';
import Link from 'next/link';
import { CreateClientForm } from '@/components/vendor/CreateClientForm';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { formatRupiah } from '@/lib/payments/pricing';
import {
  levelForActiveCount,
  monthsActiveSince,
  nextLevelFor,
  normalizeLevels,
  normalizeRewards,
  rewardTierForMonths,
} from '@/lib/vendor/config';
import { formatRupiah as rupiah } from '@/lib/payments/pricing';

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
  // Konfigurasi nyata dari database (diubah super admin), bukan angka hardcode.
  const [levels, tiers, bundles, points, ledger] = await Promise.all([
    repositories.vendors.getLevels().catch(() => normalizeLevels([])),
    repositories.vendors.getRewardTiers().catch(() => normalizeRewards([])),
    repositories.vendors.listBundles(actor).catch(() => []),
    repositories.vendors.pointsBalance(actor).catch(() => 0),
    repositories.vendors.listPoints(actor, 10).catch(() => []),
  ]);
  const levelConfig = levelForActiveCount(activeCount, levels);
  const nextLevel = nextLevelFor(activeCount, levels);
  const tier = rewardTierForMonths(vendor ? monthsActiveSince(vendor.createdAt) : 0, tiers);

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
          <p className="font-display text-2xl" data-testid="vendor-level-stat">
            {levelConfig.label}
          </p>
          <p className="text-muted text-[0.65rem]">
            Diskon modal {levelConfig.discountPct}% · reward {tier.label} ({tier.rewardPct}%)
          </p>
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
              className="inline-flex min-h-11 items-center rounded-xl border border-black/10 px-3 text-xs font-semibold"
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
          <Link
            href="/mitra/harga"
            className="inline-flex min-h-11 items-center text-xs font-semibold text-[#be123c] underline"
          >
            Atur harga
          </Link>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2" data-testid="vendor-price-summary">
          {plans.map((plan) => {
            const price = prices.find((item) => item.plan === plan.tier);
            const modal = Math.round(plan.price * (1 - levelConfig.discountPct / 100));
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

      <section className="space-y-2" data-testid="vendor-program">
        <h2 className="text-sm font-semibold">Poin & kuota</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-2xl bg-white p-3 text-xs shadow-sm">
            <p className="text-muted text-[0.6rem] tracking-[0.14em] uppercase">Saldo poin</p>
            <p className="font-display text-xl" data-testid="vendor-points-balance">
              {rupiah(points)}
            </p>
            <p className="text-muted text-[0.65rem]">Bisa memotong tagihan berikutnya.</p>
          </div>
          <div className="rounded-2xl bg-white p-3 text-xs shadow-sm">
            <p className="text-muted text-[0.6rem] tracking-[0.14em] uppercase">Level</p>
            <p className="font-display text-xl" data-testid="vendor-level">
              {levelConfig.label}
            </p>
            <p className="text-muted text-[0.65rem]">
              {nextLevel
                ? `${nextLevel.minActive - activeCount} undangan aktif lagi ke ${nextLevel.label}`
                : 'Level tertinggi tercapai'}
            </p>
          </div>
          <div className="rounded-2xl bg-white p-3 text-xs shadow-sm">
            <p className="text-muted text-[0.6rem] tracking-[0.14em] uppercase">Kuota tersisa</p>
            <p className="font-display text-xl" data-testid="vendor-quota-total">
              {bundles.reduce((sum, bundle) => sum + bundle.remaining, 0)}
            </p>
            <p className="text-muted text-[0.65rem]">
              {bundles.length === 0
                ? 'Belum ada bundel. Beli lewat admin/platform.'
                : `${bundles.length} bundel terdaftar`}
            </p>
          </div>
        </div>

        {bundles.length > 0 ? (
          <ul className="space-y-1 text-[0.7rem]" data-testid="vendor-quota-list">
            {bundles.map((bundle) => (
              <li
                key={bundle.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 shadow-sm"
              >
                <span>
                  {bundle.plan} · sisa {bundle.remaining}/{bundle.qty}
                </span>
                <span className="text-muted">
                  {bundle.expiresAt
                    ? `kedaluwarsa ${new Date(bundle.expiresAt).toLocaleDateString('id-ID')}`
                    : 'tanpa masa berlaku'}
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        <h3 className="pt-1 text-xs font-semibold">Riwayat poin</h3>
        {ledger.length === 0 ? (
          <p className="text-muted rounded-2xl border border-dashed border-black/15 p-4 text-center text-[0.7rem]">
            Belum ada mutasi poin.
          </p>
        ) : (
          <ul className="space-y-1 text-[0.7rem]" data-testid="vendor-points-history">
            {ledger.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 shadow-sm"
              >
                <span>
                  {entry.reason === 'activation'
                    ? 'Reward aktivasi'
                    : entry.reason === 'redeem'
                      ? 'Potong tagihan'
                      : entry.reason === 'admin'
                        ? 'Koreksi admin'
                        : entry.reason}
                  {entry.note ? <span className="text-muted"> · {entry.note}</span> : null}
                </span>
                <span className={entry.delta >= 0 ? 'text-emerald-700' : 'text-red-600'}>
                  {entry.delta >= 0 ? '+' : '−'}
                  {rupiah(Math.abs(entry.delta))}
                </span>
              </li>
            ))}
          </ul>
        )}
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
