/**
 * Identitas brand website marketing (docs/14 §1).
 * Nama brand diambil dari env agar white-label tidak perlu ubah kode; tanpa env
 * dipakai nama netral proyek ini. Logo berupa teks (SVG-free) supaya ringan.
 */
export const BRAND_NAME =
  (process.env.NEXT_PUBLIC_BRAND_NAME ?? 'Undangan Digital').trim() || 'Undangan Digital';

/** Potongan nama untuk logo dua warna: kata pertama biasa, sisanya aksen script. */
export const BRAND_WORDS = BRAND_NAME.split(/\s+/);

export const BRAND_TAGLINE =
  'Undangan pernikahan digital dengan tema beranimasi, link personal per tamu, dan buku tamu hari H.';

/** Domain tampilan untuk contoh link di halaman marketing. */
export const BRAND_DOMAIN = (process.env.NEXT_PUBLIC_BRAND_DOMAIN ?? 'undangandigital.id').trim();

/** Nomor kontak & tautan sosial; kosong berarti tidak ditampilkan. */
export const SOCIAL_LINKS = [
  { id: 'instagram', label: 'Instagram', href: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM ?? '' },
  { id: 'tiktok', label: 'TikTok', href: process.env.NEXT_PUBLIC_SOCIAL_TIKTOK ?? '' },
  { id: 'youtube', label: 'YouTube', href: process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE ?? '' },
].filter((item) => item.href.length > 0);
