import type { Metadata } from 'next';
import { AdminPlanForm } from '@/components/admin/AdminPlanForm';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

export const metadata: Metadata = { title: 'Paket · Admin', robots: { index: false } };

function describe(change: Record<string, unknown>): string {
  const parts = Object.entries(change)
    .map(
      ([key, value]) =>
        `${key}=${typeof value === 'object' ? JSON.stringify(value) : String(value)}`,
    )
    .slice(0, 4);
  return parts.join(', ') || '—';
}

export default async function AdminPlansPage() {
  const session = await requireRole(['super_admin']);
  const actor = { id: session.id, role: session.role };
  const repositories = await getUserRepositories();
  const [plans, changes] = await Promise.all([
    repositories.plans.listAll(actor),
    repositories.plans.listChanges(actor, 30),
  ]);

  return (
    <div className="space-y-4">
      <header>
        <h2 className="font-display text-xl">{t('admin.plans.heading')}</h2>
        <p className="text-muted text-xs">{t('admin.plans.hint')}</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2" data-testid="plans-grid">
        {plans.map((plan) => (
          <AdminPlanForm key={plan.id} plan={plan} />
        ))}
      </div>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">{t('admin.plans.history')}</h3>
        {changes.length === 0 ? (
          <p className="text-muted text-xs" data-testid="plan-history-empty">
            {t('admin.plans.noHistory')}
          </p>
        ) : (
          <ul className="space-y-1.5" data-testid="plan-history">
            {changes.map((change) => (
              <li
                key={change.id}
                className="rounded-xl bg-white px-3 py-2 text-[0.7rem] ring-1 ring-black/5"
              >
                <p className="font-semibold">
                  {change.planTier} · {new Date(change.createdAt).toLocaleString('id-ID')}
                </p>
                <p className="text-muted">Sebelum: {describe(change.before)}</p>
                <p className="text-muted">Sesudah: {describe(change.after)}</p>
                <p className="text-muted">{change.actorName}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
