import { cache } from 'react';
import { getSupabaseAdminClient } from '@/lib/auth/admin-user';
import { isSupabaseConfigured } from '@/lib/env';
import { getRepositories } from '@/lib/repositories';
import { createSupabaseRepositories } from '@/lib/repositories/supabase';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Repositories } from '@/lib/repositories/types';

/**
 * Repository yang berjalan dengan identitas pengguna.
 *
 * Kenapa perlu: `getRepositories()` memakai klien anon (tanpa sesi), jadi RLS
 * hanya mengizinkan data publik. Halaman dashboard/admin/mitra butuh baris milik
 * pengguna, sehingga klien Supabase harus membawa cookie sesi request ini.
 * `cache()` membuat satu klien per request, bukan satu per pemanggilan.
 *
 * Mode mock (tanpa Supabase) memakai store global yang sama seperti sebelumnya
 * supaya state in-memory tetap konsisten antar action dan RSC.
 */
export const getUserRepositories = cache(async (): Promise<Repositories> => {
  if (!isSupabaseConfigured) return getRepositories();
  const client = await createSupabaseServerClient();
  return createSupabaseRepositories(client);
});

/**
 * Repository dengan service role. HANYA untuk alur server tepercaya yang belum
 * punya sesi pengguna (onboarding tanpa kata sandi, provisioning setelah
 * pendaftaran, cron). Jangan dipakai untuk membaca data berdasarkan input klien.
 */
export const getAdminRepositories = cache(async (): Promise<Repositories> => {
  if (!isSupabaseConfigured) return getRepositories();
  return createSupabaseRepositories(getSupabaseAdminClient());
});
