import type { Metadata } from 'next';
import Link from 'next/link';
import {
  AdjustPointsForm,
  IssueBundleForm,
  ProgramConfigForms,
} from '@/components/admin/ProgramVendorForms';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { levelForActiveCount, monthsActiveSince, rewardTierForMonths } from '@/lib/vendor/config';
import { formatRupiah } from '@/lib/payments/pricing';

export const metadata: Metadata = { title: 'Program vendor', robots: { index: false } };

/**
 * Admin: kelola level/diskon, tier reward, dan koreksi poin (docs/17 §3).
 * Semua perubahan lewat server action yang mencatat `admin_actions`.
 */
export default async function AdminVendorProgramPage() {
  const session = await requireRole(['super_admin']);
  const actor = { id: session.id, role: session.role };
  const repositories = await getUserRepositories();

  const [levels, tiers, profiles, logs] = await Promise.all([
    repositories.vendors.getLevels().catch(() => []),
    repositories.vendors.getRewardTiers().catch(() => []),
    repositories.profiles.listAll(actor).catch(() => []),
    repositories.adminActions.list(actor, 20).catch(() => []),
  ]);

  // Daftar vendor diambil dari profil peran reseller (mock & Supabase sama).
  const vendorRows = await Promise.all(
    profiles
      .filter((profile) => profile.role === 'reseller')
      .map(async (profile) => {
        const vendor = await repositories.vendors.getById(profile.id).catch(() => null);
        const balance = await repositories.vendors
          .pointsBalance({ id: profile.id, role: 'reseller' })
          .catch(() => 0);
        return { profile, vendor, balance };
      }),
  );

  return (
    <div className="space-y-4">
      <header>
        <h1 className="font-display text-2xl">Program vendor</h1>
        <p className="text-muted text-sm">
          Level, diskon modal, dan tier reward adalah konfigurasi — angka di dokumen hanya contoh.
          Setiap perubahan tercatat di log aksi.
        </p>
      </header>

      <ProgramConfigForms levels={levels} tiers={tiers} />

      <section className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Vendor & poin</h2>
        {vendorRows.length === 0 ? (
          <p className="text-muted mt-1 text-xs">Belum ada akun vendor.</p>
        ) : (
          <ul className="mt-2 space-y-2" data-testid="admin-vendor-list">
            {vendorRows.map(({ profile, vendor, balance }) => {
              const level = levelForActiveCount(vendor?.activeInvitations ?? 0, levels);
              const tier = rewardTierForMonths(
                vendor ? monthsActiveSince(vendor.createdAt) : 0,
                tiers,
              );
              return (
                <li
                  key={profile.id}
                  className="rounded-xl border border-black/[0.06] p-3 text-[0.72rem]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {vendor?.businessName ?? profile.fullName}
                    </span>
                    <span className="text-muted">
                      {level.label} · {level.discountPct}% · {tier.label} ({tier.rewardPct}%)
                    </span>
                  </div>
                  <p className="text-muted mt-1">
                    {vendor?.activeInvitations ?? 0} undangan aktif · saldo{' '}
                    <strong>{formatRupiah(balance)}</strong> poin
                  </p>
                  <div className="mt-2 space-y-2">
                    <AdjustPointsForm vendorId={profile.id} businessName={profile.fullName} />
                    <IssueBundleForm
                      vendorId={profile.id}
                      businessName={vendor?.businessName ?? profile.fullName}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Log aksi terbaru</h2>
          <Link href="/admin/log" className="text-xs font-semibold underline underline-offset-4">
            Semua log
          </Link>
        </div>
        <ul className="mt-2 space-y-1 text-[0.7rem]" data-testid="admin-program-log">
          {logs.slice(0, 8).map((log) => (
            <li key={log.id} className="text-muted">
              <strong className="text-ink">{log.action}</strong> · {log.target} · {log.detail}
            </li>
          ))}
          {logs.length === 0 ? <li className="text-muted">Belum ada aksi.</li> : null}
        </ul>
      </section>
    </div>
  );
}
