import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { SESSION_COOKIE } from '@/lib/auth/constants';
import { createSessionToken, verifySessionToken } from '@/lib/auth/token';
import { findUserById } from '@/lib/auth/mock-store';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isMockAuthAllowed, isSupabaseConfigured } from '@/lib/env';
import type { UserRole } from '@/types/dto';

/**
 * Sesi login.
 *
 * Dua jalur, dipilih otomatis:
 * - **Supabase Auth** (dipakai bila `NEXT_PUBLIC_SUPABASE_URL` + anon key ada):
 *   `supabase.auth.getUser()` memverifikasi token ke server Supabase, lalu peran
 *   dibaca dari tabel `profiles` (RLS: user hanya bisa membaca barisnya sendiri).
 * - **Auth mock** (hanya development, lihat `isMockAuthAllowed`): cookie HMAC
 *   berisi userId yang dicocokkan ke store in-memory. Tidak pernah aktif di
 *   produksi — `assertAuthMode()` akan melempar error bila dipaksa.
 */

export type { SESSION_COOKIE };

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  resellerId: string | null;
  /** Supabase: email_confirmed_at terisi; mock: magic link sudah dibuka. */
  emailVerified: boolean;
}

function safeRole(value: unknown): UserRole {
  return value === 'super_admin' || value === 'reseller' ? value : 'client';
}

/**
 * Baca sesi Supabase dan lengkapi dengan profil.
 * Profil bisa belum ada sesaat setelah pendaftaran (trigger berjalan async di
 * beberapa kasus), jadi kita jatuh ke nilai aman `client` + nama dari metadata.
 */
async function readSupabaseSession(): Promise<SessionUser | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const user = data.user;
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, reseller_id')
    .eq('id', user.id)
    .maybeSingle();

  const metadataName =
    typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '';

  return {
    id: user.id,
    email: user.email ?? '',
    fullName: profile?.full_name ?? metadataName ?? '',
    role: safeRole(profile?.role),
    resellerId: profile?.reseller_id ?? null,
    emailVerified: Boolean(user.email_confirmed_at || user.confirmed_at),
  };
}

/** Baca sesi mock (cookie HMAC + store in-memory). */
async function readMockSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const userId = verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  const user = findUserById(userId);
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    resellerId: user.resellerId,
    emailVerified: user.emailVerified !== false,
  };
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (isSupabaseConfigured) return readSupabaseSession();
  // Tanpa Supabase: hanya boleh mock, dan hanya bila mode itu diizinkan.
  if (!isMockAuthAllowed) return null;
  return readMockSession();
});

export async function requireSession(nextPath?: string): Promise<SessionUser> {
  const session = await getSessionUser();
  if (!session) {
    const target = nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login';
    redirect(target);
  }
  return session;
}

export async function requireRole(roles: readonly UserRole[]): Promise<SessionUser> {
  const session = await requireSession();
  if (!roles.includes(session.role)) redirect('/configuration');
  return session;
}

/**
 * Tulis cookie sesi **mock**. Tidak dipakai jalur Supabase: di sana cookie
 * `sb-<ref>-auth-token` ditulis oleh `@supabase/ssr` saat signIn/signUp.
 * Fungsi ini tetap ada untuk kompatibilitas route `/masuk/[token]` (magic link
 * mock di development).
 */
export async function setSessionCookie(userId: string): Promise<void> {
  if (isSupabaseConfigured) {
    throw new Error('setSessionCookie() hanya untuk auth mock; Supabase mengelola cookie sendiri.');
  }
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  if (isSupabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    return;
  }
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
