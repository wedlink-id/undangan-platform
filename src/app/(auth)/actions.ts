'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createMockUser, verifyCredentials } from '@/lib/auth/mock-store';
import { getRepositories } from '@/lib/repositories';
import { clearSessionCookie, setSessionCookie } from '@/lib/auth/session';
import { getClientIp, rateLimit, rateLimitConfig } from '@/lib/rate-limit';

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
    asVendor: z.boolean().optional(),
    businessName: z.string().trim().max(80).optional(),
    vendorSlug: z.string().trim().max(60).optional(),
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

  // Rate limit per IP sebelum verifikasi kredensial (docs/10 §D).
  const { limit, windowSec } = rateLimitConfig('login');
  const ip = await getClientIp();
  const limited = await rateLimit({ key: `login:ip:${ip}`, limit, windowSec });
  if (!limited.success) {
    return {
      status: 'error',
      message: 'Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi.',
    };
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
  const wantsVendor = formData.get('as') === 'vendor';
  const parsed = registerSchema.safeParse({
    fullName: formData.get('fullName'),
    email: formData.get('email'),
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
    asVendor: wantsVendor,
    businessName: formData.get('businessName') ?? undefined,
    vendorSlug: formData.get('vendorSlug') ?? undefined,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { status: 'error', message: 'Periksa kembali isian Anda.', fieldErrors };
  }

  // Pendaftaran vendor: nama usaha + slug portofolio permanen (docs/17 §2).
  const businessName = parsed.data.businessName?.trim() ?? '';
  const vendorSlug = parsed.data.vendorSlug?.trim().toLowerCase() ?? '';
  if (wantsVendor) {
    if (businessName.length < 3) {
      return {
        status: 'error',
        message: 'Nama usaha minimal 3 karakter.',
        fieldErrors: { businessName: 'Nama usaha minimal 3 karakter.' },
      };
    }
    if (!/^[a-z0-9][a-z0-9-]{2,59}$/.test(vendorSlug)) {
      return {
        status: 'error',
        message: 'Slug usaha: huruf kecil, angka, tanda hubung (3–60 karakter).',
        fieldErrors: { vendorSlug: 'Gunakan huruf kecil, angka, dan tanda hubung.' },
      };
    }
    if (!(await getRepositories().vendors.isSlugAvailable(vendorSlug))) {
      return {
        status: 'error',
        message: 'Slug usaha sudah dipakai vendor lain.',
        fieldErrors: { vendorSlug: 'Slug sudah dipakai.' },
      };
    }
  }

  const created = createMockUser({
    email: parsed.data.email,
    password: parsed.data.password,
    fullName: parsed.data.fullName,
    role: wantsVendor ? 'reseller' : 'client',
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

  if (wantsVendor) {
    try {
      await getRepositories().vendors.create(
        { id: created.user.id, role: 'reseller' },
        { businessName, slug: vendorSlug },
      );
    } catch {
      return {
        status: 'error',
        message: 'Profil usaha gagal dibuat. Coba slug lain atau hubungi kami.',
      };
    }
  }

  await setSessionCookie(created.user.id);
  const nextTarget = formData.get('next')?.toString() || (wantsVendor ? '/mitra' : undefined);
  redirect(safeNext(nextTarget));
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect('/login');
}
