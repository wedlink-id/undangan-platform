import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireSession } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { GalleryEditor } from './gallery-editor';

export const metadata: Metadata = { title: 'Galeri Undangan' };

export default async function GalleryPage({ params }: { params: Promise<{ inv: string }> }) {
  const session = await requireSession();
  const { inv } = await params;
  const actor = { id: session.id, role: session.role };
  const repositories = await getUserRepositories();

  const invitation = await repositories.invitations.get(actor, inv);
  if (!invitation) notFound();

  const plan = await repositories.plans.get(invitation.plan);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-muted text-xs">
            <Link href="/configuration" className="underline">
              Dasbor
            </Link>{' '}
            / {invitation.slug}
          </p>
          <h1 className="font-display text-2xl">Galeri</h1>
          <p className="text-muted text-sm">
            Paket {plan?.name ?? invitation.plan} · kuota {plan?.galleryLimit ?? 0} foto.
          </p>
        </div>
        <Link
          href={`/configuration/${invitation.id}/wishes`}
          className="text-sm font-medium underline underline-offset-4"
        >
          Moderasi ucapan
        </Link>
      </div>

      <GalleryEditor
        invitationId={invitation.id}
        initialGallery={invitation.content.gallery}
        limit={plan?.galleryLimit ?? 0}
      />
    </div>
  );
}
