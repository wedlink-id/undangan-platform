import { notFound } from 'next/navigation';
import { AppearanceEditor } from '@/components/editor/appearance/AppearanceEditor';
import { DraftProvider } from '@/components/editor/DraftProvider';
import { loadInvitationForDashboard } from '@/features/invitations/load';
import { getRepositories } from '@/lib/repositories';
import { getThemeManifest } from '@/themes/_core/registry';

export default async function AppearancePage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  const repositories = getRepositories();
  const [themes, plan] = await Promise.all([
    repositories.themes.listPublished(),
    repositories.plans.get(invitation.plan),
  ]);
  const manifest = getThemeManifest(invitation.themeSlug);

  return (
    <DraftProvider invitation={invitation}>
      <AppearanceEditor
        invitation={invitation}
        themes={themes}
        manifest={manifest}
        plan={invitation.plan}
        features={plan?.features ?? {}}
      />
    </DraftProvider>
  );
}
