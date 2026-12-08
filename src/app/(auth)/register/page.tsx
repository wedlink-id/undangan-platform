import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { RegisterForm } from './register-form';

export const metadata: Metadata = { title: 'Daftar' };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSessionUser();
  if (session) redirect('/configuration');

  const { next } = await searchParams;

  return (
    <>
      <h1 className="font-display text-2xl">Buat akun</h1>
      <RegisterForm next={next} />
    </>
  );
}
