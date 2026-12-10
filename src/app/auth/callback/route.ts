import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import type { EmailOtpType } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from '@/lib/env';

const OTP_TYPES: readonly EmailOtpType[] = [
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
];

function isOtpType(value: string | null): value is EmailOtpType {
  return value !== null && (OTP_TYPES as readonly string[]).includes(value);
}

export const dynamic = 'force-dynamic';

/**
 * Callback Supabase Auth (Fase auth-nyata).
 *
 * Dipakai oleh:
 * - konfirmasi email pendaftaran (`signUp` + `emailRedirectTo`),
 * - tautan atur ulang kata sandi (`resetPasswordForEmail`),
 * - magic link / OTP bila diaktifkan.
 *
 * Supabase mengirim `?code=...`; `exchangeCodeForSession` menukarnya menjadi
 * sesi, lalu cookie `sb-<ref>-auth-token` ditulis lewat adapter respons di sini.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const tokenHash = request.nextUrl.searchParams.get('token_hash');
  const type = request.nextUrl.searchParams.get('type');
  const nextParam = request.nextUrl.searchParams.get('next') ?? '/configuration';
  const next =
    nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/configuration';

  if (!isSupabaseConfigured) {
    return NextResponse.redirect(new URL('/login?error=auth-tidak-tersedia', request.url));
  }

  if (!code && !tokenHash) {
    return NextResponse.redirect(new URL('/login?error=tautan-tidak-valid', request.url));
  }

  const response = NextResponse.redirect(new URL(next, request.url));

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL as string,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // Dua bentuk tautan didukung:
  // - `?code=` dari alur PKCE (email bawaan Supabase untuk aplikasi ini),
  // - `?token_hash=&type=` dari tautan yang dibuat Admin API / template email
  //   kustom. Fragmen implicit (`#access_token`) tidak bisa dibaca server.
  const result = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : await supabase.auth.verifyOtp({
        token_hash: tokenHash as string,
        type: isOtpType(type) ? type : 'recovery',
      });

  if (result.error) {
    return NextResponse.redirect(new URL('/login?error=tautan-kedaluwarsa', request.url));
  }

  return response;
}
