import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { RegisterForm } from './register-form';

export const metadata: Metadata = { title: 'Daftar' };

export default async function RegisterPage() {
  const session = await getSessionUser();
  if (session) redirect('/configuration');

  return (
    <>
      <h1 className="font-display text-2xl">Buat akun</h1>
      <RegisterForm />
    </>
  );
}
