import { getStorage, SIGNED_URL_TTL_SECONDS } from '@/lib/storage';
import type { OrderDTO } from '@/types/dto';

/**
 * Ubah URL bukti transfer menjadi URL yang benar-benar bisa dibuka.
 *
 * Bukti transfer adalah dokumen privat: di Supabase disimpan di bucket
 * `private-media` dan URL-nya `supabase://private-media/...`. Fungsi ini membuat
 * signed URL berumur pendek supaya tautan di UI tetap bekerja tanpa pernah
 * menerbitkan URL publik permanen.
 *
 * Dipanggil di server (page/layout), bukan komponen klien.
 */
export async function withSignedProofs(orders: OrderDTO[]): Promise<OrderDTO[]> {
  const storage = getStorage();

  return Promise.all(
    orders.map(async (order) => {
      if (order.proofs.length === 0) return order;
      const proofs = await Promise.all(
        order.proofs.map(async (proof) => {
          if (!proof.fileUrl.startsWith('supabase://')) return proof;
          const signed = await storage
            .signedUrl(proof.fileUrl, SIGNED_URL_TTL_SECONDS)
            .catch(() => null);
          return signed ? { ...proof, fileUrl: signed } : proof;
        }),
      );
      return { ...order, proofs };
    }),
  );
}
