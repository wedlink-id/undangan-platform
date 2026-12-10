'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getAdminRepositories } from '@/lib/repositories/server';
import { assertAuthMode, isSupabaseConfigured } from '@/lib/env';
import { clearSessionCookie, setSessionCookie } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getClientIp, rateLimit, rateLimitConfig } from '@/lib/rate-limit';

/**
 * Server action autentikasi.
 *
 * Dua jalur:
 * - **Supabase Auth** (produksi): `signInWithPassword` / `signUp` / `signOut`.
 *   Sesi disimpan di cookie `sb-<ref>-auth-token` oleh `@supabase/ssr`, sehingga
 *   RLS di database mengenali pengguna dan `auth.users` menjadi sumber kebenaran.
 * - **Mock** (development): hanya aktif bila `isSupabaseConfigured` false dan
 *   mode mock diizinkan (`ALLOW_MOCK`). Produksi tanpa Supabase akan gagal
 *   lewat `assertAuthMode()`, bukan diam-diam membuat sesi palsu.
 */

export interface AuthFormState {
  status: 'idle' | 'error' | 'success';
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

const resetSchema = z.object({ email: emailSchema });

const updatePasswordSchema = z
  .object({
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
  // Hanya izinkan path internal.
  if (!next.startsWith('/') || next.startsWith('//')) return '/configuration';
  return next;
}

function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

/** Pesan login yang tidak membocorkan apakah email terdaftar. */
const INVALID_LOGIN = 'Email atau kata sandi salah.';

export async function loginAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  assertAuthMode();

  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    next: formData.get('next') ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Periksa kembali isian Anda.',
      fieldErrors: fieldErrorsOf(parsed.error),
    };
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

  if (isSupabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    if (error) {
      // Supabase mengembalikan 'Invalid login credentials' untuk kredensial salah.
      return { status: 'error', message: INVALID_LOGIN };
    }
    redirect(safeNext(parsed.data.next));
  }

  // Mock (development saja).
  const { verifyCredentials } = await import('@/lib/auth/mock-store');
  const user = verifyCredentials(parsed.data.email, parsed.data.password);
  if (!user) return { status: 'error', message: INVALID_LOGIN };

  await setSessionCookie(user.id);
  redirect(safeNext(parsed.data.next));
}

export async function registerAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  assertAuthMode();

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
    return {
      status: 'error',
      message: 'Periksa kembali isian Anda.',
      fieldErrors: fieldErrorsOf(parsed.error),
    };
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
    if (!(await (await getAdminRepositories()).vendors.isSlugAvailable(vendorSlug))) {
      return {
        status: 'error',
        message: 'Slug usaha sudah dipakai vendor lain.',
        fieldErrors: { vendorSlug: 'Slug sudah dipakai.' },
      };
    }
  }

  if (isSupabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.fullName },
        emailRedirectTo: `${appOrigin()}/auth/callback?next=${encodeURIComponent(
          wantsVendor ? '/mitra' : '/configuration',
        )}`,
      },
    });

    if (error) {
      return { status: 'error', message: signUpMessage(error.message) };
    }

    const user = data.user;
    if (!user) {
      return {
        status: 'error',
        message: 'Pendaftaran gagal. Coba lagi sebentar lagi.',
      };
    }

    // Trigger auth.users → profiles mengisi 'client'; untuk vendor kita perlu
    // memperbarui peran menjadi reseller sebelum membuat profil usaha.
    if (wantsVendor) {
      await (
        await getAdminRepositories()
      ).profiles
        .ensureProfile({
          id: user.id,
          fullName: parsed.data.fullName,
          email: parsed.data.email,
          role: 'reseller',
        })
        .catch(() => undefined);
      await (
        await getAdminRepositories()
      ).vendors
        .create({ id: user.id, role: 'reseller' }, { businessName, slug: vendorSlug })
        .catch(() => undefined);
    }

    // Bila konfirmasi email diaktifkan di Supabase, sesi belum ada.
    if (!data.session) {
      return {
        status: 'success',
        message: 'Pendaftaran berhasil. Cek email Anda untuk mengonfirmasi, lalu masuk kembali.',
      };
    }

    redirect(safeNext(formData.get('next')?.toString() || (wantsVendor ? '/mitra' : undefined)));
  }

  // Mock (development saja).
  const { createMockUser } = await import('@/lib/auth/mock-store');
  const created = createMockUser({
    email: parsed.data.email,
    password: parsed.data.password,
    fullName: parsed.data.fullName,
    role: wantsVendor ? 'reseller' : 'client',
  });

  if (!created.ok) {
    return { status: 'error', message: created.message };
  }

  await (
    await getAdminRepositories()
  ).profiles
    .ensureProfile({
      id: created.user.id,
      fullName: created.user.fullName,
      email: created.user.email,
      role: created.user.role,
      resellerId: created.user.resellerId,
    })
    .catch(() => undefined);

  if (wantsVendor) {
    try {
      await (
        await getAdminRepositories()
      ).vendors.create(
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

/** Kirim email reset kata sandi (Supabase) atau info di mode mock. */
export async function requestPasswordResetAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  assertAuthMode();

  const parsed = resetSchema.safeParse({ email: formData.get('email') });
  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Periksa kembali isian Anda.',
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  if (isSupabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${appOrigin()}/auth/callback?next=${encodeURIComponent('/reset-password')}`,
    });
  }

  // Selalu pesan yang sama supaya tidak membocorkan apakah email terdaftar.
  return {
    status: 'success',
    message: 'Bila email itu terdaftar, tautan atur ulang kata sandi sudah dikirim.',
  };
}

/**
 * Atur kata sandi baru setelah mengeklik tautan reset di email.
 * Supabase: sesi pemulihan sudah dibuat oleh `/auth/callback` → `updateUser`.
 * Mock (development): ganti hash kata sandi user yang sedang login.
 */
export async function updatePasswordAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  assertAuthMode();

  const parsed = updatePasswordSchema.safeParse({
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Periksa kembali isian Anda.',
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  if (isSupabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) {
      return {
        status: 'error',
        message:
          'Kata sandi gagal disimpan. Tautan reset mungkin sudah kedaluwarsa — minta tautan baru.',
      };
    }
    return { status: 'success', message: 'Kata sandi berhasil diperbarui.' };
  }

  // Mock (development saja).
  const { getSessionUser } = await import('@/lib/auth/session');
  const { updateMockPassword } = await import('@/lib/auth/mock-store');
  const session = await getSessionUser();
  if (!session || !updateMockPassword(session.id, parsed.data.password)) {
    return { status: 'error', message: 'Sesi tidak ditemukan. Masuk kembali lalu coba lagi.' };
  }

  return { status: 'success', message: 'Kata sandi berhasil diperbarui.' };
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect('/login');
}

function appOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

/** Terjemahkan pesan error Supabase yang umum ke bahasa Indonesia. */
function signUpMessage(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('already registered') || lower.includes('already been registered')) {
    return 'Email sudah terdaftar. Silakan masuk atau atur ulang kata sandi.';
  }
  if (lower.includes('password') && lower.includes('least')) {
    return 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter.';
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.';
  }
  return 'Pendaftaran gagal. Periksa kembali data Anda.';
}
