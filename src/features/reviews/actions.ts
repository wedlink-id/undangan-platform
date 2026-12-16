'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth/session';
import { addReview, reviewSchema, setReviewStatus } from '@/lib/reviews/store';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import type { ReviewFormState } from '@/features/reviews/state';

/**
 * Kirim ulasan (docs/14 §4). Selalu masuk sebagai `pending`; tampil di
 * /testimoni & beranda hanya setelah admin menyetujui.
 */
export async function submitReviewAction(
  _prev: ReviewFormState,
  formData: FormData,
): Promise<ReviewFormState> {
  const ip = await getClientIp();
  const maxPerHour = Number(process.env.RATE_LIMIT_REVIEW) || 10;
  const limit = await rateLimit({
    key: `review:ip:${ip}`,
    limit: maxPerHour > 0 ? maxPerHour : 10,
    windowSec: 3600,
  });
  if (!limit.success) {
    return {
      status: 'error',
      message: 'Terlalu banyak ulasan dari perangkat ini. Coba lagi nanti.',
    };
  }

  const parsed = reviewSchema.safeParse({
    name: formData.get('name'),
    stars: formData.get('stars'),
    quote: formData.get('quote'),
    invitationCode: formData.get('invitationCode') ?? undefined,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { status: 'error', message: 'Periksa kembali isian Anda.', fieldErrors };
  }

  addReview(parsed.data);
  return {
    status: 'success',
    message: 'Terima kasih! Ulasan Anda masuk antrean pemeriksaan dan tampil setelah disetujui.',
  };
}

/** Moderasi admin: setujui atau tolak satu ulasan. */
export async function moderateReviewAction(formData: FormData): Promise<void> {
  await requireRole(['super_admin']);
  const id = String(formData.get('id') ?? '');
  const decision = String(formData.get('decision') ?? '');
  if (!id || (decision !== 'approved' && decision !== 'rejected')) return;

  setReviewStatus(id, decision);
  revalidatePath('/admin/ulasan');
  revalidatePath('/testimoni');
  revalidatePath('/');
}
