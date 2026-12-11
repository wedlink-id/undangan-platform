'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { RepositoryError } from '@/lib/repositories/types';
import { normalizeQrToken } from '@/lib/checkin/logic';
import { rateLimit } from '@/lib/rate-limit';
import type { CheckinRecordResult } from '@/lib/repositories/types';
import type { RepoActor } from '@/types/dto';

/**
 * Server action check-in hari H (Fase 20A).
 *
 * Semua keputusan (kepemilikan undangan, validasi token, jumlah orang, satu
 * tamu satu kehadiran) ditegakkan di server; UI hanya menampilkan hasilnya.
 * Perangkat usher memakai sesi pemilik undangan — PIN terpisah per acara
 * direncanakan untuk 20A lanjutan (kolom `usher_pin_hash` sudah disiapkan).
 */

export type CheckinActionResult =
  | {
      status: 'ok';
      guestName: string;
      arrivalNo: number;
      pax: number;
      alreadyCheckedIn: boolean;
    }
  | { status: 'error'; message: string };

const baseSchema = z.object({
  invitationId: z.string().uuid('Undangan tidak valid.'),
  pax: z.coerce.number().int().min(1).max(50).optional(),
  usherName: z.string().trim().max(60).optional(),
});

const byTokenSchema = baseSchema.extend({ token: z.string().trim().min(1, 'Token QR kosong.') });
const byGuestSchema = baseSchema.extend({ guestId: z.string().uuid('Tamu tidak valid.') });

function toResult(result: CheckinRecordResult): CheckinActionResult {
  if (!result.ok) return { status: 'error', message: result.message };
  return {
    status: 'ok',
    guestName: result.entry.guestName,
    arrivalNo: result.entry.arrivalNo,
    pax: result.entry.pax,
    alreadyCheckedIn: result.alreadyCheckedIn,
  };
}

async function guard(): Promise<{ ok: true; actor: RepoActor } | { ok: false; message: string }> {
  const session = await requireSession();
  const limit = await rateLimit({ key: `checkin:${session.id}`, limit: 240, windowSec: 600 });
  if (!limit.success) {
    return { ok: false, message: 'Terlalu banyak check-in dalam waktu singkat.' };
  }
  return { ok: true, actor: { id: session.id, role: session.role } };
}

function revalidate(invitationId: string): void {
  revalidatePath(`/configuration/${invitationId}/checkin`);
  revalidatePath(`/configuration/${invitationId}`);
  revalidatePath(`/configuration/${invitationId}/guests`);
}

/** Catat kehadiran dari hasil pindai/ketik token QR. */
export async function checkInByTokenAction(input: unknown): Promise<CheckinActionResult> {
  const parsed = byTokenSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  }

  const allowed = await guard();
  if (!allowed.ok) return { status: 'error', message: allowed.message };

  try {
    const repositories = await getUserRepositories();
    const invitation = await repositories.invitations.get(allowed.actor, parsed.data.invitationId);
    if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

    const result = await repositories.checkin.record(allowed.actor, {
      invitationId: invitation.id,
      qrToken: normalizeQrToken(parsed.data.token),
      method: 'qr',
      pax: parsed.data.pax,
      usherName: parsed.data.usherName ?? null,
    });
    if (result.ok) revalidate(invitation.id);
    return toResult(result);
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof RepositoryError ? error.message : 'Gagal mencatat kehadiran.',
    };
  }
}

/** Catat kehadiran dari daftar tamu (tamu lupa membawa QR). */
export async function checkInGuestAction(input: unknown): Promise<CheckinActionResult> {
  const parsed = byGuestSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  }

  const allowed = await guard();
  if (!allowed.ok) return { status: 'error', message: allowed.message };

  try {
    const repositories = await getUserRepositories();
    const invitation = await repositories.invitations.get(allowed.actor, parsed.data.invitationId);
    if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

    const result = await repositories.checkin.record(allowed.actor, {
      invitationId: invitation.id,
      guestId: parsed.data.guestId,
      method: 'cari',
      pax: parsed.data.pax,
      usherName: parsed.data.usherName ?? null,
    });
    if (result.ok) revalidate(invitation.id);
    return toResult(result);
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof RepositoryError ? error.message : 'Gagal mencatat kehadiran.',
    };
  }
}
