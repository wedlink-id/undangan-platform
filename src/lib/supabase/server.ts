import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { env, isSupabaseConfigured } from '@/lib/env';

/**
 * Client Supabase untuk Server Component / Server Action / Route Handler.
 *
 * Memakai `@supabase/ssr` supaya sesi Supabase Auth tersimpan di cookie
 * (`sb-<ref>-auth-token`) yang bisa dibaca middleware, RSC, dan route handler.
 * Cookie ditulis lewat adapter `cookies()` Next 15 (async).
 *
 * Fungsi ini hanya dipanggil saat `isSupabaseConfigured` true; kalau dipanggil
 * tanpa kunci, ia melempar error jelas alih-alih diam-diam memakai mock.
 */
export async function createSupabaseServerClient() {
  if (
    !isSupabaseConfigured ||
    !env.NEXT_PUBLIC_SUPABASE_URL ||
    !env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    throw new Error(
      'Supabase belum dikonfigurasi: isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.',
    );
  }

  const cookieStore = await cookies();

  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Dipanggil dari Server Component (bukan action/route handler):
          // Next melarang menulis cookie di sana. Sesi tetap diperbarui oleh
          // middleware, jadi aman untuk diabaikan.
        }
      },
    },
  });
}

/** Client ringan untuk Route Handler yang perlu membaca/menulis cookie lewat respons. */
export function createSupabaseRouteClient(handler: {
  getAll: () => { name: string; value: string }[];
  setAll: (cookies: { name: string; value: string; options?: Record<string, unknown> }[]) => void;
}) {
  if (
    !isSupabaseConfigured ||
    !env.NEXT_PUBLIC_SUPABASE_URL ||
    !env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    throw new Error(
      'Supabase belum dikonfigurasi: isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.',
    );
  }

  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: handler.getAll,
      setAll: handler.setAll,
    },
  });
}
