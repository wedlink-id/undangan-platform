import { isSupabaseConfigured } from '@/lib/env';

/**
 * Auth mode switch.
 *
 * - `supabase` — kredensial Supabase tersedia; login/logout dan sesi memakai
 *   `@supabase/ssr`. Ini mode produksi.
 * - `mock` — tidak ada kredensial. Hanya untuk pengembangan lokal / test, sesi
 *   disimpan di cookie bertanda tangan (`ALLOW_MOCK`).
 *
 * Semua pemanggil cukup memakai `isSupabaseConfigured` dari `lib/env`; modul ini
 * ada supaya arti "mode" punya satu nama yang jelas di kode auth.
 */
export type AuthMode = 'supabase' | 'mock';

export function getAuthMode(): AuthMode {
  return isSupabaseConfigured ? 'supabase' : 'mock';
}

export function isSupabaseEnabled(): boolean {
  return isSupabaseConfigured;
}
