/**
 * Slug yang tidak boleh dipakai undangan karena bertabrakan dengan route platform
 * atau subdomain sistem. Lihat docs/04 §5.
 */
export const BLOCKED_SLUGS: ReadonlySet<string> = new Set([
  'design',
  'coba',
  'pricelist',
  'login',
  'register',
  'logout',
  'auth',
  'dashboard',
  'configuration',
  'preview',
  'admin',
  'api',
  '_next',
  'static',
  'public',
  'assets',
  'images',
  'fonts',
  'themes',
  'blog',
  'help',
  'bantuan',
  'support',
  'terms',
  'privacy',
  'syarat',
  'privasi',
  'contact',
  'kontak',
  'about',
  'tentang',
  'sitemap',
  'robots',
  'favicon',
  'manifest',
  'og',
  'invite',
  'undangan',
]);

/** Panjang slug undangan yang diizinkan. */
export const SLUG_MIN_LENGTH = 3;
export const SLUG_MAX_LENGTH = 60;

/** Pola slug valid: huruf kecil, angka, tanda hubung; tidak diawali/diakhiri tanda hubung. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isBlockedSlug(slug: string): boolean {
  return BLOCKED_SLUGS.has(slug);
}

/** Validasi lengkap slug undangan. Mengembalikan pesan error atau null bila valid. */
export function validateSlug(slug: string): string | null {
  if (slug.length < SLUG_MIN_LENGTH) return `Slug minimal ${SLUG_MIN_LENGTH} karakter.`;
  if (slug.length > SLUG_MAX_LENGTH) return `Slug maksimal ${SLUG_MAX_LENGTH} karakter.`;
  if (!SLUG_PATTERN.test(slug)) {
    return 'Slug hanya boleh huruf kecil, angka, dan tanda hubung (tanpa tanda hubung di awal/akhir).';
  }
  if (isBlockedSlug(slug)) return 'Slug ini dipakai sistem, silakan pilih yang lain.';
  // Slug yang diawali kata sistem juga ditolak (mis. "admin-undangan")
  for (const blocked of BLOCKED_SLUGS) {
    if (slug.startsWith(`${blocked}-`)) return 'Slug tidak boleh diawali nama halaman sistem.';
  }
  return null;
}
