'use client';

import { useEffect, type RefObject } from 'react';
import { buildPreviewMessage, isPreviewReadyMessage } from '@/lib/preview/message';
import { useDraftStore } from '@/stores/draft-store';

const PREVIEW_DEBOUNCE_MS = 150;

/**
 * Jembatan dashboard → iframe preview.
 * Mengirim snapshot draft lewat postMessage (debounce 150 ms), sehingga iframe
 * ter-update tanpa reload. Snapshot awal dikirim saat iframe siap.
 */
export function usePreviewBridge(
  iframeRef: RefObject<HTMLIFrameElement | null>,
  enabled = true,
): void {
  const draft = useDraftStore((state) => state.draft);

  useEffect(() => {
    if (!enabled) return;

    const post = (): void => {
      const target = iframeRef.current?.contentWindow;
      const current = useDraftStore.getState().draft;
      if (!target || !current) return;
      target.postMessage(
        buildPreviewMessage({
          content: current.content,
          design: current.design,
          themeSlug: current.themeSlug,
          sectionOrder: current.sectionOrder,
          sectionVisible: current.sectionVisible,
        }),
        window.location.origin,
      );
    };

    const onMessage = (event: MessageEvent): void => {
      if (event.origin !== window.location.origin) return;
      if (!isPreviewReadyMessage(event.data)) return;
      post();
    };

    window.addEventListener('message', onMessage);
    const timer = window.setTimeout(post, 400);

    return () => {
      window.removeEventListener('message', onMessage);
      window.clearTimeout(timer);
    };
  }, [enabled, iframeRef]);

  useEffect(() => {
    if (!enabled || !draft) return;
    const timer = window.setTimeout(() => {
      const target = iframeRef.current?.contentWindow;
      if (!target) return;
      target.postMessage(
        buildPreviewMessage({
          content: draft.content,
          design: draft.design,
          themeSlug: draft.themeSlug,
          sectionOrder: draft.sectionOrder,
          sectionVisible: draft.sectionVisible,
        }),
        window.location.origin,
      );
    }, PREVIEW_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [enabled, draft, iframeRef]);
}
