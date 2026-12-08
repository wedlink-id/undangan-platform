import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { RegisterForm } from './register-form';

export const metadata: Metadata = { title: 'Daftar' };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; as?: string }>;
}) {
  const session = await getSessionUser();
  if (session) redirect('/configuration');

  const { next, as } = await searchParams;
  const vendor = as === 'vendor';

  return (
    <>
      <h1 className="font-display text-2xl">{vendor ? 'Daftar sebagai vendor' : 'Buat akun'}</h1>
      <p className="text-muted mb-2 text-sm">
        {vendor
          ? 'Jual undangan atas nama usaha Anda: harga jual bebas, nama & logo usaha tampil di undangan klien.'
          : 'Satu akun untuk membuat dan mengelola undangan pernikahan digital.'}
      </p>
      <RegisterForm next={next} asVendor={vendor} />
    </>
  );
}
