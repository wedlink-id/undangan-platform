import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { getAuthMode } from '@/lib/auth/mode';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Masuk' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const session = await getSessionUser();
  if (session) redirect('/configuration');

  const { next, error } = await searchParams;

  // Kotak kredensial demo hanya muncul saat auth mock (pengembangan lokal).
  // Di produksi (Supabase Auth) akun demo tidak pernah ada.
  const showDemoAccounts = getAuthMode() === 'mock';

  return (
    <>
      <h1 className="font-display text-2xl">Masuk ke dashboard</h1>
      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        >
          {error === 'tautan-kedaluwarsa'
            ? 'Tautan sudah kedaluwarsa. Minta tautan baru lewat halaman lupa kata sandi.'
            : 'Tautan tidak valid. Coba masuk lagi atau minta tautan baru.'}
        </p>
      ) : null}
      <LoginForm next={next} />
      {showDemoAccounts ? (
        <div className="text-muted space-y-1 rounded-2xl border border-dashed border-black/10 p-4 text-xs">
          <p className="text-ink font-semibold">Akun demo (auth mock lokal)</p>
          <p>superadmin@undangan.test · reseller@undangan.test</p>
          <p>client@undangan.test · client2@undangan.test</p>
          <p>Kata sandi semua akun: Rahasia123!</p>
          <p className="pt-1">
            Kotak ini tidak muncul di produksi karena produksi memakai Supabase Auth.
          </p>
        </div>
      ) : null}
    </>
  );
}
