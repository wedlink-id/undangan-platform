import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth/constants';

/**
 * Proteksi route berdasarkan keberadaan cookie sesi (edge-safe: tanpa crypto).
 * Pemeriksaan peran (super_admin vs reseller vs client) dilakukan di layout
 * server memakai sesi terverifikasi, karena middleware tidak boleh memanggil DB.
 *
 * Catatan: middleware TIDAK mengalihkan /login → /configuration. Cookie bisa
 * kedaluwarsa/tidak valid; pengalihan seperti itu menyebabkan loop
 * (/configuration → /login → /configuration). Halaman login sendiri yang
 * mengalihkan bila sesinya benar-benar valid.
 */
const PROTECTED = ['/configuration', '/preview', '/admin', '/mitra'];

export function middleware(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  const isProtected = PROTECTED.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isProtected && !hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    // Query ikut dibawa supaya pilihan tema (?theme=) tidak hilang saat login.
    url.search = `?next=${encodeURIComponent(`${pathname}${request.nextUrl.search}`)}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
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
