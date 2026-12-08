/**
 * Sumber ulasan untuk section testimoni (docs/14 §2.11 & §4).
 * Selama belum ada ulasan yang dikirim pelanggan dan lolos moderasi, daftar ini
 * KOSONG dengan sengaja: komponen testimoni tidak dirender dan tidak ada
 * ulasan/nama/bulan yang dikarang. Pengisian data menyusul di Fase 12B.
 */
export interface Review {
  id: string;
  name: string;
  stars: number;
  month: string;
  quote: string;
  previewHref?: string;
}

export const REVIEWS: Review[] = [];

export const REVIEW_LABEL = {
  title: 'Kata mereka',
  lead: 'Ulasan dikirim sendiri oleh pemakai setelah undangan aktif, lalu diperiksa manual sebelum tayang.',
} as const;
