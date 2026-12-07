import type { Metadata } from 'next';
import Link from 'next/link';
import { requireSession } from '@/lib/auth/session';
import { getRepositories } from '@/lib/repositories';
import { Badge, Card } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Dasbor' };

export default async function ConfigurationPage() {
  const session = await requireSession();
  const repositories = getRepositories();
  const actor = { id: session.id, role: session.role };
  const invitations = await repositories.invitations.list(actor);

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="font-display text-2xl">Undangan saya</h1>
        <p className="text-muted text-sm">
          {invitations.length} undangan terdaftar. Editor lengkap tersedia di Fase 5.
        </p>
      </div>

      {invitations.length === 0 ? (
        <Card>
          <p className="text-sm">
            Belum ada undangan. Pembuatan undangan dari katalog tersedia pada Fase 5–7.
          </p>
        </Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {invitations.map((invitation) => {
            const events = invitation.content.events;
            const couple = invitation.content.couple;
            return (
              <li key={invitation.id}>
                <Card className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-lg leading-tight">
                        {couple.bride.name || 'Mempelai'} &amp; {couple.groom.name || 'Mempelai'}
                      </p>
                      <p className="text-muted text-xs">/{invitation.slug}</p>
                    </div>
                    <Badge tone={invitation.status === 'active' ? 'primary' : 'muted'}>
                      {invitation.status}
                    </Badge>
                  </div>

                  <dl className="text-muted grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-ink font-medium">Tema</dt>
                      <dd>{invitation.themeSlug}</dd>
                    </div>
                    <div>
                      <dt className="text-ink font-medium">Paket</dt>
                      <dd className="capitalize">{invitation.plan}</dd>
                    </div>
                    <div>
                      <dt className="text-ink font-medium">Acara</dt>
                      <dd>{events.length} acara</dd>
                    </div>
                    <div>
                      <dt className="text-ink font-medium">Bahasa</dt>
                      <dd>{invitation.lang.toUpperCase()}</dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap gap-3 text-xs font-medium">
                    <Link
                      href={`/configuration/${invitation.id}/gallery`}
                      className="underline underline-offset-4"
                    >
                      Galeri
                    </Link>
                    <Link
                      href={`/configuration/${invitation.id}/wishes`}
                      className="underline underline-offset-4"
                    >
                      Moderasi ucapan
                    </Link>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <Card className="space-y-2">
        <h2 className="text-sm font-semibold">Yang sudah aktif di Fase 1</h2>
        <ul className="text-muted list-inside list-disc space-y-1 text-sm">
          <li>Login/register + proteksi route dashboard &amp; admin per peran.</li>
          <li>Skema Zod 16 section, tipe SectionDataMap, override per grup tamu.</li>
          <li>Repository mock (data sama dengan seed) + implementasi Supabase siap.</li>
          <li>Validasi batas paket di server action tamu.</li>
        </ul>
        <p className="text-muted text-xs">
          Cek{' '}
          <Link href="/admin" className="underline">
            /admin
          </Link>{' '}
          dengan akun super admin.
        </p>
      </Card>
    </div>
  );
}
