import { assertDataMode, isSupabaseConfigured } from '@/lib/env';
import type { Repositories } from '@/lib/repositories/types';
import { createMockRepositories } from '@/lib/repositories/mock';
import { createSupabaseRepositories } from '@/lib/repositories/supabase';
import { getSupabaseClient } from '@/lib/repositories/supabase/client';

/**
 * Satu pintu data untuk UI.
 * - Belum ada kunci Supabase → repository mock in-memory (schema-first, Q11).
 * - Sudah ada kunci → repository Supabase (RLS aktif di database).
 * Komponen tidak pernah tahu implementasi mana yang dipakai.
 *
 * Instance disimpan di globalThis supaya state mock tetap sama antar lapisan
 * bundle Next dev (server action dan RSC tidak berbagi module registry).
 */
const GLOBAL_KEY = '__ud_repositories__';

function holder(): typeof globalThis & { [GLOBAL_KEY]?: Repositories | null } {
  return globalThis as typeof globalThis & { [GLOBAL_KEY]?: Repositories | null };
}

export function getRepositories(): Repositories {
  const store = holder();
  if (store[GLOBAL_KEY]) return store[GLOBAL_KEY];
  // Produksi tanpa Supabase harus gagal jelas, bukan diam-diam memakai data mock.
  assertDataMode();
  const repositories = isSupabaseConfigured
    ? createSupabaseRepositories(getSupabaseClient())
    : createMockRepositories();
  store[GLOBAL_KEY] = repositories;
  return repositories;
}

/** Hanya untuk test: paksa implementasi tertentu (null = buat ulang saat dipanggil). */
export function setRepositoriesForTesting(repositories: Repositories | null): void {
  holder()[GLOBAL_KEY] = repositories;
}

export type { Repositories };
