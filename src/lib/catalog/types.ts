import type { PlanTier } from '@/types/dto';
import type { SectionKey } from '@/types/section-data';

/** Varian warna satu tema beserta mockup-nya (docs/12 §2.7). */
export interface CatalogVariant {
  id: string;
  name: string;
  swatches: string[];
  /** Kartu 3 HP untuk katalog. */
  image: string;
  /** Satu layar penuh untuk hero beranda (dihasilkan pipa mockup, 2x). */
  heroImage: string;
}

/**
 * Tema siap tampil di katalog publik: manifest (desain) + data pemakaian
 * (usage_count_30d, released_at, urutan) — semuanya data nyata dari repositori.
 */
export interface CatalogTheme {
  slug: string;
  name: string;
  description: string;
  category: string[];
  tier: PlanTier;
  badges: string[];
  palette: string[];
  tags: string[];
  flexible: boolean;
  releasedAt: string | null;
  usageCount30d: number;
  sortOrder: number;
  previewImage: string;
  variants: CatalogVariant[];
  opening: string;
  supports: SectionKey[];
}

/** Satu baris katalog (Top 10, Baru rilis, per kategori, Luxury). */
export interface CatalogRowConfig {
  id: string;
  title: string;
  /** Baris dengan kartu besar & judul script (Desain Luxury). */
  variant?: 'default' | 'luxury';
  /** Filter kategori yang diterapkan "Lihat semua" di halaman utama. */
  filter: { gaya?: string[]; paket?: string[] };
  themes: CatalogTheme[];
}
