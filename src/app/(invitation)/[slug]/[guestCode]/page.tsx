import type { Metadata } from 'next';
import { PublicInvitationPage } from '@/components/invitation/public-invitation-page';
import { getCachedPublicInvitation } from '@/features/invitations/public-data';
import { buildInvitationMetadata } from '@/lib/seo/metadata';
import { env } from '@/lib/env';

export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string; guestCode: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, guestCode } = await params;
  const invitation = await getCachedPublicInvitation(slug);
  if (!invitation) {
    return { title: 'Undangan tidak ditemukan', robots: { index: false, follow: false } };
  }
  return buildInvitationMetadata(invitation, {
    slug,
    guestCode,
    appUrl: env.NEXT_PUBLIC_APP_URL,
  });
}

export default async function InvitationByGuestPage({ params }: PageProps) {
  const { slug, guestCode } = await params;
  return <PublicInvitationPage slug={slug} guestCode={guestCode} />;
}
