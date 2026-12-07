import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '@/lib/env';

let cached: SupabaseClient | null = null;

/**
 * Client Supabase untuk sisi publik (anon) — dipakai setelah kunci tersedia.
 * Selama `isSupabaseConfigured` false, aplikasi memakai repository mock.
 */
export function getSupabaseClient(): SupabaseClient {
  if (cached) return cached;
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new Error('Supabase belum dikonfigurasi: isi NEXT_PUBLIC_SUPABASE_URL & ANON_KEY.');
  }
  cached = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
