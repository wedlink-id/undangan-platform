'use client';

import { createBrowserClient } from '@supabase/ssr';

/**
 * Client Supabase untuk komponen klien (mis. form dengan `signInWithOtp`).
 * Kunci anon memang publik; RLS di database yang menjadi pengaman.
 */
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      'Supabase belum dikonfigurasi: isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.',
    );
  }

  return createBrowserClient(url, anonKey);
}
