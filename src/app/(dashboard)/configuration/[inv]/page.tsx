import { notFound } from 'next/navigation';
import { AppearancePanel } from '@/components/dashboard/panels/AppearancePanel';
import { DashboardPanel } from '@/components/dashboard/panels/DashboardPanel';
import { ExtrasPanel } from '@/components/dashboard/panels/ExtrasPanel';
import { GuestsPanel } from '@/components/dashboard/panels/GuestsPanel';
import { HelpPanel } from '@/components/dashboard/panels/HelpPanel';
import { SettingsPanel } from '@/components/dashboard/panels/SettingsPanel';
import { loadInvitationForDashboard } from '@/features/invitations/load';
import { getUserRepositories } from '@/lib/repositories/server';
import { planLabel } from '@/lib/plans/gating';
import { resolveServerMenu } from '@/lib/dashboard/server';

/**
 * Halaman dashboard tunggal dengan URL state `?menu=&form=` (docs/15 §1).
 * Rute lama (/appearance, /guests, …) tetap ada dan merender panel yang sama,
 * jadi tautan lama dan bookmark pengguna tidak patah.
 */
export default async function DashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ inv: string }>;
  searchParams: Promise<{ menu?: string; form?: string }>;
}) {
  const { inv } = await params;
  const query = await searchParams;
  const { session, invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  const { menu, form } = resolveServerMenu(query);

  switch (menu.key) {
    case 'appearance':
      return <AppearancePanel invitation={invitation} formKey={form.key} />;
    case 'guests':
      return <GuestsPanel session={session} invitation={invitation} formKey={form.key} />;
    case 'settings':
      return <SettingsPanel invitation={invitation} formKey={form.key} />;
    case 'extras': {
      const plan = await (await getUserRepositories()).plans.get(invitation.plan);
      return (
        <ExtrasPanel
          invitation={invitation}
          formKey={form.key}
          features={plan?.features}
          planLabel={planLabel(invitation.plan)}
        />
      );
    }
    case 'help':
      return <HelpPanel formKey={form.key} />;
    default:
      return <DashboardPanel session={session} invitation={invitation} />;
  }
}
