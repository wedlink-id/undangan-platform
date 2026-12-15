import type { Metadata } from 'next';
import { localizeContent } from '@/lib/content/localize';
import { notFound } from 'next/navigation';
import { PreviewLive } from '@/components/preview/PreviewLive';
import { loadInvitationForDashboard } from '@/features/invitations/load';
import type { PublicInvitationDTO } from '@/types/dto';

export const metadata: Metadata = {
  title: 'Pratinjau undangan',
  robots: { index: false, follow: false },
};

/**
 * Pratinjau hidup (noindex) — hanya untuk pemilik/reseller/super admin.
 * Konten awal dirender di server, lalu diperbarui lewat postMessage dari
 * dashboard (validasi origin + Zod di PreviewLive).
 */
export default async function PreviewPage({ params }: { params: Promise<{ inv: string }> }) {
  const { inv } = await params;
  const { invitation } = await loadInvitationForDashboard(inv);
  if (!invitation) notFound();

  const initial: PublicInvitationDTO = {
    id: invitation.id,
    slug: invitation.slug,
    themeSlug: invitation.themeSlug,
    plan: invitation.plan,
    status: invitation.status,
    lang: invitation.lang,
    content: localizeContent(invitation.content, invitation.lang),
    design: invitation.design,
    sectionOrder: invitation.sectionOrder,
    sectionVisible: invitation.sectionVisible,
    music: invitation.music,
    isIndexable: false,
    isPrivate: false,
  };

  return <PreviewLive initial={initial} />;
}
