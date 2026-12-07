import { notFound } from 'next/navigation';
import { DraftProvider } from '@/components/editor/DraftProvider';
import { WizardSteps } from '@/components/editor/WizardSteps';
import { loadInvitationForDashboard } from '@/features/invitations/load';

export default async function WizardPage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  return (
    <DraftProvider invitation={invitation}>
      <WizardSteps />
    </DraftProvider>
  );
}
