import { beforeEach, describe, expect, it } from 'vitest';
import { HISTORY_LIMIT, useDraftStore, type DraftSnapshot } from '@/stores/draft-store';
import type { InvitationContent } from '@/types/section-data';

function snapshot(): DraftSnapshot {
  return {
    invitationId: '11111111-1111-4111-8111-111111111111',
    slug: 'uji',
    content: { couple: {} } as unknown as InvitationContent,
    design: { colors: {} },
    themeSlug: 'rose-garden',
    sectionOrder: ['cover'],
    sectionVisible: { cover: true },
    updatedAt: '2026-12-15T00:00:00.000Z',
  };
}

describe('draft store: undo/redo', () => {
  beforeEach(() => {
    useDraftStore.getState().reset();
    useDraftStore.getState().init(snapshot());
  });

  it('membatalkan dan mengulang perubahan konten', () => {
    const store = useDraftStore.getState();
    store.patchContent((content) => ({ ...content, note: 'satu' }) as InvitationContent);
    store.patchContent((content) => ({ ...content, note: 'dua' }) as InvitationContent);
    expect(useDraftStore.getState().past).toHaveLength(2);

    useDraftStore.getState().undo();
    expect((useDraftStore.getState().draft?.content as { note?: string }).note).toBe('satu');
    useDraftStore.getState().undo();
    expect((useDraftStore.getState().draft?.content as { note?: string }).note).toBeUndefined();
    expect(useDraftStore.getState().past).toHaveLength(0);

    useDraftStore.getState().redo();
    expect((useDraftStore.getState().draft?.content as { note?: string }).note).toBe('satu');
  });

  it('menghapus riwayat redo saat ada perubahan baru', () => {
    const store = useDraftStore.getState();
    store.patchContent((content) => ({ ...content, note: 'a' }) as InvitationContent);
    store.undo();
    expect(useDraftStore.getState().future).toHaveLength(1);
    useDraftStore.getState().setTheme('minimal-mono');
    expect(useDraftStore.getState().future).toHaveLength(0);
  });

  it('menyimpan minimal 20 langkah dan memotong di batas', () => {
    for (let index = 0; index < HISTORY_LIMIT + 5; index += 1) {
      useDraftStore
        .getState()
        .patchContent((content) => ({ ...content, step: index }) as InvitationContent);
    }
    expect(useDraftStore.getState().past.length).toBe(HISTORY_LIMIT);
    expect(HISTORY_LIMIT).toBeGreaterThanOrEqual(20);
  });

  it('perubahan desain, tema, dan urutan section ikut tercatat', () => {
    const store = useDraftStore.getState();
    store.setDesign((design) => ({ ...design, motion: 'low' }));
    store.setTheme('minimal-mono');
    store.setSections({ sectionOrder: ['cover', 'acara'], sectionVisible: { cover: false } });

    expect(useDraftStore.getState().past).toHaveLength(3);
    useDraftStore.getState().undo();
    expect(useDraftStore.getState().draft?.sectionOrder).toEqual(['cover']);
    useDraftStore.getState().undo();
    expect(useDraftStore.getState().draft?.themeSlug).toBe('rose-garden');
    useDraftStore.getState().undo();
    expect(useDraftStore.getState().draft?.design.motion).toBeUndefined();
  });

  it('tidak mencatat tema yang sama, dan reset membersihkan riwayat', () => {
    useDraftStore.getState().setTheme('rose-garden');
    expect(useDraftStore.getState().past).toHaveLength(0);
    useDraftStore.getState().undo();
    expect(useDraftStore.getState().draft).not.toBeNull();

    useDraftStore.getState().reset();
    expect(useDraftStore.getState().draft).toBeNull();
    expect(useDraftStore.getState().past).toEqual([]);
    expect(useDraftStore.getState().future).toEqual([]);
  });
});
