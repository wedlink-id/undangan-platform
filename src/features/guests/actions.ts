'use server';

import { revalidatePath } from 'next/cache';
import { rateLimit } from '@/lib/rate-limit';
import { z } from 'zod';
import { getUserRepositories } from '@/lib/repositories/server';
import { requireSession } from '@/lib/auth/session';
import { checkAddGuest } from '@/features/guests/limit-rules';

/**
 * Server action tamu — validasi Zod + batas paket dijalankan di server (Q9),
 * bukan hanya di UI. RLS/repository tetap menjadi penjaga terakhir.
 */

const addGuestSchema = z.object({
  invitationId: z.string().uuid(),
  name: z.string().trim().min(1, 'Nama tamu wajib diisi.').max(120),
  salutation: z.string().trim().max(40).optional(),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[+0-9 -]*$/, 'Nomor telepon hanya angka, spasi, + atau -.')
    .optional(),
  groupId: z.string().uuid().nullable().optional(),
  paxLimit: z.coerce.number().int().min(1).max(20).optional(),
});

export interface AddGuestActionState {
  status: 'idle' | 'success' | 'error';
  message?: string;
  errors?: string[];
}

export async function addGuestAction(
  _prevState: AddGuestActionState,
  formData: FormData,
): Promise<AddGuestActionState> {
  const session = await requireSession();
  if (!(await rateLimit({ key: `guest-add:${session.id}`, limit: 120, windowSec: 600 })).success) {
    return { status: 'error', message: 'Terlalu banyak penambahan tamu. Coba lagi nanti.' };
  }
  const actor = { id: session.id, role: session.role };

  const parsed = addGuestSchema.safeParse({
    invitationId: formData.get('invitationId'),
    name: formData.get('name'),
    salutation: formData.get('salutation') ?? undefined,
    phone: formData.get('phone') ?? undefined,
    groupId: formData.get('groupId') || null,
    paxLimit: formData.get('paxLimit') ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Periksa kembali data tamu.',
      errors: parsed.error.issues.map((issue) => issue.message),
    };
  }

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) {
    return { status: 'error', message: 'Undangan tidak ditemukan atau bukan milik Anda.' };
  }

  const plan = await repositories.plans.get(invitation.plan);
  if (!plan) {
    return { status: 'error', message: 'Paket undangan tidak dikenali.' };
  }

  const existing = await repositories.guests.list(actor, invitation.id);
  const check = checkAddGuest({ plan, existing, input: parsed.data });
  if (!check.ok) {
    return { status: 'error', message: check.errors[0], errors: check.errors };
  }

  try {
    await repositories.guests.add(actor, {
      invitationId: invitation.id,
      name: parsed.data.name,
      salutation: parsed.data.salutation ?? '',
      phone: parsed.data.phone ?? null,
      groupId: parsed.data.groupId ?? null,
      paxLimit: parsed.data.paxLimit ?? 2,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal menyimpan tamu.';
    return { status: 'error', message };
  }

  revalidatePath(`/configuration/${invitation.id}/guests`);
  return { status: 'success', message: 'Tamu berhasil ditambahkan.' };
}
