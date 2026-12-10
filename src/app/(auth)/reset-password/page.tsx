import type { Metadata } from 'next';
import { ResetPasswordForm } from './reset-form';

export const metadata: Metadata = { title: 'Atur kata sandi baru', robots: { index: false } };

/**
 * Halaman tujuan setelah pengguna mengeklik tautan "lupa kata sandi" di email.
 * Supabase sudah membuat sesi sementara lewat `/auth/callback`, jadi di sini
 * pengguna cukup mengisi kata sandi baru (`updateUser`).
 */
export default function ResetPasswordPage() {
  return (
    <>
      <h1 className="font-display text-2xl">Atur kata sandi baru</h1>
      <p className="text-muted text-sm">
        Masukkan kata sandi baru untuk akun Anda. Minimal 8 karakter.
      </p>
      <ResetPasswordForm />
    </>
  );
}
