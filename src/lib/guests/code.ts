import { slugify } from '@/lib/utils';

const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

function randomSuffix(length: number): string {
  let out = '';
  for (let index = 0; index < length; index += 1) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

/** Kode tamu default: potongan nama + 4 karakter acak (total ≤ 12). */
export function randomGuestCode(name: string): string {
  const base = slugify(name).replace(/-/g, '').slice(0, 6) || 'tamu';
  return `${base}-${randomSuffix(4)}`;
}

/**
 * Kode tamu sesuai paket: Luxury memakai slug nama (docs/01: "URL rapi"),
 * paket lain memakai kode acak. `taken` mencegah tabrakan.
 */
export function makeGuestCode(
  name: string,
  opts: { useNameSlug: boolean; taken?: Iterable<string> },
): string {
  const used = new Set(opts.taken ?? []);
  if (opts.useNameSlug) {
    const base = slugify(name).slice(0, 60) || `tamu-${randomSuffix(4)}`;
    if (!used.has(base)) return base;
    let attempt = 2;
    while (used.has(`${base}-${attempt}`)) attempt += 1;
    return `${base}-${attempt}`;
  }
  let code = randomGuestCode(name);
  while (used.has(code)) code = randomGuestCode(name);
  return code;
}
