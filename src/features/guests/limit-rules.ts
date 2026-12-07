import type { GuestDTO, PlanRecord } from '@/types/dto';
import type { NewGuestInput } from '@/lib/repositories/types';
import { checkGuestLimit } from '@/lib/plans/limits';

/**
 * Aturan bisnis penambahan tamu — dipakai SERVER ACTION (bukan hanya UI).
 * Fungsi murni supaya bisa diuji tanpa runtime Next/Supabase.
 */

export interface AddGuestCheckInput {
  plan: PlanRecord;
  existing: ReadonlyArray<Pick<GuestDTO, 'name'>>;
  input: Pick<NewGuestInput, 'name' | 'paxLimit'>;
}

export type AddGuestCheck =
  { ok: true } | { ok: false; errors: string[]; code: 'invalid' | 'duplicate' | 'limit_reached' };

export function checkAddGuest({ plan, existing, input }: AddGuestCheckInput): AddGuestCheck {
  const name = input.name.trim();
  const errors: string[] = [];

  if (name.length < 1) errors.push('Nama tamu wajib diisi.');
  if (name.length > 120) errors.push('Nama tamu maksimal 120 karakter.');

  const paxLimit = input.paxLimit ?? 2;
  if (!Number.isInteger(paxLimit) || paxLimit < 1 || paxLimit > 20) {
    errors.push('Jumlah maksimal tamu harus 1–20 orang.');
  }

  if (errors.length > 0) return { ok: false, errors, code: 'invalid' };

  const duplicate = existing.some(
    (guest) => guest.name.trim().toLowerCase() === name.toLowerCase(),
  );
  if (duplicate) {
    return { ok: false, errors: ['Tamu dengan nama tersebut sudah ada.'], code: 'duplicate' };
  }

  const limit = checkGuestLimit(plan, existing.length, 1);
  if (!limit.ok) {
    return { ok: false, errors: [limit.message], code: 'limit_reached' };
  }

  return { ok: true };
}
