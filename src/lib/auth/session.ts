import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { findUserById } from '@/lib/auth/mock-store';
import { SESSION_COOKIE } from '@/lib/auth/constants';
import { createSessionToken, verifySessionToken } from '@/lib/auth/token';
import type { UserRole } from '@/types/dto';

/**
 * Sesi login.
 * - Sekarang: mock (cookie berisi userId + tanda tangan HMAC).
 * - Setelah Supabase Auth aktif: ganti isi fungsi ini dengan
 *   `supabase.auth.getUser()` tanpa mengubah pemanggil.
 */

export type { SESSION_COOKIE };

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  resellerId: string | null;
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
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
  };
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

export async function setSessionCookie(userId: string): Promise<void> {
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
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
