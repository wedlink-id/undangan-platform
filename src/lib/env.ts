import { z } from 'zod';

/**
 * Validasi variabel lingkungan (Fase 14).
 *
 * - Di development, integrasi eksternal opsional karena UI berjalan di atas
 *   repository mock (schema-first).
 * - Di produksi, nilai wajib (URL https, AUTH_SECRET, pasangan Supabase) harus
 *   ada; kalau tidak, build/start gagal dengan pesan yang menyebut variabel
 *   mana yang kurang — bukan error acak di runtime.
 */
export const isProduction = process.env.NODE_ENV === 'production';

/**
 * Aturan ketat hanya berlaku untuk deploy produksi sungguhan, bukan build lokal
 * (`next build` selalu menyetel NODE_ENV=production). Di Vercel, `VERCEL_ENV`
 * bernilai 'production' hanya untuk domain produksi; `ENV_STRICT=1` memaksa
 * mode ketat (dipakai skrip `pnpm env:check:prod`).
 */
export const isStrictProduction =
  isProduction && (process.env.VERCEL_ENV === 'production' || process.env.ENV_STRICT === '1');

const optionalUrl = z.string().url().optional();
const optionalKey = z.string().min(1).optional();

const baseSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
  NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalKey,
  SUPABASE_SERVICE_ROLE_KEY: optionalKey,
  AUTH_SECRET: z.string().min(16, 'AUTH_SECRET minimal 16 karakter.').optional(),
  UPSTASH_REDIS_REST_URL: optionalUrl,
  UPSTASH_REDIS_REST_TOKEN: optionalKey,
  MIDTRANS_SERVER_KEY: optionalKey,
  RESEND_API_KEY: optionalKey,
  RESEND_FROM: z.string().trim().optional(),
  SENTRY_DSN: optionalUrl,
  NEXT_PUBLIC_VERCEL_ANALYTICS: z.enum(['on', 'off']).optional(),
  /**
   * Izinkan auth mock + repository mock (in-memory) walau Supabase belum
   * dikonfigurasi. Hanya berlaku di luar produksi ketat; lihat `isMockAllowed`.
   * `ALLOW_MOCK_AUTH` diterima sebagai alias lama supaya skrip/e2e yang sudah ada
   * tidak patah.
   */
  ALLOW_MOCK: z.enum(['0', '1']).optional(),
});

export type Env = z.infer<typeof baseSchema>;

export interface EnvParseResult {
  ok: boolean;
  env: Env;
  issues: string[];
}

/**
 * Validasi murni (tanpa menyentuh `process.env`) supaya bisa diuji dan dipakai
 * skrip build. `production` menentukan aturan tambahan.
 */
