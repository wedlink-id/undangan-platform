import type { Metadata } from 'next';
import Link from 'next/link';
import { ForgotPasswordForm } from './forgot-form';

export const metadata: Metadata = { title: 'Lupa kata sandi', robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="font-display text-2xl">Lupa kata sandi</h1>
      <p className="text-muted text-sm">
        Masukkan email akun Anda. Bila terdaftar, kami mengirim tautan untuk mengatur kata sandi
        baru.
      </p>
      <ForgotPasswordForm />
      <p className="text-muted text-center text-sm">
        Ingat kata sandinya?{' '}
        <Link
          href="/login"
          className="text-primary font-semibold underline-offset-4 hover:underline"
        >
          Masuk
        </Link>
      </p>
    </>
  );
}
