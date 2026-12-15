import { describe, expect, it } from 'vitest';
import { contentSchema } from '@/lib/zod-schemas/content';
import { MOCK_RAW_CONTENT_A } from '@/lib/repositories/mock/data';
import {
  preparationProgress,
  preparationSteps,
  saveStatusLabel,
  statusBanner,
  trialDaysLeft,
} from '@/lib/invitations/draft';
import type { InvitationDTO } from '@/types/dto';

const content = contentSchema.parse(MOCK_RAW_CONTENT_A);

function invitation(overrides: Partial<InvitationDTO> = {}): InvitationDTO {
  return {
    id: '55555555-5555-4555-8555-555555555555',
    ownerId: '33333333-3333-4333-8333-333333333333',
    slug: 'laras-bima',
    themeSlug: 'minimal-mono',
    plan: 'premium',
    status: 'trial',
    lang: 'id',
    content,
    design: {},
    sectionOrder: ['cover'],
    sectionVisible: {},
    music: {},
    isIndexable: false,
    isPrivate: false,
    customDomain: null,
    domainStatus: 'none',
    domainCheckedAt: null,
    domainError: null,
    trialEndsAt: '2027-01-01T00:00:00.000Z',
    activatedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    ...overrides,
  };
}

describe('persiapan undangan', () => {
  it('menghitung 3 langkah dari konten nyata', () => {
    const progress = preparationProgress(content);
    expect(progress.total).toBe(3);
    expect(progress.done).toBe(3);
    expect(progress.percent).toBe(100);
  });

  it('menandai langkah yang belum lengkap', () => {
    const empty = contentSchema.parse({});
    const progress = preparationProgress(empty);
    expect(progress.done).toBe(0);
    expect(progress.percent).toBe(0);
    expect(preparationSteps(empty).map((step) => step.done)).toEqual([false, false, false]);
  });

  it('acara tanpa tanggal dianggap belum selesai', () => {
    const partial = contentSchema.parse({
      couple: { bride: { name: 'Laras' }, groom: { name: 'Bima' } },
      events: [{ key: 'akad', title: 'Akad', date: '', venue: 'Bandung' }],
    });
    expect(preparationProgress(partial).done).toBe(1);
  });
});

describe('status trial', () => {
  it('menghitung sisa hari dibulatkan ke atas', () => {
    const now = new Date('2026-01-01T00:00:00.000Z');
    expect(trialDaysLeft('2026-01-04T00:00:00.000Z', now)).toBe(3);
    expect(trialDaysLeft('2026-01-01T00:00:00.000Z', now)).toBe(0);
    expect(trialDaysLeft(null, now)).toBeNull();
    expect(trialDaysLeft('bukan-tanggal', now)).toBeNull();
  });

  it('banner trial menampilkan sisa hari dan tombol aktifkan', () => {
    const banner = statusBanner(invitation(), new Date('2026-12-30T00:00:00.000Z'));
    expect(banner.kind).toBe('trial');
    expect(banner.title).toContain('2 hari');
    expect(banner.actionLabel).toBe('Aktifkan');
  });

  it('undangan aktif tidak menampilkan tombol aktifkan', () => {
    const banner = statusBanner(invitation({ status: 'active' }));
    expect(banner.kind).toBe('active');
    expect(banner.actionLabel).toBeNull();
  });

  it('draf menampilkan ajakan aktivasi', () => {
    const banner = statusBanner(invitation({ status: 'draft', trialEndsAt: null }));
    expect(banner.kind).toBe('draft');
    expect(banner.actionLabel).toBe('Aktifkan');
  });
});

describe('label autosave', () => {
  it('memakai teks Indonesia sesuai docs', () => {
    expect(saveStatusLabel('saving')).toBe('Menyimpan…');
    expect(saveStatusLabel('saved')).toBe('Tersimpan');
    expect(saveStatusLabel('error')).toBe('Gagal menyimpan');
    expect(saveStatusLabel('conflict')).toBe('Versi berubah');
    expect(saveStatusLabel('idle')).toBe('');
  });
});
