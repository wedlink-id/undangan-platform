'use server';

import { z } from 'zod';
import { getRepositories } from '@/lib/repositories';

/**
 * RSVP publik (tamu tanpa akun). Validasi Zod + aturan pax di repository.
 * Rate limit (Upstash) ditambahkan pada Fase 3.
 */
export interface RsvpActionState {
  status: 'idle' | 'success' | 'error';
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
  const parsed = rsvpSchema.safeParse({
    invitationId: formData.get('invitationId'),
    code: formData.get('code'),
    status: formData.get('status'),
    pax: formData.get('pax') ?? 0,
    note: formData.get('note') ?? undefined,
  });

  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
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
      return { status: 'error', message: 'Kode tamu tidak dikenali pada undangan ini.' };
    }

    return { status: 'success', message: 'Terima kasih, konfirmasi Anda sudah kami terima 🤍' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Konfirmasi gagal dikirim. Coba lagi.';
    return { status: 'error', message };
  }
}
