import { DRAFT_TTL_DAYS, isStaleDraft } from '@/features/onboarding/logic';
import type { InvitationStatus } from '@/types/dto';

/**
 * Pembersihan draf akun belum-terverifikasi (docs/21 §3.5, ROADMAP fase 25B).
 *
 * Yang boleh dihapus hanya draf yang memenuhi TIGA syarat sekaligus:
 * 1. statusnya masih `draft` (belum pernah trial/aktif),
 * 2. pemiliknya belum memverifikasi email, dan
 * 3. umurnya melewati 7 hari.
 *
 * Undangan yang sudah trial/aktif tidak pernah disentuh, begitu juga draf milik
 * akun yang sudah terverifikasi — pengguna yang sah tidak kehilangan pekerjaan.
 */

export interface DraftCandidate {
  id: string;
  status: InvitationStatus;
  createdAt: string;
  /** `true` bila pemilik sudah memverifikasi email (akun lama dianggap terverifikasi). */
  ownerVerified: boolean;
}

/** Batas waktu: draf yang dibuat sebelum titik ini sudah dianggap sampah. */
export function draftCutoff(now: Date = new Date(), ttlDays = DRAFT_TTL_DAYS): Date {
  return new Date(now.getTime() - ttlDays * 24 * 60 * 60 * 1000);
}

export function isPurgeableDraft(
  candidate: DraftCandidate,
  now: Date = new Date(),
  ttlDays = DRAFT_TTL_DAYS,
): boolean {
  if (candidate.status !== 'draft') return false;
  if (candidate.ownerVerified) return false;
  return isStaleDraft(candidate.createdAt, now, ttlDays);
}

export function selectPurgeableDrafts(
  candidates: DraftCandidate[],
  now: Date = new Date(),
  ttlDays = DRAFT_TTL_DAYS,
): string[] {
  return candidates.filter((item) => isPurgeableDraft(item, now, ttlDays)).map((item) => item.id);
}

/**
 * Bandingkan header Authorization dengan rahasia cron.
 * Perbandingan memakai waktu konstan sederhana supaya panjang rahasia tidak
 * bocor lewat timing, dan rahasia kosong selalu ditolak (fail-closed).
 */
export function isAuthorizedCron(
  authorization: string | null,
  secret: string | undefined,
): boolean {
  const expected = secret?.trim();
  if (!expected) return false;
  if (!authorization) return false;
  const prefix = 'Bearer ';
  if (!authorization.startsWith(prefix)) return false;
  const token = authorization.slice(prefix.length).trim();
  if (token.length !== expected.length) return false;
  let diff = 0;
  for (let index = 0; index < expected.length; index += 1) {
    diff |= token.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return diff === 0;
}
