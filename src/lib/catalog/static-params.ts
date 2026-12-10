import { getRepositories } from '@/lib/repositories';

/**
 * Slug tema untuk `generateStaticParams` halaman katalog.
 *
 * Kenapa perlu pembungkus: `generateStaticParams` berjalan SAAT BUILD. Bila
 * database Supabase sedang tidak bisa dihubungi (gangguan jaringan, project
 * di-pause, atau build dengan env tidak lengkap), `next build` gagal total —
 * artinya deploy ikut gagal padahal kode tidak berubah. Fungsi ini menelan
 * kegagalan itu dan mengembalikan daftar kosong: halaman detail tema tetap
 * tersedia lewat render dinamis saat ada permintaan (`dynamicParams` default),
 * jadi pengunjung tidak melihat 404.
 *
 * Kegagalan TIDAK disembunyikan diam-diam: dicatat ke log server sebagai
 * peringatan satu baris agar terlihat di log build Vercel.
 */
export async function publishedThemeSlugs(): Promise<string[]> {
  try {
    const records = await getRepositories().themes.listPublished();
    return records.map((record) => record.slug);
  } catch (error) {
    console.warn(
      '[build] daftar tema tidak bisa dibaca saat build; halaman detail tema dirender dinamis:',
      error instanceof Error ? error.message : String(error),
    );
    return [];
  }
}
