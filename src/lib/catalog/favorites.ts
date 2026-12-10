/**
 * Favorit tema (Fase 26B, docs/22 §2).
 *
 * Disimpan di `localStorage` (tanpa akun). Semua akses ke storage dibungkus
 * try/catch: mode incognito / storage penuh / SSR tidak boleh membuat halaman
 * error. Serialisasi & parsing murni supaya bisa diuji tanpa DOM.
 */

export const FAVORITES_KEY = 'ud:favorites';
export const FAVORITES_LIMIT = 60;

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** String JSON (atau apa pun) → daftar slug valid, urut, tanpa duplikat. */
export function parseFavorites(raw: string | null | undefined): string[] {
  if (!raw) return [];
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const slug = item.trim().toLowerCase();
    if (!SLUG_RE.test(slug) || seen.has(slug)) continue;
    seen.add(slug);
    if (seen.size >= FAVORITES_LIMIT) break;
  }
  return [...seen];
}

/** Daftar slug → string JSON untuk localStorage. */
export function serializeFavorites(slugs: string[]): string {
  return JSON.stringify(
    [...new Set(slugs.filter((slug) => SLUG_RE.test(slug)))].slice(0, FAVORITES_LIMIT),
  );
}

/** Tambah bila belum ada, hapus bila sudah ada. Tidak pernah melebihi batas. */
export function toggleFavorite(list: string[], slug: string): string[] {
  if (!SLUG_RE.test(slug)) return list;
  if (list.includes(slug)) return list.filter((item) => item !== slug);
  return [...list, slug].slice(0, FAVORITES_LIMIT);
}

/** Baca favorit dari storage yang diberikan (mis. `window.localStorage`). Aman SSR. */
export function readFavorites(storage: Pick<Storage, 'getItem'> | null | undefined): string[] {
  if (!storage) return [];
  try {
    return parseFavorites(storage.getItem(FAVORITES_KEY));
  } catch {
    return [];
  }
}

/** Tulis favorit; diamkan kegagalan (storage diblokir/penuh). */
export function writeFavorites(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  slugs: string[],
): void {
  if (!storage) return;
  try {
    storage.setItem(FAVORITES_KEY, serializeFavorites(slugs));
  } catch {
    // Mode privat / kuota penuh: favorit tidak tersimpan, tapi UI tetap jalan.
  }
}
