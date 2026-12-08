import type { Metadata } from 'next';
import { requireRole } from '@/lib/auth/session';
import { getRepositories } from '@/lib/repositories';
import { Badge, Card } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Admin' };

export default async function AdminPage() {
  const session = await requireRole(['super_admin']);
  const repositories = getRepositories();
  const [plans, invitations, themes] = await Promise.all([
    repositories.plans.listActive(),
    repositories.invitations.list({ id: session.id, role: session.role }),
    repositories.themes.listPublished(),
  ]);

  const rupiah = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  });

  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-3">
        <Card>
          <p className="text-muted text-xs">Undangan</p>
          <p className="font-display text-2xl">{invitations.length}</p>
        </Card>
        <Card>
          <p className="text-muted text-xs">Tema terbit</p>
          <p className="font-display text-2xl">{themes.length}</p>
        </Card>
        <Card>
          <p className="text-muted text-xs">Paket aktif</p>
          <p className="font-display text-2xl">{plans.length}</p>
        </Card>
      </section>

      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">Paket &amp; harga (dari database, bukan hardcode)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted text-xs uppercase">
              <tr>
                <th className="py-2 pr-3">Paket</th>
                <th className="py-2 pr-3">Harga</th>
                <th className="py-2 pr-3">Galeri</th>
                <th className="py-2 pr-3">Tamu</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((plan) => (
                <tr key={plan.id} className="border-t border-black/5">
                  <td className="py-2 pr-3 font-medium capitalize">{plan.name}</td>
                  <td className="py-2 pr-3">
                    {rupiah.format(plan.price)}
                    {plan.priceBefore ? (
                      <span className="text-muted ml-2 text-xs line-through">
                        {rupiah.format(plan.priceBefore)}
                      </span>
                    ) : null}
                  </td>
                  <td className="py-2 pr-3">{plan.galleryLimit}</td>
                  <td className="py-2 pr-3">
                    {plan.guestLimit === 0 ? 'Tanpa link tamu' : (plan.guestLimit ?? 'Tanpa batas')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">Semua undangan</h2>
        <ul className="space-y-2">
          {invitations.map((invitation) => (
            <li key={invitation.id} className="flex items-center justify-between gap-3 text-sm">
              <span>
                /{invitation.slug}{' '}
                <span className="text-muted text-xs">({invitation.themeSlug})</span>
              </span>
              <Badge tone={invitation.status === 'active' ? 'primary' : 'muted'}>
                {invitation.status}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
