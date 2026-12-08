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
