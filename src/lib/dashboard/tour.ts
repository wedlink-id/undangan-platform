/**
 * Status tur onboarding per pengguna (Fase 13C).
 *
 * Setiap langkah tur mewakili satu fitur ("sekali per fitur"): begitu pengguna
 * melewati langkah itu, ia tidak muncul lagi. Catatan disimpan di localStorage
 * per akun (`userId`), bukan per undangan, supaya tur tidak berulang di setiap
 * undangan baru. Tur bisa diulang kapan saja dari menu Bantuan.
 */

export const TOUR_STEP_IDS = [
  'welcome',
  'appearance',
  'content',
  'guests',
  'settings',
  'save',
] as const;

export type TourStepId = (typeof TOUR_STEP_IDS)[number];

export interface TourState {
  version: 1;
  seen: TourStepId[];
}

const STORAGE_VERSION = 1;

/** Kunci penyimpanan. Tanpa `userId` tur jatuh ke kunci bersama peramban. */
export function tourStorageKey(userId: string): string {
  return `ud:tour:${userId || 'anon'}:v1`;
}

function isTourStepId(value: unknown): value is TourStepId {
  return typeof value === 'string' && (TOUR_STEP_IDS as readonly string[]).includes(value);
}

/** Baca status tur dengan aman (data rusak/versi lama diabaikan). */
export function parseTourState(raw: string | null | undefined): TourState {
  if (!raw) return { version: STORAGE_VERSION, seen: [] };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null)
      return { version: STORAGE_VERSION, seen: [] };
    const candidate = parsed as { version?: unknown; seen?: unknown };
    const seen = Array.isArray(candidate.seen) ? candidate.seen.filter(isTourStepId) : [];
    // Urutan selalu mengikuti urutan langkah (stabil untuk uji & tampilan).
    return { version: STORAGE_VERSION, seen: markTourStepsSeen([], seen) };
  } catch {
    return { version: STORAGE_VERSION, seen: [] };
  }
}

export function serializeTourState(seen: readonly TourStepId[]): string {
  const state: TourState = { version: STORAGE_VERSION, seen: [...new Set(seen)] };
  return JSON.stringify(state);
}

/** Tambah langkah yang sudah dilihat (tanpa duplikat, urutan tetap). */
export function markTourStepsSeen(
  seen: readonly TourStepId[],
  steps: readonly TourStepId[],
): TourStepId[] {
  const next = new Set<TourStepId>(seen);
  for (const step of steps) next.add(step);
  return TOUR_STEP_IDS.filter((step) => next.has(step));
}

/** Indeks langkah pertama yang belum pernah dilihat (0 bila semua sudah). */
export function firstUnseenTourStep(seen: readonly TourStepId[]): number {
  const index = TOUR_STEP_IDS.findIndex((step) => !seen.includes(step));
  return index === -1 ? 0 : index;
}

export function allTourStepsSeen(seen: readonly TourStepId[]): boolean {
  return TOUR_STEP_IDS.every((step) => seen.includes(step));
}
