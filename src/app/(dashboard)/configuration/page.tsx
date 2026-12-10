import type { Metadata } from 'next';
import Link from 'next/link';
import { logoutAction } from '@/app/(auth)/actions';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { requireSession } from '@/lib/auth/session';
import { coupleTitle } from '@/lib/content/defaults';
import { preparationProgress } from '@/lib/invitations/draft';
import { getUserRepositories } from '@/lib/repositories/server';

export const metadata: Metadata = { title: 'Undangan saya', robots: { index: false } };

const STATUS_LABEL = {
  draft: 'Draf',
  trial: 'Trial',
  active: 'Aktif',
  expired: 'Kedaluwarsa',
} as const;

const PLAN_LABEL = {
  basic: 'Basic',
  premium: 'Premium',
  eksklusif: 'Eksklusif',
  luxury: 'Luxury',
} as const;

export default async function ConfigurationPage() {
  const session = await requireSession();
  const actor = { id: session.id, role: session.role };
  const invitations = await (await getUserRepositories()).invitations.list(actor);

  return (
    <div className="min-h-dvh bg-[#f6f1f3]">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/" className="font-script text-primary text-2xl">
              Undangan Digital
            </Link>
            <p className="text-muted text-xs">
              {session.fullName} · {invitations.length} undangan
            </p>
          </div>
          <div className="flex items-center gap-2">
            {session.role === 'super_admin' ? (
              <Link
                href="/admin"
                className="text-sm font-medium underline-offset-4 hover:underline"
              >
                Admin
              </Link>
            ) : null}
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                Keluar
              </Button>
            </form>
          </div>
        </header>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl">Undangan saya</h1>
            <p className="text-muted text-sm">
              Pilih undangan untuk membuka dashboard editor &amp; pratinjau langsung.
            </p>
          </div>
          <Link
            href="/configuration/new"
            data-testid="create-invitation"
            className="rounded-2xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-5 py-3 text-sm font-semibold text-white shadow-sm"
          >
            + Buat undangan
          </Link>
        </div>

        {invitations.length === 0 ? (
          <Card className="mt-5 space-y-3">
            <p className="text-sm">Belum ada undangan.</p>
            <Link
              href="/configuration/new"
              className="text-primary text-sm font-semibold underline"
            >
              Buat undangan pertama Anda
            </Link>
          </Card>
        ) : (
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {invitations.map((invitation) => {
              const progress = preparationProgress(invitation.content);
              return (
                <li key={invitation.id}>
                  <Card className="flex h-full flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display truncate text-lg leading-tight">
                          {coupleTitle(invitation.content)}
                        </p>
                        <p className="text-muted truncate text-xs">/{invitation.slug}</p>
                      </div>
                      <Badge tone={invitation.status === 'active' ? 'primary' : 'muted'}>
                        {STATUS_LABEL[invitation.status]}
                      </Badge>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[0.7rem]">
                        <span className="text-muted">
                          Persiapan {progress.done}/{progress.total}
                        </span>
                        <span className="text-muted">{PLAN_LABEL[invitation.plan]}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#e11d48] to-[#fb7185]"
                          style={{ width: `${progress.percent}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-auto flex flex-wrap items-center gap-3 text-xs font-semibold">
                      <Link
                        href={`/configuration/${invitation.id}`}
                        className="text-primary underline underline-offset-4"
                      >
                        Kelola
                      </Link>
                      <a
                        href={`/${invitation.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-muted underline underline-offset-4"
                      >
                        Lihat undangan
                      </a>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
