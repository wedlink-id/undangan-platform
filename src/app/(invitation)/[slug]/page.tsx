import type { Metadata } from 'next';
import { PublicInvitationPage } from '@/components/invitation/public-invitation-page';
import {
  getCachedPublicInvitation,
  getPublicCustomDomain,
  getPublicInvitationState,
} from '@/features/invitations/public-data';
import { buildInvitationMetadata } from '@/lib/seo/metadata';
import { env } from '@/lib/env';

export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ to?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const invitation = await getCachedPublicInvitation(slug);
  if (!invitation) {
    const state = await getPublicInvitationState(slug);
    if (state.found && state.isPrivate) {
      return { title: 'Undangan privat', robots: { index: false, follow: false } };
    }
    return { title: 'Undangan tidak ditemukan', robots: { index: false, follow: false } };
  }
  // Canonical & OG memakai domain kustom bila sudah aktif (Fase 18).
  const customHost = await getPublicCustomDomain(slug);
  return buildInvitationMetadata(invitation, {
    slug,
    appUrl: env.NEXT_PUBLIC_APP_URL,
    host: customHost,
  });
}

export default async function InvitationBySlugPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { to } = await searchParams;
  return <PublicInvitationPage slug={slug} to={to} />;
}
