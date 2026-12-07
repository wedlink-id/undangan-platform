import Link from 'next/link';
import type { ReactNode } from 'react';
import { logoutAction } from '@/app/(auth)/actions';
import { requireSession } from '@/lib/auth/session';
import { Badge } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const ROLE_LABEL = {
  super_admin: 'Super Admin',
  reseller: 'Reseller',
  client: 'Client',
} as const;

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await requireSession();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link href="/configuration" className="font-script text-primary text-2xl">
            Undangan Digital
          </Link>
          <p className="text-muted text-xs">
            {session.fullName} · <Badge tone="primary">{ROLE_LABEL[session.role]}</Badge>
          </p>
        </div>

        <nav className="flex items-center gap-2">
          {session.role === 'super_admin' ? (
            <Link href="/admin" className="text-sm font-medium underline-offset-4 hover:underline">
              Admin
            </Link>
          ) : null}
          <form action={logoutAction}>
            <Button type="submit" variant="outline" size="sm">
              Keluar
            </Button>
          </form>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="text-muted border-t border-black/5 pt-4 text-xs">
        Fase 1 — data masih memakai repository mock (schema-first). Supabase menyusul.
      </footer>
    </div>
  );
}
