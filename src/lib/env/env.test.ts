import { describe, expect, it } from 'vitest';
import { parseEnv } from '@/lib/env';

const DEV_BASE = { NEXT_PUBLIC_APP_URL: 'http://localhost:3000' };

function prod(overrides: Record<string, string> = {}) {
  return {
    NEXT_PUBLIC_APP_URL: 'https://undangandigital.id',
    NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
    AUTH_SECRET: 'x'.repeat(48),
    ...overrides,
  };
}

describe('parseEnv', () => {
  it('development tanpa env tambahan tetap valid', () => {
    const result = parseEnv({}, false);
    expect(result.ok).toBe(true);
    expect(result.env.NEXT_PUBLIC_APP_URL).toBe('http://localhost:3000');
  });

  it('produksi lengkap valid dan tidak mewajibkan Resend', () => {
    const result = parseEnv(prod(), true);
    expect(result.ok).toBe(true);
    expect(result.issues).toHaveLength(0);
  });

  it('produksi menolak URL non-https dengan pesan jelas', () => {
    const result = parseEnv(prod({ NEXT_PUBLIC_APP_URL: 'http://undangandigital.id' }), true);
    expect(result.ok).toBe(false);
    expect(result.issues.join(' ')).toContain('NEXT_PUBLIC_APP_URL');
    expect(result.issues.join(' ')).toContain('https');
  });

  it('produksi menolak AUTH_SECRET pendek atau kosong', () => {
    const short = parseEnv(prod({ AUTH_SECRET: 'pendek' }), true);
    expect(short.ok).toBe(false);
    expect(short.issues.join(' ')).toContain('AUTH_SECRET');

    const missing = parseEnv(prod({ AUTH_SECRET: '' }), true);
    expect(missing.ok).toBe(false);
  });

  it('produksi menolak tanpa Supabase', () => {
    const result = parseEnv(
      prod({ NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '' }),
      true,
    );
    expect(result.ok).toBe(false);
    expect(result.issues.join(' ')).toContain('SUPABASE');
  });

  it('RESEND_API_KEY tanpa RESEND_FROM ditolak', () => {
    const result = parseEnv(prod({ RESEND_API_KEY: 're_123' }), true);
    expect(result.ok).toBe(false);
    expect(result.issues.join(' ')).toContain('RESEND_FROM');
  });

  it('URL yang tidak valid dilaporkan sebagai isu schema', () => {
    const result = parseEnv({ NEXT_PUBLIC_APP_URL: 'bukan-url' }, false);
    expect(result.ok).toBe(false);
    expect(result.issues.join(' ')).toContain('NEXT_PUBLIC_APP_URL');
  });

  it('nilai kosong/spasi dianggap tidak diisi', () => {
    const result = parseEnv({ ...DEV_BASE, SENTRY_DSN: '   ' }, false);
    expect(result.ok).toBe(true);
    expect(result.env.SENTRY_DSN).toBeUndefined();
  });

  it('produksi menolak ALLOW_MOCK=1 dengan pesan jelas', () => {
    const result = parseEnv(prod({ ALLOW_MOCK: '1' }), true);
    expect(result.ok).toBe(false);
    expect(result.issues.join(' ')).toContain('ALLOW_MOCK');
  });

  it('produksi menolak tanpa SUPABASE_SERVICE_ROLE_KEY', () => {
    const result = parseEnv(prod({ SUPABASE_SERVICE_ROLE_KEY: '' }), true);
    expect(result.ok).toBe(false);
    expect(result.issues.join(' ')).toContain('SUPABASE_SERVICE_ROLE_KEY');
  });

  it('ALLOW_MOCK_AUTH masih diterima sebagai alias lama', () => {
    const result = parseEnv({ ...DEV_BASE, ALLOW_MOCK_AUTH: '1' }, false);
    expect(result.ok).toBe(true);
    expect(result.env.ALLOW_MOCK).toBe('1');
  });
});
