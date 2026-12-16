'use server';

import { revalidatePath } from 'next/cache';
import { rateLimit } from '@/lib/rate-limit';
import { z } from 'zod';
import { getUserRepositories } from '@/lib/repositories/server';
import { requireSession } from '@/lib/auth/session';

/** Moderasi ucapan oleh pemilik/reseller (Q8). */
const schema = z.object({
  wishId: z.string().uuid(),
  invitationId: z.string().uuid(),
  approved: z.enum(['true', 'false']),
});

export async function setWishVisibilityAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (
    !(await rateLimit({ key: `wish-moderate:${session.id}`, limit: 120, windowSec: 600 })).success
  ) {
    return;
  }
  const actor = { id: session.id, role: session.role };

  const parsed = schema.safeParse({
    wishId: formData.get('wishId'),
    invitationId: formData.get('invitationId'),
    approved: formData.get('approved'),
  });
  if (!parsed.success) return;

  try {
    await (
      await getUserRepositories()
    ).wishes.moderate(actor, parsed.data.wishId, parsed.data.approved === 'true');
  } catch {
    return;
  }

  revalidatePath(`/configuration/${parsed.data.invitationId}/wishes`);
  revalidatePath('/dev/theme-preview');
}
