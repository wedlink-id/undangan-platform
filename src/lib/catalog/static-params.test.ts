import { afterEach, describe, expect, it, vi } from 'vitest';
import { publishedThemeSlugs } from '@/lib/catalog/static-params';
import { createMockRepositories } from '@/lib/repositories/mock';
import { setRepositoriesForTesting } from '@/lib/repositories';
import type { Repositories } from '@/lib/repositories/types';

function repositoriesWith(listPublished: () => Promise<{ slug: string }[]>): Repositories {
  const base = createMockRepositories();
  return {
    ...base,
    themes: {
      ...base.themes,
      listPublished: listPublished as unknown as Repositories['themes']['listPublished'],
    },
  };
}

describe('publishedThemeSlugs', () => {
  afterEach(() => {
    setRepositoriesForTesting(null);
    vi.restoreAllMocks();
  });

  it('mengembalikan slug semua tema terbit', async () => {
    setRepositoriesForTesting(
      repositoriesWith(async () => [{ slug: 'rose-garden' }, { slug: 'islami-geometric' }]),
    );

    await expect(publishedThemeSlugs()).resolves.toEqual(['rose-garden', 'islami-geometric']);
  });

  it('mengembalikan daftar kosong (bukan melempar) saat database tidak terjangkau', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    setRepositoriesForTesting(
      repositoriesWith(async () => {
        throw new TypeError('fetch failed');
      }),
    );

    await expect(publishedThemeSlugs()).resolves.toEqual([]);
    // Kegagalan tetap tercatat di log build, bukan ditelan diam-diam.
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('dirender dinamis'), 'fetch failed');
  });
});
