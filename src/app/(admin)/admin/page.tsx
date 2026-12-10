import type { Metadata } from 'next';
import Link from 'next/link';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { Badge, Card } from '@/components/ui/card';
import { formatRupiah } from '@/lib/payments/pricing';
import { getTranslator } from '@/lib/i18n';
import { aggregateVisits } from '@/lib/invitations/visits';

const t = getTranslator('id');

export const metadata: Metadata = { title: 'Admin', robots: { index: false } };

const DAY_MS = 24 * 60 * 60 * 1000;

/** Deret harian sederhana untuk grafik 30 hari (data undangan & pesanan nyata). */
function dailySeries(dates: string[], days: number, now = new Date()): number[] {
  const buckets = new Map<string, number>();
  for (let index = days - 1; index >= 0; index -= 1) {
    const date = new Date(now.getTime() - index * DAY_MS);
    buckets.set(date.toISOString().slice(0, 10), 0);
  }
  for (const value of dates) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) continue;
    const key = parsed.toISOString().slice(0, 10);
    const current = buckets.get(key);
    if (current !== undefined) buckets.set(key, current + 1);
  }
  return [...buckets.values()];
}

export default async function AdminPage() {
  const session = await requireRole(['super_admin']);
  const actor = { id: session.id, role: session.role };
  const repositories = await getUserRepositories();
  const [plans, invitations, themes, orders] = await Promise.all([
    repositories.plans.listAll(actor),
    repositories.invitations.list(actor),
    repositories.themes.listAll(actor),
    repositories.orders.listForReview(actor),
  ]);

  const active = invitations.filter((invitation) => invitation.status === 'active');
  const approved = orders.filter((order) => order.status === 'approved');
  const waiting = orders.filter((order) => order.status === 'pending_review');
  const revenue = approved.reduce((sum, order) => sum + order.amount, 0);

  const topThemes = [...themes]
    .sort((a, b) => (b.usageCount30d ?? 0) - (a.usageCount30d ?? 0))
    .slice(0, 5)
    .filter((theme) => (theme.usageCount30d ?? 0) > 0);

  const invitationSeries = dailySeries(
    invitations.map((invitation) => invitation.createdAt),
    30,
  );
  const orderSeries = dailySeries(
    orders.map((order) => order.createdAt),
    30,
  );
  const maxPoint = Math.max(1, ...invitationSeries, ...orderSeries);
  const visits = aggregateVisits([], 30);

  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-4" data-testid="admin-stats">
        <Card>
          <p className="text-muted text-xs">{t('admin.summary.activeInvitations')}</p>
          <p className="font-display text-2xl" data-testid="stat-active">
            {active.length}
          </p>
        </Card>
        <Card>
          <p className="text-muted text-xs">{t('admin.summary.revenue')}</p>
          <p className="font-display text-2xl" data-testid="stat-revenue">
            {formatRupiah(revenue)}
          </p>
        </Card>
        <Card>
          <p className="text-muted text-xs">{t('admin.summary.pendingOrders')}</p>
          <p className="font-display text-2xl" data-testid="stat-pending">
            {waiting.length}
          </p>
        </Card>
        <Card>
          <p className="text-muted text-xs">Tema terbit</p>
          <p className="font-display text-2xl">
            {themes.filter((theme) => theme.isPublished).length}
          </p>
        </Card>
      </section>

      {waiting.length > 0 ? (
        <Card className="flex flex-wrap items-center justify-between gap-2 border-amber-200 bg-amber-50">
          <p className="text-sm font-semibold">
            {waiting.length} pesanan menunggu verifikasi bukti bayar.
          </p>
          <Link
            href="/admin/pesanan"
            className="rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-xs font-semibold text-white"
          >
            Tinjau pesanan
          </Link>
        </Card>
      ) : null}

      <Card className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">{t('admin.summary.trend')}</h2>
          <p className="text-muted text-[0.68rem]">{t('admin.summary.trendHint')}</p>
        </div>
        <div className="flex items-end gap-1" role="img" aria-label={t('admin.summary.trend')}>
          {invitationSeries.map((count, index) => (
            <span key={index} className="flex flex-1 flex-col justify-end gap-0.5">
              <span
                className="rounded-t bg-[#e11d48]"
                style={{ height: `${Math.max(2, (count / maxPoint) * 60)}px` }}
                title={`${t('admin.summary.newInvitations')}: ${count}`}
              />
              <span
                className="rounded-t bg-[#fb7185]/60"
                style={{
                  height: `${Math.max(2, ((orderSeries[index] ?? 0) / maxPoint) * 60)}px`,
                }}
                title={`${t('admin.summary.orders')}: ${orderSeries[index] ?? 0}`}
              />
            </span>
          ))}
        </div>
        <div className="text-muted flex flex-wrap gap-3 text-[0.62rem]">
          <span>■ {t('admin.summary.newInvitations')}</span>
          <span>■ {t('admin.summary.orders')}</span>
          <span>
            {t('admin.summary.trend')}: {visits.total} kunjungan tercatat
          </span>
        </div>
      </Card>

      <Card className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{t('admin.summary.topThemes')}</h2>
          <Link href="/admin/tema" className="text-primary text-xs font-semibold underline">
            Kelola tema
          </Link>
        </div>
        {topThemes.length === 0 ? (
          <p className="text-muted text-xs">{t('admin.summary.noData')}</p>
        ) : (
          <ul className="space-y-1.5" data-testid="top-themes">
            {topThemes.map((theme) => (
              <li key={theme.slug} className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium">{theme.name}</span>
                <span className="text-muted">{theme.usageCount30d ?? 0} undangan</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="space-y-2">
        <h2 className="text-sm font-semibold">Paket &amp; harga (dari tabel plans)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted text-xs uppercase">
              <tr>
                <th className="py-2 pr-3">Paket</th>
                <th className="py-2 pr-3">Harga</th>
                <th className="py-2 pr-3">Galeri</th>
                <th className="py-2 pr-3">Tamu</th>
                <th className="py-2 pr-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((plan) => (
                <tr key={plan.id} className="border-t border-black/5">
                  <td className="py-2 pr-3 font-medium capitalize">{plan.name}</td>
                  <td className="py-2 pr-3">
                    {formatRupiah(plan.price)}
                    {plan.priceBefore ? (
                      <span className="text-muted ml-2 text-xs line-through">
                        {formatRupiah(plan.priceBefore)}
                      </span>
                    ) : null}
                  </td>
                  <td className="py-2 pr-3">{plan.galleryLimit}</td>
                  <td className="py-2 pr-3">
                    {plan.guestLimit === 0
                      ? t('admin.plans.noGuestLinks')
                      : (plan.guestLimit ?? t('admin.plans.unlimited'))}
                  </td>
                  <td className="py-2 pr-3">
                    <Badge tone={plan.isActive ? 'primary' : 'muted'}>
                      {plan.isActive ? 'aktif' : 'nonaktif'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
