'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { getAdminRepositories, getUserRepositories } from '@/lib/repositories/server';
import { RepositoryError } from '@/lib/repositories/types';
import {
  hashUsherPin,
  isUsherPinSet,
  isValidUsherPin,
  normalizeQrToken,
  normalizeUsherPin,
  verifyUsherPin,
} from '@/lib/checkin/logic';
import {
  USHER_COOKIE,
  USHER_TTL_SECONDS,
  createUsherToken,
  verifyUsherToken,
} from '@/lib/checkin/usher-session';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import type { RepoActor } from '@/types/dto';

/**
 * Usher hari H (Fase 20A lanjutan).
 *
 * Usher tidak perlu akun platform: pemilik mengatur PIN 6 digit per undangan,
 * usher membuka `/usher/{slug}`, memasukkan PIN, lalu mendapat cookie bertanda
 * tangan yang hanya berlaku untuk undangan itu selama 12 jam.
 *
 * Keamanan: PIN di-hash (SHA-256 bergaram id undangan), percobaan masuk dibatasi
 * per IP, dan setiap action memeriksa ulang bahwa cookie memang milik undangan
 * yang diminta — cookie tidak bisa dipakai untuk undangan lain.
 */

export type UsherActionResult =
  | { status: 'ok'; guestName: string; arrivalNo: number; pax: number; alreadyCheckedIn: boolean }
  | { status: 'error'; message: string };

const pinSchema = z.object({
  invitationId: z.string().uuid('Undangan tidak valid.'),
  pin: z.string().max(12),
});

const signInSchema = z.object({
  slug: z.string().trim().min(1, 'Undangan tidak valid.').max(120),
  pin: z.string().trim().min(1, 'PIN wajib diisi.').max(12),
  name: z.string().trim().max(40).optional(),
});

const checkinSchema = z.object({
  slug: z.string().trim().min(1).max(120),
  guestId: z.string().uuid().optional(),
  token: z.string().trim().max(64).optional(),
  pax: z.coerce.number().int().min(1).max(50).optional(),
});

async function setCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(USHER_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    // Dibatasi ke area usher supaya cookie tidak ikut terkirim ke halaman lain.
    path: '/usher',
    maxAge: USHER_TTL_SECONDS,
  });
}

async function clearCookie(): Promise<void> {
  const store = await cookies();
  // Cookie dipasang dengan `path=/usher`; menghapus dengan path bawaan ('/')
  // tidak berpengaruh apa pun, jadi path-nya harus sama.
  store.set(USHER_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/usher',
    maxAge: 0,
  });
}

/** Pemilik: atur PIN usher. `pin` kosong = hapus PIN (check-in lagi butuh login pemilik). */
export async function setUsherPinAction(input: unknown): Promise<{ ok: boolean; message: string }> {
  const parsed = pinSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: 'Data tidak valid.' };

  const session = await requireSession();
  const pin = normalizeUsherPin(parsed.data.pin);
  if (pin && !isValidUsherPin(pin)) {
    return { ok: false, message: 'PIN usher harus 6 digit angka.' };
  }

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(
    { id: session.id, role: session.role },
    parsed.data.invitationId,
  );
  if (!invitation) return { ok: false, message: 'Undangan tidak ditemukan.' };

  const hash = pin ? hashUsherPin(invitation.id, pin) : null;
  await repositories.invitations.setUsherPin(
    { id: session.id, role: session.role },
    invitation.id,
    hash,
  );
  revalidatePath(`/configuration/${invitation.id}/checkin`);
  return {
    ok: true,
    message: pin ? 'PIN usher disimpan.' : 'PIN usher dihapus.',
  };
}

/** Usher: masuk dengan PIN acara. */
export async function usherSignInAction(input: unknown): Promise<{ ok: boolean; message: string }> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: 'Data tidak valid.' };

  const pin = normalizeUsherPin(parsed.data.pin);
  if (!isValidUsherPin(pin)) return { ok: false, message: 'PIN harus 6 digit angka.' };

  const ip = await getClientIp();
  const limit = await rateLimit({ key: `usher-pin:${ip}`, limit: 8, windowSec: 900 });
  if (!limit.success) {
    return { ok: false, message: 'Terlalu banyak percobaan PIN. Coba lagi beberapa menit lagi.' };
  }

  const admin = await getAdminRepositories();
  const invitation = await admin.invitations.getBySlug(
    { id: 'system', role: 'super_admin' },
    parsed.data.slug,
  );
  if (!invitation) return { ok: false, message: 'Undangan tidak ditemukan.' };

  const hash = await admin.invitations.getUsherPinHash(invitation.id);
  if (!isUsherPinSet(hash)) {
    return { ok: false, message: 'PIN usher belum diatur pemilik undangan.' };
  }
  if (!verifyUsherPin(invitation.id, pin, hash)) {
    return { ok: false, message: 'PIN salah.' };
  }

  const name = (parsed.data.name ?? '').trim();
  await setCookie(createUsherToken({ invitationId: invitation.id, name }));
  revalidatePath(`/usher/${invitation.slug}`);
  return { ok: true, message: 'Masuk sebagai usher.' };
}

/** Usher: keluar dari perangkat (cookie dihapus). */
export async function usherSignOutAction(): Promise<{ ok: boolean }> {
  await clearCookie();
  return { ok: true };
}

/**
 * Usher: catat kehadiran. Dipakai juga oleh antrean offline di perangkat,
 * sehingga aman dipanggil berulang: server menolak tamu yang sudah tercatat
 * dengan pesan `sudah-checkin` (bukan menambah baris baru).
 */
export async function usherCheckInAction(input: unknown): Promise<UsherActionResult> {
  const parsed = checkinSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'Data tidak valid.' };
  if (!parsed.data.guestId && !parsed.data.token) {
    return { status: 'error', message: 'Pilih tamu atau tempel token QR.' };
  }

  const store = await cookies();
  const usher = verifyUsherToken(store.get(USHER_COOKIE)?.value);
  if (!usher) return { status: 'error', message: 'Sesi usher berakhir. Masukkan PIN lagi.' };

  const admin = await getAdminRepositories();
  const system: RepoActor = { id: 'system', role: 'super_admin' };
  const invitation = await admin.invitations.getBySlug(system, parsed.data.slug);
  if (!invitation || invitation.id !== usher.invitationId) {
    return { status: 'error', message: 'Sesi usher tidak cocok dengan undangan ini.' };
  }

  const limit = await rateLimit({
    key: `usher-checkin:${invitation.id}`,
    limit: 600,
    windowSec: 600,
  });
  if (!limit.success) {
    return { status: 'error', message: 'Terlalu banyak check-in. Tunggu sebentar.' };
  }

  try {
    const result = await admin.checkin.record(system, {
      invitationId: invitation.id,
      guestId: parsed.data.guestId,
      qrToken: parsed.data.token ? normalizeQrToken(parsed.data.token) : undefined,
      method: parsed.data.guestId ? 'cari' : 'qr',
      pax: parsed.data.pax,
      usherName: usher.name || null,
    });
    if (!result.ok) return { status: 'error', message: result.message };
    revalidatePath(`/usher/${invitation.slug}`);
    revalidatePath(`/configuration/${invitation.id}/checkin`);
    return {
      status: 'ok',
      guestName: result.entry.guestName,
      arrivalNo: result.entry.arrivalNo,
      pax: result.entry.pax,
      alreadyCheckedIn: result.alreadyCheckedIn,
    };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof RepositoryError ? error.message : 'Gagal mencatat kehadiran. Coba lagi.',
    };
  }
}
