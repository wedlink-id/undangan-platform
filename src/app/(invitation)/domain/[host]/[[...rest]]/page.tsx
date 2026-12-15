import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublicInvitationPage } from '@/components/invitation/public-invitation-page';
import { getPublicInvitationByCode, getSlugByHost } from '@/features/invitations/public-data';
import { normalizeHost } from '@/lib/domains/host';
import { buildInvitationMetadata } from '@/lib/seo/metadata';
import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ host: string; rest?: string[] }>;
  searchParams: Promise<{ to?: string }>;
}

/**
 * Undangan yang dibuka lewat domain kustom (Fase 18).
 *
 * Middleware me-rewrite host non-platform ke rute ini tanpa menyentuh database
 * di edge; pemetaan host → slug dilakukan di server lewat repository (mock
 * in-memory atau RPC `public_invitation_slug_by_domain`).
 *
 * - host tak dikenal / domain tidak aktif → 404 netral (tanpa data apa pun)
 * - domain aktif → undangan dirender seperti biasa, canonical memakai host itu
 */
async function resolveHost(host: string): Promise<{ host: string; slug: string | null }> {
  const normalized = normalizeHost(decodeURIComponent(host));
  if (!normalized) return { host: normalized, slug: null };
  return { host: normalized, slug: await getSlugByHost(normalized) };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { host, rest } = await params;
  const resolved = await resolveHost(host);
  if (!resolved.slug) {
    return { title: 'Undangan tidak ditemukan', robots: { index: false, follow: false } };
  }
  const guestCode = rest?.[0];
  const invitation = await getPublicInvitationByCode(resolved.slug, guestCode ?? null);
  if (!invitation) {
    return { title: 'Undangan tidak ditemukan', robots: { index: false, follow: false } };
  }
  return buildInvitationMetadata(invitation, {
    slug: resolved.slug,
    guestCode: guestCode ?? undefined,
    appUrl: env.NEXT_PUBLIC_APP_URL,
    host: resolved.host,
  });
}

export default async function DomainInvitationPage({ params, searchParams }: PageProps) {
  const { host, rest } = await params;
  const { to } = await searchParams;
  const resolved = await resolveHost(host);
  if (!resolved.slug) notFound();
  if (rest && rest.length > 1) notFound();

  return <PublicInvitationPage slug={resolved.slug} guestCode={rest?.[0]} to={to} />;
}
