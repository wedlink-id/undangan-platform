'use client';

import { useEffect, useRef } from 'react';
import { saveDraftAction } from '@/features/invitations/dashboard-actions';
import { useDraftStore } from '@/stores/draft-store';

/**
 * Autosave draft (debounce default 1200 ms).
 * - Berlangganan store (bukan effect per-render) sehingga setiap edit
 *   menunda simpanan berikutnya dan tidak ada perubahan yang hilang.
 * - Menyimpan konten + desain sekaligus lewat server action.
 * - Konflik `updated_at` dilaporkan ke store supaya UI menawarkan muat versi
 *   terbaru (docs/09 Fase 5).
 */
export function useAutosave(enabled = true, delayMs = 1200): void {
  const savedRevision = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    let timer: number | undefined;
    let stopped = false;

    const flush = async (): Promise<void> => {
      const before = useDraftStore.getState();
      if (!before.draft) return;
      if (before.revision <= savedRevision.current) return;
      if (before.status === 'saving' || before.status === 'conflict') return;

      const revision = before.revision;
      before.markSaving();
      const result = await saveDraftAction({
        invitationId: before.draft.invitationId,
        content: before.draft.content,
        design: before.draft.design,
        expectedUpdatedAt: before.draft.updatedAt,
      });
      if (stopped) return;

      const after = useDraftStore.getState();
      if (result.status === 'saved') {
        savedRevision.current = Math.max(savedRevision.current, revision);
        after.markSaved(result.updatedAt);
        if (after.revision > revision) {
          after.markDirty();
          window.clearTimeout(timer);
          timer = window.setTimeout(() => void flush(), delayMs);
        }
      } else if (result.status === 'conflict') {
        after.markConflict(result.current);
      } else {
        after.markError(result.message);
      }
    };

    const unsubscribe = useDraftStore.subscribe((state, previous) => {
      if (!state.draft || state.revision === previous.revision) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void flush(), delayMs);
    });

    return () => {
      stopped = true;
      unsubscribe();
      window.clearTimeout(timer);
    };
  }, [enabled, delayMs]);
}
