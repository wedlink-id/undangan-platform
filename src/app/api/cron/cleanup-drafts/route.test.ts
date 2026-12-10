import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/cron/cleanup-drafts/route';
import { createMockRepositories } from '@/lib/repositories/mock';
import { setRepositoriesForTesting } from '@/lib/repositories';
import type { Repositories, StaleDraftPurgeResult } from '@/lib/repositories/types';

const SECRET = 'rahasia-cron-uji';

function request(authorization?: string): NextRequest {
  return new NextRequest('http://localhost:3000/api/cron/cleanup-drafts', {
    headers: authorization ? { authorization } : {},
  });
}

function repositoriesWith(purge: () => Promise<StaleDraftPurgeResult>): Repositories {
  const base = createMockRepositories();
  return { ...base, invitations: { ...base.invitations, purgeStaleDrafts: purge } };
}

describe('GET /api/cron/cleanup-drafts', () => {
  beforeEach(() => {
    process.env.CRON_SECRET = SECRET;
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    delete process.env.CRON_SECRET;
    setRepositoriesForTesting(null);
    vi.restoreAllMocks();
  });

  it('menolak tanpa header Authorization', async () => {
    const purge = vi.fn(async () => ({ deleted: 0, slugs: [] }));
    setRepositoriesForTesting(repositoriesWith(purge));

    const response = await GET(request());
    expect(response.status).toBe(401);
    expect(purge).not.toHaveBeenCalled();
  });

  it('menolak token yang salah tanpa menjalankan penghapusan', async () => {
    const purge = vi.fn(async () => ({ deleted: 0, slugs: [] }));
    setRepositoriesForTesting(repositoriesWith(purge));

    const response = await GET(request('Bearer salah'));
    expect(response.status).toBe(401);
    expect(purge).not.toHaveBeenCalled();
  });

  it('menolak semua permintaan bila CRON_SECRET belum diisi (fail-closed)', async () => {
    delete process.env.CRON_SECRET;
    const purge = vi.fn(async () => ({ deleted: 0, slugs: [] }));
    setRepositoriesForTesting(repositoriesWith(purge));

    const response = await GET(request('Bearer apa-saja'));
    expect(response.status).toBe(401);
    expect(purge).not.toHaveBeenCalled();
  });

  it('menghapus dengan batas 7 hari dan mengembalikan jumlahnya', async () => {
    const purge = vi.fn(async () => ({ deleted: 2, slugs: ['draf-satu', 'draf-dua'] }));
    setRepositoriesForTesting(repositoriesWith(purge));

    const response = await GET(request(`Bearer ${SECRET}`));
    const body = (await response.json()) as { ok: boolean; deleted: number; before: string };

    expect(response.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.deleted).toBe(2);

    // Batas yang dikirim ≈ 7 hari yang lalu.
    const deltaDays = (Date.now() - new Date(body.before).getTime()) / 86_400_000;
    expect(deltaDays).toBeGreaterThan(6.9);
    expect(deltaDays).toBeLessThan(7.1);
    expect(console.info).toHaveBeenCalled();
  });

  it('mengembalikan 500 dan mencatat error bila repository gagal', async () => {
    setRepositoriesForTesting(
      repositoriesWith(async () => {
        throw new Error('database mati');
      }),
    );

    const response = await GET(request(`Bearer ${SECRET}`));
    expect(response.status).toBe(500);
    expect(console.error).toHaveBeenCalled();
  });
});
