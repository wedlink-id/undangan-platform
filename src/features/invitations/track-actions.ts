'use server';

import { z } from 'zod';
import { getRepositories } from '@/lib/repositories';
import { getClientIp, rateLimit } from '@/lib/rate-limit';

/**
 * Catat kunjungan undangan (opened_at/open_count) tanpa memblokir render.
 * Dipanggil dari komponen klien setelah halaman tampil; pemanggil sudah
 * memastikan bukan mode pratinjau dan bukan pemilik undangan.
 */
const trackSchema = z.object({
  slug: z.string().trim().min(1).max(80),
  code: z.string().trim().max(64).optional(),
});

export async function trackOpenAction(input: { slug: string; code?: string }): Promise<void> {
  const parsed = trackSchema.safeParse(input);
  if (!parsed.success) return;

  try {
    const ip = await getClientIp();
    const limit = await rateLimit({ key: `track:ip:${ip}`, limit: 120, windowSec: 600 });
    if (!limit.success) return;
    await getRepositories().guests.trackOpen(parsed.data.slug, parsed.data.code);
  } catch {
    // Tracking tidak boleh mengganggu pengalaman tamu.
  }
}
