import Link from 'next/link';
import type { ReactNode } from 'react';
import { requireRole } from '@/lib/auth/session';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireRole(['super_admin']);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-muted text-xs font-semibold tracking-widest uppercase">Super Admin</p>
          <h1 className="font-display text-2xl">Panel Admin</h1>
        </div>
        <Link
          href="/configuration"
          className="text-sm font-medium underline-offset-4 hover:underline"
        >
          Ke dasbor
        </Link>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
