import { randomBytes } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from '@/lib/env';

/**
 * Admin API Supabase — HANYA untuk server.
 *
 * Modul ini menolak berjalan di browser (lihat `assertServer()`), dan service
 * role key tidak pernah memakai awalan `NEXT_PUBLIC_`, jadi Next tidak akan
 * menyuntiknya ke bundel klien.
 *
 * Dipakai untuk:
 * - membuat akun onboarding tanpa kata sandi (`/design/buat`),
 * - membuat tautan pemulihan (magic link) tanpa mengirim email dari aplikasi.
 */

/** Jaga-jaga: kunci admin tidak boleh pernah dieksekusi di browser. */
function assertServer(): void {
  if (typeof window !== 'undefined') {
    throw new Error(
      'getSupabaseAdminClient() hanya boleh dipanggil di server. Service role key tidak untuk browser.',
    );
  }
}

function requireAdminEnv(): { url: string; serviceKey: string } {
  assertServer();
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase belum dikonfigurasi: onboarding tanpa kata sandi membutuhkan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.',
    );
  }
  if (!env.NEXT_PUBLIC_SUPABASE_URL) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL tidak terbaca.');
  }
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY wajib diisi untuk membuat akun lewat Admin API. Kunci ini hanya boleh ada di server.',
    );
  }
  return { url: env.NEXT_PUBLIC_SUPABASE_URL, serviceKey };
}

let cached: SupabaseClient | null = null;

export function getSupabaseAdminClient(): SupabaseClient {
  if (cached) return cached;
  const { url, serviceKey } = requireAdminEnv();
  cached = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}

export interface CreatedAdminUser {
  id: string;
  email: string;
  /** Kata sandi acak sekali pakai — dipakai untuk membuat sesi, lalu dibuang. */
  password: string;
  /** `true` bila email sudah terdaftar sebelumnya. */
  existed: boolean;
}

/**
 * Buat akun tanpa kata sandi yang diketahui pengguna.
 *
 * Kata sandi dibuat acak (32 byte) dan hanya dipakai sekali di server untuk
 * membuat sesi (`signInWithPassword`). Pemilik akun nanti masuk lewat tautan
 * pemulihan yang dikirim ke emailnya. Ini membuat "tanpa kata sandi" bukan
 * berarti "kata sandi kosong".
 */
export async function createPasswordlessSupabaseUser(input: {
  email: string;
  fullName: string;
}): Promise<CreatedAdminUser> {
  const admin = getSupabaseAdminClient();
  const password = randomBytes(32).toString('base64url');

  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: input.fullName },
  });

  if (error || !data.user) {
    const message = error?.message ?? 'tidak diketahui';
    if (/already|exists|registered/i.test(message)) {
      return { id: '', email: input.email, password: '', existed: true };
    }
    throw new Error(`Gagal membuat akun: ${message}`);
  }

  return { id: data.user.id, email: input.email, password, existed: false };
}

/** Buat tautan pemulihan (atur kata sandi / masuk) untuk email tertentu. */
export async function createRecoveryLink(input: {
  email: string;
  next?: string;
}): Promise<string | null> {
  const admin = getSupabaseAdminClient();
  const origin = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
  const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent(input.next ?? '/configuration')}`;

  const { data, error } = await admin.auth.admin.generateLink({
    type: 'recovery',
    email: input.email,
    options: { redirectTo },
  });

  const properties = data?.properties;
  if (error || !properties?.hashed_token) return null;

  /**
   * `action_link` memakai alur implicit (token di fragmen URL) yang tidak bisa
   * dibaca Route Handler. Aplikasi ini memakai alur server (PKCE/OTP), jadi
   * kirim tautan yang membawa `token_hash` ke callback kita sendiri.
   */
  return `${origin}/auth/callback?token_hash=${encodeURIComponent(
    properties.hashed_token,
  )}&type=${encodeURIComponent(properties.verification_type ?? 'recovery')}&next=${encodeURIComponent(
    input.next ?? '/configuration',
  )}`;
}
