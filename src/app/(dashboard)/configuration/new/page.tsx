import type { Metadata } from 'next';
import Link from 'next/link';
import { NewInvitationForm } from '@/app/(dashboard)/configuration/new/new-invitation-form';
import { requireSession } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';

export const metadata: Metadata = { title: 'Buat undangan', robots: { index: false } };

export default async function NewInvitationPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string; owner?: string }>;
}) {
  const session = await requireSession('/configuration/new');
  const { theme, owner } = await searchParams;
  const themes = await (await getUserRepositories()).themes.listPublished();

  // Vendor membuat undangan atas nama klien: pastikan klien ini miliknya.
  let ownerProfile: { id: string; fullName: string } | null = null;
  if (owner && session.role === 'reseller') {
    const clients = await (
      await getUserRepositories()
    ).profiles
      .listByReseller(session.id)
      .catch(() => []);
    const profile = clients.find((item) => item.id === owner);
    if (profile) ownerProfile = { id: profile.id, fullName: profile.fullName };
  }

  return (
    <div className="min-h-dvh bg-[#f6f1f3]">
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <header className="mb-4 flex items-center justify-between gap-3">
          <div>
            <Link href="/configuration" className="text-muted text-xs underline underline-offset-4">
              ← Undangan saya
            </Link>
            {ownerProfile ? (
              <p
                className="text-primary mt-1 text-[0.7rem] font-semibold"
                data-testid="owner-banner"
              >
                Untuk klien: {ownerProfile.fullName}
              </p>
            ) : null}
            <h1 className="font-display mt-1 text-2xl">Buat undangan</h1>
            <p className="text-muted text-sm">
              Pilih tema dan isi nama mempelai. Konten bisa diubah kapan saja tanpa ganti tema.
            </p>
          </div>
        </header>

        {themes.length === 0 ? (
          <p className="text-muted text-sm">Belum ada tema terbit. Hubungi admin.</p>
        ) : (
          <NewInvitationForm themes={themes} initialThemeSlug={theme} ownerId={ownerProfile?.id} />
        )}
      </div>
    </div>
  );
}
