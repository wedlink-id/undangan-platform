import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { env, isSupabaseConfigured } from '@/lib/env';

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
  const nextParam = request.nextUrl.searchParams.get('next') ?? '/configuration';
  const next =
    nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/configuration';

  if (!isSupabaseConfigured) {
    return NextResponse.redirect(new URL('/login?error=auth-tidak-tersedia', request.url));
  }

  if (!code) {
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

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL('/login?error=tautan-kedaluwarsa', request.url));
  }

  return response;
}
