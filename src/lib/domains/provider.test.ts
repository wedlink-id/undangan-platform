import { describe, expect, it, vi } from 'vitest';
import {
  DOMAIN_DISABLED_MESSAGE,
  createMockDomainProvider,
  mapVercelStatus,
  resolveDomainProvider,
} from '@/lib/domains/provider';

describe('adapter DomainProvider (Fase 18)', () => {
  it('nonaktif tanpa token dan project id (tanpa panggilan keluar)', () => {
    const fetchImpl = vi.fn();
    expect(resolveDomainProvider({}, fetchImpl)).toBeNull();
    expect(resolveDomainProvider({ VERCEL_API_TOKEN: 'x' }, fetchImpl)).toBeNull();
    expect(resolveDomainProvider({ VERCEL_PROJECT_ID: 'prj_1' }, fetchImpl)).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(DOMAIN_DISABLED_MESSAGE).toContain('VERCEL_API_TOKEN');
    expect(DOMAIN_DISABLED_MESSAGE).toContain('VERCEL_PROJECT_ID');
  });

  it('memakai adapter Vercel saat kredensial lengkap', async () => {
    const fetchImpl = vi.fn(async () => Response.json({ name: 'undangan.test', verified: false }));
    const provider = resolveDomainProvider(
      { VERCEL_API_TOKEN: 'token-uji', VERCEL_PROJECT_ID: 'prj_1' },
      fetchImpl as unknown as typeof fetch,
    );
    expect(provider?.id).toBe('vercel');
    await provider!.add('undangan-namakami.com');
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.vercel.com/v10/projects/prj_1/domains');
    expect(init.method).toBe('POST');
    expect(String(init.body)).toContain('undangan-namakami.com');
    // Jangan sampai token bocor ke URL.
    expect(url).not.toContain('token-uji');
  });

  it('Vercel: add selalu pending kecuali sudah verified', async () => {
    const fetchImpl = vi.fn(async () => Response.json({ verified: false }));
    const provider = resolveDomainProvider(
      { VERCEL_API_TOKEN: 't', VERCEL_PROJECT_ID: 'p' },
      fetchImpl as unknown as typeof fetch,
    );
    await expect(provider!.add('a.com')).resolves.toEqual({ status: 'pending', error: null });

    const verifiedFetch = vi.fn(async () => Response.json({ verified: true }));
    const verified = resolveDomainProvider(
      { VERCEL_API_TOKEN: 't', VERCEL_PROJECT_ID: 'p' },
      verifiedFetch as unknown as typeof fetch,
    );
    await expect(verified!.add('a.com')).resolves.toEqual({ status: 'active', error: null });
  });

  it('Vercel: check memetakan verified → active dan error → failed', async () => {
    const okFetch = vi.fn(async () => Response.json({ verified: true }));
    const ok = resolveDomainProvider(
      { VERCEL_API_TOKEN: 't', VERCEL_PROJECT_ID: 'p' },
      okFetch as unknown as typeof fetch,
    );
    await expect(ok!.check('a.com')).resolves.toEqual({ status: 'active', error: null });

    const badFetch = vi.fn(async () => Response.json({ error: { message: 'missing TXT' } }));
    const bad = resolveDomainProvider(
      { VERCEL_API_TOKEN: 't', VERCEL_PROJECT_ID: 'p' },
      badFetch as unknown as typeof fetch,
    );
    const result = await bad!.check('a.com');
    expect(result.status).toBe('failed');
    expect(result.error).toContain('missing TXT');
  });

  it('Vercel: 409 saat add dilaporkan sebagai gagal yang jelas', async () => {
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 409 }));
    const provider = resolveDomainProvider(
      { VERCEL_API_TOKEN: 't', VERCEL_PROJECT_ID: 'p' },
      fetchImpl as unknown as typeof fetch,
    );
    const result = await provider!.add('a.com');
    expect(result.status).toBe('failed');
    expect(result.error).toContain('sudah terdaftar');
  });

  it('memetakan payload Vercel ke status internal', () => {
    expect(mapVercelStatus({ verified: true }).status).toBe('active');
    expect(mapVercelStatus({ verified: false }).status).toBe('pending');
    expect(mapVercelStatus({ error: { message: 'x' } }).status).toBe('failed');
  });

  it('mock deterministik: add pending, check active, host "gagal" gagal', async () => {
    const provider = createMockDomainProvider();
    expect(provider.id).toBe('mock');
    await expect(provider.add('undangan-namakami.com')).resolves.toEqual({
      status: 'pending',
      error: null,
    });
    await expect(provider.check('undangan-namakami.com')).resolves.toEqual({
      status: 'active',
      error: null,
    });
    const failed = await provider.check('domain-gagal.test');
    expect(failed.status).toBe('failed');
    await expect(provider.remove('undangan-namakami.com')).resolves.toBeUndefined();
  });

  it('DOMAIN_PROVIDER=mock dipakai tanpa kredensial (untuk tes/e2e)', () => {
    expect(resolveDomainProvider({ DOMAIN_PROVIDER: 'mock' })?.id).toBe('mock');
  });
});
