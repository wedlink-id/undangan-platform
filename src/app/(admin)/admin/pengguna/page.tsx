import type { Metadata } from 'next';
import { AdminInvitations, AdminProfiles } from '@/components/admin/AdminPeople';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

export const metadata: Metadata = { title: 'Pengguna · Admin', robots: { index: false } };

export default async function AdminUsersPage() {
  const session = await requireRole(['super_admin']);
  const actor = { id: session.id, role: session.role };
  const repositories = await getUserRepositories();
  const [profiles, invitations] = await Promise.all([
    repositories.profiles.listAll(actor),
    repositories.invitations.list(actor),
  ]);

  const owners = profiles.filter((profile) => profile.role !== 'super_admin');

  return (
    <div className="space-y-5">
      <header>
        <h2 className="font-display text-xl">{t('admin.users.heading')}</h2>
        <p className="text-muted text-xs">
          Nonaktifkan akun yang melanggar ketentuan, pindahkan kepemilikan undangan, atau hapus
          undangan dengan konfirmasi slug.
        </p>
      </header>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">{t('admin.users.accounts')}</h3>
        <AdminProfiles profiles={profiles} />
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">{t('admin.users.invitations')}</h3>
        <AdminInvitations
          invitations={invitations}
          owners={owners.length > 0 ? owners : profiles}
        />
      </section>
    </div>
  );
}
