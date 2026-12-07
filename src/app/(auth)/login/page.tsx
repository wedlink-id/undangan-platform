import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Masuk' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSessionUser();
  if (session) redirect('/configuration');

  const { next } = await searchParams;

  return (
    <>
      <h1 className="font-display text-2xl">Masuk ke dashboard</h1>
      <LoginForm next={next} />
      <div className="text-muted space-y-1 rounded-2xl border border-dashed border-black/10 p-4 text-xs">
        <p className="text-ink font-semibold">Akun demo (data seed)</p>
        <p>superadmin@undangan.test · reseller@undangan.test</p>
        <p>client@undangan.test · client2@undangan.test</p>
        <p>Kata sandi semua akun: Rahasia123!</p>
      </div>
    </>
  );
}
