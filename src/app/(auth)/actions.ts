'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createMockUser, verifyCredentials } from '@/lib/auth/mock-store';
import { getRepositories } from '@/lib/repositories';
import { clearSessionCookie, setSessionCookie } from '@/lib/auth/session';

/**
 * Server action autentikasi (mock).
 * Saat Supabase Auth aktif: ganti isi dua aksi ini dengan
 * `supabase.auth.signInWithPassword` / `signUp`, sisanya tetap.
 */

export interface AuthFormState {
  status: 'idle' | 'error';
  message?: string;
  fieldErrors?: Record<string, string>;
}

const emailSchema = z.string().trim().toLowerCase().email('Format email tidak valid.');

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, 'Kata sandi minimal 8 karakter.'),
  next: z.string().optional(),
});

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80),
    email: emailSchema,
    password: z
      .string()
      .min(8, 'Kata sandi minimal 8 karakter.')
      .max(72, 'Kata sandi maksimal 72 karakter.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Konfirmasi kata sandi tidak sama.',
    path: ['confirmPassword'],
  });

function safeNext(next: string | undefined): string {
  if (!next) return '/configuration';
  // Hanya izinkan path internal
  if (!next.startsWith('/') || next.startsWith('//')) return '/configuration';
  return next;
}

export async function loginAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    next: formData.get('next') ?? undefined,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { status: 'error', message: 'Periksa kembali isian Anda.', fieldErrors };
  }

  const user = verifyCredentials(parsed.data.email, parsed.data.password);
  if (!user) {
    return { status: 'error', message: 'Email atau kata sandi salah.' };
  }

  await setSessionCookie(user.id);
  redirect(safeNext(parsed.data.next));
}

export async function registerAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get('fullName'),
    email: formData.get('email'),
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { status: 'error', message: 'Periksa kembali isian Anda.', fieldErrors };
  }

  const created = createMockUser({
    email: parsed.data.email,
    password: parsed.data.password,
    fullName: parsed.data.fullName,
    role: 'client',
  });

  if (!created.ok) {
    return { status: 'error', message: created.message };
  }

  // Pastikan profil ada (produksi: trigger auth.users → profiles; mock: manual).
  await getRepositories()
    .profiles.ensureProfile({
      id: created.user.id,
      fullName: created.user.fullName,
      email: created.user.email,
      role: created.user.role,
      resellerId: created.user.resellerId,
    })
    .catch(() => undefined);

  await setSessionCookie(created.user.id);
  redirect(safeNext(formData.get('next')?.toString()));
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect('/login');
}
