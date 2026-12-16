'use server';

import { revalidatePath } from 'next/cache';
import { rateLimit } from '@/lib/rate-limit';
import { z } from 'zod';
import { getUserRepositories } from '@/lib/repositories/server';
import { requireSession } from '@/lib/auth/session';
import { checkGalleryLimit } from '@/lib/plans/limits';
import type { GalleryItem } from '@/lib/zod-schemas/content';

/**
 * Kuota galeri per paket dipaksa di SERVER (2/10/20/20), bukan hanya di UI.
 * Dipakai halaman editor galeri di dashboard; halaman publik hanya membaca.
 */
export interface GalleryActionState {
  status: 'idle' | 'success' | 'error';
  message?: string;
  code?: 'invalid' | 'limit_reached' | 'forbidden' | 'success';
  gallery?: GalleryItem[];
  limit?: number;
}

const addSchema = z.object({
  invitationId: z.string().uuid('Undangan tidak valid.'),
  url: z.string().trim().url('URL foto tidak valid.').max(500),
  alt: z.string().trim().max(160).optional(),
});

const removeSchema = z.object({
  invitationId: z.string().uuid('Undangan tidak valid.'),
  url: z.string().trim().max(500),
});

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Gagal menyimpan galeri.';
}

export async function addGalleryImageAction(
  _prevState: GalleryActionState,
  formData: FormData,
): Promise<GalleryActionState> {
  const session = await requireSession();
  if (!(await rateLimit({ key: `gallery:${session.id}`, limit: 60, windowSec: 600 })).success) {
    return {
      status: 'error',
      code: 'forbidden',
      message: 'Terlalu banyak perubahan galeri. Coba lagi nanti.',
    };
  }
  const actor = { id: session.id, role: session.role };

  const parsed = addSchema.safeParse({
    invitationId: formData.get('invitationId'),
    url: formData.get('url'),
    alt: formData.get('alt') ?? undefined,
  });

  if (!parsed.success) {
    return { status: 'error', code: 'invalid', message: parsed.error.issues[0]?.message };
  }

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) {
    return { status: 'error', code: 'forbidden', message: 'Undangan bukan milik Anda.' };
  }

  const plan = await repositories.plans.get(invitation.plan);
  if (!plan) {
    return { status: 'error', code: 'invalid', message: 'Paket undangan tidak dikenali.' };
  }

  const current = invitation.content.gallery;
  const quota = checkGalleryLimit(plan, current.length, 1);
  if (!quota.ok) {
    return {
      status: 'error',
      code: 'limit_reached',
      message: quota.message,
      limit: plan.galleryLimit,
      gallery: current,
    };
  }

  const nextGallery: GalleryItem[] = [
    ...current,
    { url: parsed.data.url, alt: parsed.data.alt ?? '' },
  ];

  try {
    await repositories.invitations.updateContent(actor, invitation.id, {
      ...invitation.content,
      gallery: nextGallery,
    });
  } catch (error) {
    return { status: 'error', code: 'invalid', message: messageOf(error) };
  }

  revalidatePath(`/configuration/${invitation.id}/gallery`);
  return {
    status: 'success',
    code: 'success',
    message: 'Foto ditambahkan.',
    gallery: nextGallery,
    limit: plan.galleryLimit,
  };
}

export async function removeGalleryImageAction(
  _prevState: GalleryActionState,
  formData: FormData,
): Promise<GalleryActionState> {
  const session = await requireSession();
  if (!(await rateLimit({ key: `gallery:${session.id}`, limit: 60, windowSec: 600 })).success) {
    return {
      status: 'error',
      code: 'forbidden',
      message: 'Terlalu banyak perubahan galeri. Coba lagi nanti.',
    };
  }
  const actor = { id: session.id, role: session.role };

  const parsed = removeSchema.safeParse({
    invitationId: formData.get('invitationId'),
    url: formData.get('url'),
  });

  if (!parsed.success) {
    return { status: 'error', code: 'invalid', message: parsed.error.issues[0]?.message };
  }

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) {
    return { status: 'error', code: 'forbidden', message: 'Undangan bukan milik Anda.' };
  }

  const plan = await repositories.plans.get(invitation.plan);
  const nextGallery = invitation.content.gallery.filter((item) => item.url !== parsed.data.url);

  try {
    await repositories.invitations.updateContent(actor, invitation.id, {
      ...invitation.content,
      gallery: nextGallery,
    });
  } catch (error) {
    return { status: 'error', code: 'invalid', message: messageOf(error) };
  }

  revalidatePath(`/configuration/${invitation.id}/gallery`);
  return {
    status: 'success',
    code: 'success',
    message: 'Foto dihapus.',
    gallery: nextGallery,
    limit: plan?.galleryLimit,
  };
}
