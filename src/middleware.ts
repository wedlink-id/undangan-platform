import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { SESSION_COOKIE } from '@/lib/auth/constants';

/**
 * Middleware dua lapis:
 *
 * 1. **Refresh sesi Supabase** (bila dikonfigurasi) pada setiap request, supaya
 *    cookie `sb-<ref>-auth-token` yang hampir kedaluwarsa diperbarui sebelum
 *    Server Component membacanya. Ini pola resmi `@supabase/ssr`.
 * 2. **Proteksi route** berdasarkan adanya cookie sesi (edge-safe, tanpa DB).
 *    Pemeriksaan peran tetap di layout server (`requireRole`), karena middleware
 *    tidak boleh memanggil database.
 *
 * Middleware TIDAK mengalihkan /login → /configuration: cookie bisa kedaluwarsa,
 * dan pengalihan seperti itu pernah menyebabkan loop. Halaman login sendiri yang
 * mengalihkan bila sesinya benar-benar valid.
 */
const PROTECTED = ['/configuration', '/preview', '/admin', '/mitra'];

function hasSessionCookie(request: NextRequest): boolean {
  if (request.cookies.get(SESSION_COOKIE)?.value) return true;
  // Supabase menyimpan sesi di cookie bernama sb-<project-ref>-auth-token,
  // kadang dipecah menjadi .0, .1, ... untuk token besar.
  for (const cookie of request.cookies.getAll()) {
    if (cookie.name.startsWith('sb-') && cookie.name.includes('-auth-token')) return true;
  }
  return false;
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  // Redirect dini bila jelas belum ada sesi sama sekali (ceil cepat).
  if (isProtected && !hasSessionCookie(request)) {
    return redirectToLogin(request, pathname);
  }

  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (url && anonKey) {
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (isProtected && !user) {
      return redirectToLogin(request, pathname);
    }
  }

  return response;
}

function redirectToLogin(request: NextRequest, pathname: string): NextResponse {
  const target = request.nextUrl.clone();
  target.pathname = '/login';
  target.search = `?next=${encodeURIComponent(`${pathname}${request.nextUrl.search}`)}`;
  return NextResponse.redirect(target);
}

export const config = {
  matcher: [
    '/configuration',
    '/configuration/:path*',
    '/preview',
    '/preview/:path*',
    '/admin',
    '/admin/:path*',
    '/mitra',
    '/mitra/:path*',
  ],
};
