import { notFound } from 'next/navigation';
import { AppearanceEditor } from '@/components/editor/appearance/AppearanceEditor';
import { DraftProvider } from '@/components/editor/DraftProvider';
import { getUserRepositories } from '@/lib/repositories/server';
import { requireSession } from '@/lib/auth/session';
import { resolveDesignLock } from '@/features/invitations/design-lock';
import { getThemeManifest } from '@/themes/_core/registry';
import type { InvitationDTO } from '@/types/dto';

/** Panel Tampilan (docs/15 §3) untuk `?menu=appearance&form=design|edit|advanced`. */
export async function AppearancePanel({
  invitation,
  formKey,
}: {
  invitation: InvitationDTO;
  formKey: string;
}) {
  const repositories = await getUserRepositories();
  const [themes, plan] = await Promise.all([
    repositories.themes.listPublished(),
    repositories.plans.get(invitation.plan),
  ]);
  if (!plan) notFound();
  const session = await requireSession();
  const designLock = await resolveDesignLock(
    { id: session.id, role: session.role },
    invitation,
    (vendorId) => repositories.vendors.getById(vendorId),
  );
  const manifest = getThemeManifest(invitation.themeSlug);
  const initialForm = formKey === 'edit' ? 'edit' : formKey === 'advanced' ? 'advanced' : 'design';

  return (
    <DraftProvider invitation={invitation}>
      <AppearanceEditor
        invitation={invitation}
        themes={themes}
        manifest={manifest}
        plan={invitation.plan}
        features={plan.features}
        initialForm={initialForm}
        designLocked={designLock.locked}
      />
    </DraftProvider>
  );
}
