import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { VendorActivateButton } from '@/components/vendor/VendorActivateButton';

export const metadata: Metadata = { title: 'Klien vendor', robots: { index: false } };

/**
 * Detail klien milik vendor: daftar undangan + tombol membuat undangan baru
 * (vendor_id ikut tercatat sehingga badge "Presented by" muncul di undangan).
 */
export default async function MitraClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireRole(['reseller', 'super_admin']);
  const actor = { id: session.id, role: session.role };
  const repositories = await getUserRepositories();
  const profiles = await repositories.profiles.listByReseller(session.id).catch(() => []);
  const profile = profiles.find((item) => item.id === id) ?? null;
  if (!profile) notFound();
  if (session.role === 'reseller' && profile.resellerId !== session.id) notFound();

  const invitations = (await repositories.invitations.list(actor)).filter(
    (invitation) => invitation.ownerId === profile.id,
  );

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/mitra" className="text-muted text-[0.68rem] underline">
            ← Ringkasan vendor
          </Link>
          <h1 className="font-display text-xl">{profile.fullName}</h1>
          <p className="text-muted text-xs">{profile.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/configuration/new?owner=${profile.id}`}
            data-testid="client-new-invitation"
            className="rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-xs font-semibold text-white"
          >
            Buat undangan untuk klien ini
          </Link>
        </div>
      </header>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Undangan klien</h2>
        {invitations.length === 0 ? (
          <p className="text-muted rounded-2xl border border-dashed border-black/15 p-5 text-center text-xs">
            Belum ada undangan. Tekan tombol di atas untuk membuat yang pertama.
          </p>
        ) : (
          <ul className="space-y-1.5" data-testid="client-invitations">
            {invitations.map((invitation) => (
              <li
                key={invitation.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs shadow-sm"
              >
                <span>
                  /{invitation.slug}{' '}
                  <span className="text-muted">
                    · {invitation.plan} · {invitation.status}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-3">
                  {invitation.status !== 'active' ? (
                    <VendorActivateButton invitationId={invitation.id} />
                  ) : null}
                  <Link
                    href={`/configuration/${invitation.id}`}
                    className="text-primary font-semibold underline"
                  >
                    Dasbor
                  </Link>
                  <Link
                    href={`/${invitation.slug}`}
                    className="text-muted underline"
                    target="_blank"
                  >
                    Lihat
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-muted rounded-2xl bg-white px-4 py-3 text-[0.7rem] shadow-sm">
        Klien masuk dengan akunnya sendiri dan tidak melihat halaman pembayaran platform — tagihan
        ditangani Anda sebagai vendor.
      </p>
    </div>
  );
}
