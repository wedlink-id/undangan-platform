import type { Metadata } from 'next';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

export const metadata: Metadata = { title: 'Log aksi · Admin', robots: { index: false } };

export default async function AdminLogPage() {
  const session = await requireRole(['super_admin']);
  const entries = await (
    await getUserRepositories()
  ).adminActions.list({ id: session.id, role: session.role }, 100);

  return (
    <div className="space-y-4">
      <header>
        <h2 className="font-display text-xl">{t('admin.logs.heading')}</h2>
        <p className="text-muted text-xs">{t('admin.logs.hint')}</p>
      </header>

      {entries.length === 0 ? (
        <p className="text-muted text-xs" data-testid="log-empty">
          {t('admin.logs.empty')}
        </p>
      ) : (
        <ul className="space-y-1.5" data-testid="admin-log">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="rounded-xl bg-white px-3 py-2 text-[0.7rem] ring-1 ring-black/5"
            >
              <p className="font-semibold">
                {entry.action} · {entry.target}
              </p>
              <p className="text-muted">{entry.detail || '—'}</p>
              <p className="text-muted">
                {entry.actorName} · {new Date(entry.createdAt).toLocaleString('id-ID')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
