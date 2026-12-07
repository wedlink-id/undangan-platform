import { describe, expect, it } from 'vitest';
import { isBlockedSlug, validateSlug } from '@/lib/slug/blocklist';

describe('isBlockedSlug', () => {
  it('menolak slug route platform', () => {
    expect(isBlockedSlug('design')).toBe(true);
    expect(isBlockedSlug('configuration')).toBe(true);
    expect(isBlockedSlug('preview')).toBe(true);
  });

  it('meloloskan slug undangan biasa', () => {
    expect(isBlockedSlug('laras-bima')).toBe(false);
  });
});

describe('validateSlug', () => {
  it('valid untuk slug wajar', () => {
    expect(validateSlug('laras-bima')).toBeNull();
  });

  it('menolak slug terlalu pendek/panjang', () => {
    expect(validateSlug('ab')).not.toBeNull();
    expect(validateSlug('a'.repeat(61))).not.toBeNull();
  });

  it('menolak karakter tidak valid dan tanda hubung di tepi', () => {
    expect(validateSlug('Laras_Bima')).not.toBeNull();
    expect(validateSlug('-laras')).not.toBeNull();
    expect(validateSlug('laras-')).not.toBeNull();
  });

  it('menolak slug sistem dan turunannya', () => {
    expect(validateSlug('admin')).not.toBeNull();
    expect(validateSlug('admin-panel')).not.toBeNull();
  });
});
