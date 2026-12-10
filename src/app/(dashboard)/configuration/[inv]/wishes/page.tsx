import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireSession } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { setWishVisibilityAction } from '@/features/wishes/moderation-actions';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Moderasi Ucapan' };

export default async function WishesModerationPage({
  params,
}: {
  params: Promise<{ inv: string }>;
}) {
  const session = await requireSession();
  const { inv } = await params;
  const actor = { id: session.id, role: session.role };
  const repositories = await getUserRepositories();

  const invitation = await repositories.invitations.get(actor, inv);
  if (!invitation) notFound();

  const wishes = await repositories.wishes.listAll(actor, invitation.id);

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
          <h1 className="font-display text-2xl">Ucapan &amp; doa</h1>
          <p className="text-muted text-sm">
            {wishes.length} ucapan · sembunyikan yang tidak pantas ditampilkan.
          </p>
        </div>
        <Link
          href={`/configuration/${invitation.id}/gallery`}
          className="text-sm font-medium underline underline-offset-4"
        >
          Kelola galeri
        </Link>
      </div>

      {wishes.length === 0 ? (
        <Card>
          <p className="text-sm">Belum ada ucapan masuk.</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {wishes.map((wish) => (
            <li key={wish.id}>
              <Card className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">{wish.name}</p>
                    <Badge tone={wish.isApproved ? 'primary' : 'muted'}>
                      {wish.isApproved ? 'tampil' : 'disembunyikan'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm break-words">{wish.message}</p>
                  <p className="text-muted mt-1 text-xs">
                    {new Date(wish.createdAt).toLocaleString('id-ID')}
                  </p>
                </div>
                <form action={setWishVisibilityAction}>
                  <input type="hidden" name="wishId" value={wish.id} />
                  <input type="hidden" name="invitationId" value={invitation.id} />
                  <input type="hidden" name="approved" value={wish.isApproved ? 'false' : 'true'} />
                  <Button type="submit" variant="outline" size="sm">
                    {wish.isApproved ? 'Sembunyikan' : 'Tampilkan'}
                  </Button>
                </form>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
