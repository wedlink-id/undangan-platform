import { notFound } from 'next/navigation';
import { SettingsForms } from '@/components/editor/settings/SettingsForms';
import { loadInvitationForDashboard } from '@/features/invitations/load';
import { env } from '@/lib/env';
import { getRepositories } from '@/lib/repositories';

function timezoneOf(value: string): 'WIB' | 'WITA' | 'WIT' {
  return value === 'WITA' || value === 'WIT' ? value : 'WIB';
}

export default async function SettingsPage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  const plan = await getRepositories().plans.get(invitation.plan);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl">Pengaturan</h1>
        <p className="text-muted text-sm">Slug, bahasa, privasi, zona waktu, dan lainnya.</p>
      </div>

      <SettingsForms
        invitation={invitation}
        features={plan?.features ?? {}}
        timezone={timezoneOf(invitation.content.countdown.timezone)}
        publicBaseUrl={env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')}
      />
    </div>
  );
}
