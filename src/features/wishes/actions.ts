'use server';

import { z } from 'zod';
import { getRepositories } from '@/lib/repositories';
import type { WishDTO } from '@/types/dto';

/**
 * Ucapan & doa publik. Moderasi & pagination lengkap di Fase 3;
 * rate limit (Upstash) juga ditambahkan pada Fase 3.
 */
export interface WishActionState {
  status: 'idle' | 'success' | 'error';
  message?: string;
  wish?: WishDTO;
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

export async function submitWishAction(
  _prevState: WishActionState,
  formData: FormData,
): Promise<WishActionState> {
  const parsed = wishSchema.safeParse({
    invitationId: formData.get('invitationId'),
    name: formData.get('name'),
    message: formData.get('message'),
    guestCode: formData.get('guestCode') || undefined,
  });

  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  }

  try {
    const wish = await getRepositories().wishes.create({
      invitationId: parsed.data.invitationId,
      name: parsed.data.name,
      message: parsed.data.message,
      guestCode: parsed.data.guestCode ?? null,
    });
    return { status: 'success', message: 'Terima kasih atas doa dan ucapannya 🤍', wish };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Ucapan gagal dikirim. Coba lagi.';
    return { status: 'error', message };
  }
}
