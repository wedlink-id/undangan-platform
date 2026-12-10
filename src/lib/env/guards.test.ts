import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Aturan "mock dilarang di produksi" dan "rahasia wajib ada" diuji lewat modul
 * murni (`parseEnv`) supaya tidak bergantung pada `process.env` saat import.
 */
describe('produksi tanpa mock', () => {
  const base = {
    NEXT_PUBLIC_APP_URL: 'https://contoh.id',
    NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon',
    SUPABASE_SERVICE_ROLE_KEY: 'service',
    AUTH_SECRET: 'x'.repeat(48),
  };

  it('menolak ALLOW_MOCK=1 walaupun Supabase terisi', async () => {
    const { parseEnv } = await import('@/lib/env');
    const result = parseEnv({ ...base, ALLOW_MOCK: '1' }, true);
    expect(result.ok).toBe(false);
    expect(result.issues.join(' ')).toMatch(/ALLOW_MOCK/);
  });

  it('menolak AUTH_SECRET kurang dari 32 karakter', async () => {
    const { parseEnv } = await import('@/lib/env');
    const result = parseEnv({ ...base, AUTH_SECRET: 'pendek' }, true);
    expect(result.ok).toBe(false);
    expect(result.issues.join(' ')).toMatch(/AUTH_SECRET/);
  });

  it('menolak AUTH_SECRET kosong di produksi', async () => {
    const { parseEnv } = await import('@/lib/env');
    const result = parseEnv({ ...base, AUTH_SECRET: '' }, true);
    expect(result.ok).toBe(false);
    expect(result.issues.join(' ')).toMatch(/AUTH_SECRET/);
  });

  it('menerima konfigurasi produksi lengkap', async () => {
    const { parseEnv } = await import('@/lib/env');
    const result = parseEnv(base, true);
    expect(result.ok).toBe(true);
  });
});

describe('token sesi mock tidak punya rahasia hardcoded', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('dev tanpa AUTH_SECRET tetap menandatangani, tapi dengan rahasia acak', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('AUTH_SECRET', '');

    const first = await import('@/lib/auth/token');
    const token = first.createSessionToken('user-1');
    expect(first.verifySessionToken(token)).toBe('user-1');

    // Rahasia berbeda per proses: modul baru akan menolak token modul lama.
    vi.resetModules();
    const second = await import('@/lib/auth/token');
    expect(second.verifySessionToken(token)).toBeNull();
  });

  it('produksi tanpa AUTH_SECRET melempar error jelas saat menandatangani', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('AUTH_SECRET', '');
    vi.resetModules();

    const mod = await import('@/lib/auth/token');
    expect(() => mod.createSessionToken('user-1')).toThrow(/AUTH_SECRET/);
  });
});
