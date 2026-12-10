import { NextResponse } from 'next/server';
import { consumeMagicLink } from '@/lib/auth/magic-link';
import { markEmailVerified } from '@/lib/auth/mock-store';
import { SESSION_COOKIE } from '@/lib/auth/constants';
import { createSessionToken } from '@/lib/auth/token';

/**
 * Tautan masuk dari email (Fase 25B, docs/21 §3).
 *
 * Route Handler (bukan page) karena harus menulis cookie sesi. Token sekali
 * pakai dan berumur pendek (`lib/auth/magic-link`); membuka email juga menandai
 * akun sebagai terverifikasi sehingga batasan draf belum-verifikasi dilepas.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = consumeMagicLink(token);

  if (!result.ok) {
    const reason =
      result.reason === 'kedaluwarsa'
        ? 'tautan-kedaluwarsa'
        : result.reason === 'sudah-dipakai'
          ? 'tautan-sudah-dipakai'
          : 'tautan-tidak-ditemukan';
    return NextResponse.redirect(new URL(`/login?error=${reason}`, _request.url));
  }

  markEmailVerified(result.userId);

  const response = NextResponse.redirect(new URL('/configuration', _request.url));
  response.cookies.set(SESSION_COOKIE, createSessionToken(result.userId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
