import { notFound } from 'next/navigation';
import { DraftProvider } from '@/components/editor/DraftProvider';
import { SectionEditor } from '@/components/editor/SectionEditor';
import { loadInvitationForDashboard } from '@/features/invitations/load';
import { getUserRepositories } from '@/lib/repositories/server';

export default async function ContentPage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  const plan = await (await getUserRepositories()).plans.get(invitation.plan);

  return (
    <DraftProvider invitation={invitation}>
      <SectionEditor
        invitationId={invitation.id}
        features={plan?.features ?? {}}
        galleryLimit={plan?.galleryLimit ?? 2}
      />
    </DraftProvider>
  );
}
