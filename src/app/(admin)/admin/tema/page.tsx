import type { Metadata } from 'next';
import { AdminThemeRow } from '@/components/admin/AdminThemeRow';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

export const metadata: Metadata = { title: 'Tema · Admin', robots: { index: false } };

export default async function AdminThemesPage() {
  const session = await requireRole(['super_admin']);
  const themes = await (
    await getUserRepositories()
  ).themes.listAll({ id: session.id, role: session.role });

  return (
    <div className="space-y-4">
      <header>
        <h2 className="font-display text-xl">{t('admin.themes.heading')}</h2>
        <p className="text-muted text-xs">{t('admin.themes.hint')}</p>
      </header>

      <div className="rounded-card overflow-x-auto border border-black/5 bg-white">
        <table className="w-full min-w-[820px] text-left text-xs" data-testid="themes-table">
          <thead className="text-muted bg-black/[0.02] text-[0.6rem] tracking-[0.12em] uppercase">
            <tr>
              <th className="px-3 py-2">Tema</th>
              <th className="px-3 py-2">{t('admin.themes.tier')}</th>
              <th className="px-3 py-2">{t('admin.themes.badges')}</th>
              <th className="px-3 py-2">{t('admin.themes.order')}</th>
              <th className="px-3 py-2">{t('admin.themes.usage')}</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {themes.map((theme) => (
              <AdminThemeRow key={theme.slug} theme={theme} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted text-[0.68rem]">
        {themes.length} keluarga tema · {themes.filter((theme) => theme.isPublished).length} terbit.
        Perubahan langsung tampil di katalog publik setelah halaman di-refresh.
      </p>
    </div>
  );
}
