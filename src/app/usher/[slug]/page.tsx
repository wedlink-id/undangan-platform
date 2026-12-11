import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { UsherGate } from '@/components/checkin/UsherGate';
import { UsherPanel, type UsherEntry, type UsherGuest } from '@/components/checkin/UsherPanel';
import { coupleTitle } from '@/lib/content/defaults';
import { USHER_COOKIE, verifyUsherToken } from '@/lib/checkin/usher-session';
import { getRepositories } from '@/lib/repositories';
import { getAdminRepositories } from '@/lib/repositories/server';
import type { RepoActor } from '@/types/dto';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: 'Aplikasi usher',
    robots: { index: false, follow: false },
    manifest: `/usher/${slug}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: 'Buku tamu', statusBarStyle: 'default' },
  };
}

/**
 * Aplikasi usher hari H (Fase 20A lanjutan) — `/usher/{slug}`.
 *
 * Sengaja tidak memakai layout dasbor: perangkat usher hanya butuh satu layar
 * besar dan cepat. Tanpa cookie yang sah, halaman ini hanya menampilkan gerbang
 * PIN; data tamu baru dibaca setelah PIN benar.
 */
export default async function UsherPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const publicRepositories = await getRepositories();
  const publicInvitation = await publicRepositories.invitations.getPublic(slug);
  if (!publicInvitation) notFound();

  const title = coupleTitle(publicInvitation.content);

  const store = await cookies();
  const session = verifyUsherToken(store.get(USHER_COOKIE)?.value);
  const authorized = Boolean(session && session.invitationId === publicInvitation.id);

  if (!authorized || !session) {
    return (
      <main className="mx-auto min-h-dvh w-full max-w-sm px-4 py-10" id="konten-usher">
        <UsherGate slug={slug} coupleTitle={title} />
      </main>
    );
  }

  // Setelah PIN benar, data tamu dibaca dengan service role: usher bukan akun
  // platform, dan cookie-nya sudah diverifikasi terikat ke undangan ini.
  const admin = await getAdminRepositories();
  const system: RepoActor = { id: 'system', role: 'super_admin' };
  const invitation = await admin.invitations.get(system, session.invitationId);
  if (!invitation) notFound();

  const [guests, entries, summary] = await Promise.all([
    admin.guests.list(system, invitation.id),
    admin.checkin.list(system, invitation.id),
    admin.checkin.summary(system, invitation.id),
  ]);

  const usherGuests: UsherGuest[] = guests.map((guest) => ({
    id: guest.id,
    name: guest.name,
    code: guest.code,
    paxLimit: guest.paxLimit,
  }));
  const usherEntries: UsherEntry[] = entries.map((entry) => ({
    id: entry.id,
    guestId: entry.guestId,
    guestName: entry.guestName,
    arrivalNo: entry.arrivalNo,
    pax: entry.pax,
    method: entry.method,
  }));

  return (
    <main className="mx-auto min-h-dvh w-full max-w-sm px-4 py-6" id="konten-usher">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-muted text-[0.62rem] tracking-[0.18em] uppercase">Buku tamu</p>
          <h1 className="font-display truncate text-base">{title}</h1>
        </div>
        <Link href="/" className="text-muted shrink-0 text-[0.62rem] underline underline-offset-4">
          Tentang
        </Link>
      </div>

      <UsherPanel
        slug={slug}
        invitationId={invitation.id}
        usherName={session.name}
        guests={usherGuests}
        entries={usherEntries}
        summary={summary}
      />
    </main>
  );
}
