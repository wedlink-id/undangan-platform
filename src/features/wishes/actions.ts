'use server';

import { z } from 'zod';
import { getRepositories } from '@/lib/repositories';
import type { ActionErrorCode } from '@/features/actions/types';
import { getClientIp, isHoneypotFilled, rateLimitPair } from '@/lib/rate-limit';
import type { WishDTO } from '@/types/dto';

/**
 * Ucapan & doa publik: honeypot → rate limit → filter kata terlarang
 * (di repository) → simpan. Pagination dibaca lewat `loadWishesAction`.
 */
export interface WishActionState {
  status: 'idle' | 'success' | 'error';
  code?: ActionErrorCode | 'success';
  message?: string;
  wish?: WishDTO;
}

export interface WishPageState {
  items: WishDTO[];
  nextCursor: string | null;
  code?: ActionErrorCode;
}

const wishSchema = z.object({
  invitationId: z.string().uuid('Undangan tidak valid.'),
  name: z.string().trim().min(1, 'Nama wajib diisi.').max(100, 'Nama maksimal 100 karakter.'),
  message: z
    .string()
    .trim()
    .min(1, 'Ucapan wajib diisi.')
    .max(500, 'Ucapan maksimal 500 karakter.'),
  guestCode: z.string().trim().max(64).optional(),
});

const pageSchema = z.object({
  invitationId: z.string().uuid(),
  cursor: z.string().max(40).nullable().optional(),
  limit: z.coerce.number().int().min(1).max(30).optional(),
});

export async function submitWishAction(
  _prevState: WishActionState,
  formData: FormData,
): Promise<WishActionState> {
  if (isHoneypotFilled(formData)) {
    return { status: 'success', code: 'success' };
  }

  const parsed = wishSchema.safeParse({
    invitationId: formData.get('invitationId'),
    name: formData.get('name'),
    message: formData.get('message'),
    guestCode: formData.get('guestCode') || undefined,
  });

  if (!parsed.success) {
    return {
      status: 'error',
      code: 'invalid',
      message: parsed.error.issues[0]?.message ?? 'Data tidak valid.',
    };
  }

  const ip = await getClientIp();
  const limit = await rateLimitPair({ scope: 'wish', ip, code: parsed.data.guestCode });
  if (!limit.success) {
    return {
      status: 'error',
      code: 'rate_limited',
      message: 'Terlalu banyak ucapan terkirim. Coba lagi nanti.',
    };
  }

  try {
    const wish = await getRepositories().wishes.create({
      invitationId: parsed.data.invitationId,
      name: parsed.data.name,
      message: parsed.data.message,
      guestCode: parsed.data.guestCode ?? null,
    });
    return { status: 'success', code: 'success', wish };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Ucapan gagal dikirim.';
    const code: ActionErrorCode = /tidak diperbolehkan|kata_terlarang/i.test(message)
      ? 'blocked_word'
      : 'invalid';
    return { status: 'error', code, message };
  }
}

/** Ambil satu halaman ucapan yang sudah disetujui (terbaru dulu). */
export async function loadWishesAction(input: {
  invitationId: string;
  cursor?: string | null;
  limit?: number;
}): Promise<WishPageState> {
  const parsed = pageSchema.safeParse(input);
  if (!parsed.success) {
    return { items: [], nextCursor: null, code: 'invalid' };
  }

  const page = await getRepositories().wishes.listApprovedPage(parsed.data.invitationId, {
    cursor: parsed.data.cursor ?? null,
    limit: parsed.data.limit ?? 8,
  });

  return { items: page.items, nextCursor: page.nextCursor };
}
