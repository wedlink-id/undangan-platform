'use server';

import { revalidatePath } from 'next/cache';
import { rateLimit } from '@/lib/rate-limit';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { RepositoryError } from '@/lib/repositories/types';

/**
 * Riwayat versi undangan (Fase 13C).
 *
 * Versi menyimpan cuplikan isi + desain saja; data tamu/order tidak pernah
 * ikut tersalin, sehingga memulihkan versi lama tidak menghapus tamu.
 */

const saveSchema = z.object({
  invitationId: z.string().uuid(),
  label: z.string().trim().max(80).optional(),
});

const restoreSchema = z.object({
  invitationId: z.string().uuid(),
  versionId: z.string().uuid(),
});

export interface VersionActionResult {
  status: 'success' | 'error';
  message?: string;
}

export async function saveVersionAction(input: unknown): Promise<VersionActionResult> {
  const session = await requireSession();
  if (!(await rateLimit({ key: `version:${session.id}`, limit: 60, windowSec: 600 })).success) {
    return { status: 'error', message: 'Terlalu banyak aksi riwayat versi. Coba lagi nanti.' };
  }
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: 'Data versi tidak valid.' };
  }

  const repositories = await getUserRepositories();
  const actor = { id: session.id, role: session.role };
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

  try {
    await repositories.versions.create(actor, parsed.data.invitationId, {
      label: parsed.data.label,
      kind: 'manual',
    });
    revalidatePath(`/configuration/${parsed.data.invitationId}/settings`);
    return { status: 'success', message: 'Versi tersimpan.' };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof RepositoryError ? error.message : 'Gagal menyimpan versi.',
    };
  }
}

export async function restoreVersionAction(input: unknown): Promise<VersionActionResult> {
  const session = await requireSession();
  if (!(await rateLimit({ key: `version:${session.id}`, limit: 60, windowSec: 600 })).success) {
    return { status: 'error', message: 'Terlalu banyak aksi riwayat versi. Coba lagi nanti.' };
  }
  const parsed = restoreSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: 'Data versi tidak valid.' };
  }

  const repositories = await getUserRepositories();
  const actor = { id: session.id, role: session.role };
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

  try {
    await repositories.versions.restore(actor, parsed.data.versionId);
    // Segarkan panel yang membaca draft/konten + preview publik.
    revalidatePath(`/configuration/${parsed.data.invitationId}/settings`);
    revalidatePath(`/configuration/${parsed.data.invitationId}`);
    revalidatePath(`/v/${invitation.slug}`);
    return { status: 'success', message: 'Versi dipulihkan.' };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof RepositoryError ? error.message : 'Gagal memulihkan versi.',
    };
  }
}