export function parseEnv(
  raw: Record<string, string | undefined>,
  production: boolean,
): EnvParseResult {
  const value = (key: string): string | undefined => {
    const item = raw[key]?.trim();
    return item && item.length > 0 ? item : undefined;
  };

  const parsed = baseSchema.safeParse({
    NEXT_PUBLIC_APP_URL: value('NEXT_PUBLIC_APP_URL'),
    NEXT_PUBLIC_SUPABASE_URL: value('NEXT_PUBLIC_SUPABASE_URL'),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: value('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
    SUPABASE_SERVICE_ROLE_KEY: value('SUPABASE_SERVICE_ROLE_KEY'),
    AUTH_SECRET: value('AUTH_SECRET'),
    UPSTASH_REDIS_REST_URL: value('UPSTASH_REDIS_REST_URL'),
    UPSTASH_REDIS_REST_TOKEN: value('UPSTASH_REDIS_REST_TOKEN'),
    MIDTRANS_SERVER_KEY: value('MIDTRANS_SERVER_KEY'),
    RESEND_API_KEY: value('RESEND_API_KEY'),
    RESEND_FROM: value('RESEND_FROM'),
    SENTRY_DSN: value('SENTRY_DSN'),
    NEXT_PUBLIC_VERCEL_ANALYTICS: value('NEXT_PUBLIC_VERCEL_ANALYTICS'),
    ALLOW_MOCK: value('ALLOW_MOCK') ?? value('ALLOW_MOCK_AUTH'),
  });

  if (!parsed.success) {
    return {
      ok: false,
      env: baseSchema.parse({}),
      issues: parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
    };
  }

  const env = parsed.data;
  const issues: string[] = [];
  if (production) {
    if (!env.NEXT_PUBLIC_APP_URL.startsWith('https://')) {
      issues.push('NEXT_PUBLIC_APP_URL: di produksi harus https:// (tautan dipakai di WhatsApp).');
    }
    if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) {
      issues.push(
        'AUTH_SECRET: wajib di produksi, minimal 32 karakter (cookie sesi ditandatangani dengan ini).',
      );
    }
    if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      issues.push(
        'NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY: produksi memerlukan keduanya.',
      );
    }
    if (env.RESEND_API_KEY && !env.RESEND_FROM) {
      issues.push('RESEND_FROM: diperlukan bila RESEND_API_KEY diisi.');
    }
    // Mock (auth maupun data) tidak boleh hidup di produksi: tamu akan mendapat
    // sesi palsu yang tidak tercatat di auth.users, dan RLS tidak berjalan.
    if (env.ALLOW_MOCK === '1') {
      issues.push(
        'ALLOW_MOCK: tidak boleh "1" di produksi. Hapus variabel ini; produksi wajib memakai Supabase Auth dan database Supabase.',
      );
    }
    if (!env.SUPABASE_SERVICE_ROLE_KEY) {
      issues.push(
        'SUPABASE_SERVICE_ROLE_KEY: wajib di produksi (unggah storage + admin API). Hanya dibaca di server.',
      );
    }
  }

  return { ok: issues.length === 0, env, issues };
}

const result = parseEnv(process.env, isStrictProduction);
if (!result.ok) {
  throw new Error(
    `Env tidak valid (${isStrictProduction ? 'produksi' : 'development'}):\n` +
      result.issues.map((issue) => `- ${issue}`).join('\n') +
      '\nLihat .env.example dan docs/DEPLOY-CHECKLIST.md.',
  );
}

export const env: Env = result.env;

/** True bila Supabase sudah dikonfigurasi (selama false → repository mock). */
export const isSupabaseConfigured = Boolean(
  env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

/**
 * Boleh memakai lapisan mock (auth in-memory + repository in-memory) atau tidak.
 *
 * Aturan:
 * - Supabase dikonfigurasi → SELALU Supabase (produksi maupun lokal).
 * - Produksi ketat → TIDAK BOLEH, walau `ALLOW_MOCK=1` (env gagal divalidasi).
 * - Di luar produksi: boleh bila `ALLOW_MOCK=1` (eksplisit) atau Supabase belum
 *   dikonfigurasi (dev/test tanpa kunci tetap berjalan).
 */
export const isMockAllowed: boolean =
  !isStrictProduction && (env.ALLOW_MOCK === '1' || !isSupabaseConfigured);

/** Alias lama — beberapa modul masih memakai nama ini. */
export const isMockAuthAllowed = isMockAllowed;

/**
 * Pastikan lapisan auth yang dipilih sahih. Dipanggil di titik masuk auth supaya
 * deploy produksi tanpa Supabase gagal dengan pesan yang jelas, bukan diam-diam
 * membuat sesi mock.
 */
export function assertAuthMode(): void {
  // Mode campuran tidak masuk akal: Supabase terkonfigurasi tapi mock dipaksa.
  if (isSupabaseConfigured && env.ALLOW_MOCK !== '1') return;
  if (isMockAllowed) return;
  throw new Error(
    'Auth tidak tersedia: Supabase belum dikonfigurasi di produksi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY. Mode mock hanya untuk development/test (ALLOW_MOCK=1).',
  );
}

/** Pastikan lapisan data yang dipilih sahih (mock hanya untuk dev/test). */
export function assertDataMode(): void {
  if (isSupabaseConfigured || isMockAllowed) return;
  throw new Error(
    'Data layer tidak tersedia: Supabase belum dikonfigurasi di produksi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY, atau set ALLOW_MOCK=1 di lingkungan pengembangan.',
  );
}
