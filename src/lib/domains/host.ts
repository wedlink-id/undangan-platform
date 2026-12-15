/**
 * Pemetaan host → rute undangan (Fase 18, docs/17 §7).
 *
 * Fungsi murni supaya bisa diuji unit tanpa Next/middleware. Middleware hanya
 * memakai hasilnya untuk rewrite, dan server route `/domain/[host]` yang
 * memetakan host ke undangan lewat repository (tidak ada DB di edge).
 */

/** Buang port/titik akhir dan huruf besar dari header Host. */
export function normalizeHost(header: string | null | undefined): string {
  const value = (header ?? '').trim().toLowerCase();
  if (!value) return '';
  return value.replace(/:\d+$/, '').replace(/\.$/, '');
}

export interface HostContext {
  /** Host platform sendiri (mis. undangan.test) + localhost. */
  platformHosts: readonly string[];
}

/** Host dianggap milik platform bila sama atau subdomainnya. */
export function isPlatformHost(host: string, context: HostContext): boolean {
  const normalized = normalizeHost(host);
  if (!normalized) return true;
  return context.platformHosts.some((item) => {
    const platform = normalizeHost(item);
    return normalized === platform || normalized.endsWith(`.${platform}`);
  });
}

/**
 * URL internal tempat undangan domain kustom dirender.
 * `/` → `/domain/{host}`, `/kode-tamu` → `/domain/{host}/kode-tamu`.
 */
export function domainRewritePath(host: string, pathname: string): string {
  const normalized = normalizeHost(host);
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  if (clean === '/') return `/domain/${normalized}`;
  return `/domain/${normalized}${clean}`;
}

/** Rute yang tidak boleh di-rewrite (aset, API, dan rute internal). */
export function isRewriteExempt(pathname: string): boolean {
  return (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/domain/') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    /\.(?:png|jpg|jpeg|svg|webp|avif|ico|txt|xml|css|js|woff2?)$/i.test(pathname)
  );
}

/**
 * Host yang harus dipakai untuk URL publik sebuah undangan: domain kustom bila
 * aktif, selain itu domain platform dari env.
 */
export function publicHostFor(
  customDomain: string | null | undefined,
  domainStatus: string | null | undefined,
  appUrl: string,
): string {
  if (customDomain && (domainStatus === 'active' || domainStatus === 'verified')) {
    return customDomain;
  }
  try {
    return new URL(appUrl).host;
  } catch {
    return appUrl;
  }
}
