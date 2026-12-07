'use server';

import { z } from 'zod';
import { getRepositories } from '@/lib/repositories';
import type { ActionErrorCode } from '@/features/actions/types';
import { getClientIp, isHoneypotFilled, rateLimitPair } from '@/lib/rate-limit';

/**
 * RSVP publik (tamu tanpa akun): Zod → honeypot → rate limit (IP + kode tamu)
 * → aturan pax di repository. Pesan dikembalikan sebagai `code` agar UI bisa
 * menerjemahkan (ID/EN) dan `message` sebagai cadangan.
 */
export interface RsvpActionState {
  status: 'idle' | 'success' | 'error';
  code?: ActionErrorCode | 'success';
  message?: string;
}

const rsvpSchema = z.object({
  invitationId: z.string().uuid('Undangan tidak valid.'),
  code: z.string().trim().min(4, 'Kode tamu tidak valid.').max(64),
  status: z.enum(['hadir', 'tidak', 'ragu']),
  pax: z.coerce.number().int().min(0).max(20),
  note: z.string().trim().max(500, 'Catatan maksimal 500 karakter.').optional(),
});

export async function submitRsvpAction(
  _prevState: RsvpActionState,
  formData: FormData,
): Promise<RsvpActionState> {
  // Honeypot: bot mengisi field tersembunyi → jawab sukses tanpa menyimpan.
  if (isHoneypotFilled(formData)) {
    return { status: 'success', code: 'success' };
  }

  const parsed = rsvpSchema.safeParse({
    invitationId: formData.get('invitationId'),
    code: formData.get('code'),
    status: formData.get('status'),
    pax: formData.get('pax') ?? 0,
    note: formData.get('note') ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: 'error',
      code: 'invalid',
      message: parsed.error.issues[0]?.message ?? 'Data tidak valid.',
    };
  }

  const ip = await getClientIp();
  const limit = await rateLimitPair({ scope: 'rsvp', ip, code: parsed.data.code });
  if (!limit.success) {
    return {
      status: 'error',
      code: 'rate_limited',
      message: 'Terlalu banyak percobaan. Silakan coba lagi beberapa menit kemudian.',
    };
  }

  try {
    const guest = await getRepositories().guests.submitRsvp({
      invitationId: parsed.data.invitationId,
      code: parsed.data.code,
      status: parsed.data.status,
      pax: parsed.data.pax,
      note: parsed.data.note ?? null,
    });

    if (!guest) {
      return {
        status: 'error',
        code: 'guest_not_found',
        message: 'Kode tamu tidak dikenali pada undangan ini.',
      };
    }

    return { status: 'success', code: 'success' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'RSVP gagal dikirim.';
    const code: ActionErrorCode = /melebihi batas/i.test(message)
      ? 'pax_exceeded'
      : /tidak ditemukan/i.test(message)
        ? 'guest_not_found'
        : 'invalid';
    return { status: 'error', code, message };
  }
}
