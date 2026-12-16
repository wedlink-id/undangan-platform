import Link from 'next/link';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AdminNav } from '@/components/admin/AdminNav';
import { logoutAction } from '@/app/(auth)/actions';
import { requireRole } from '@/lib/auth/session';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

export const metadata: Metadata = {
  title: 'Panel admin',
  robots: { index: false, follow: false },
};

/**
 * Semua halaman /admin dijaga di layout (server) dengan `requireRole`, dan
 * setiap server action memeriksa peran sekali lagi. RLS Supabase menjadi
 * lapisan ketiga: hanya profil `super_admin` yang boleh menulis tabel admin.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await requireRole(['super_admin']);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-muted text-xs font-semibold tracking-widest uppercase">
              {t('admin.role')}
            </p>
            <h1 className="font-display text-2xl">{t('admin.title')}</h1>
            <p className="text-muted text-[0.7rem]">{session.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/configuration"
              className="text-sm font-medium underline-offset-4 hover:underline"
            >
              {t('admin.nav.back')}
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="text-muted inline-flex min-h-11 items-center rounded-xl border border-black/10 px-3 text-xs font-medium"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
        <AdminNav />
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
