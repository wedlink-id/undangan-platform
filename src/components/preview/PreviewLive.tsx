'use client';

import { useEffect, useRef, useState } from 'react';
import { ThemeRenderer } from '@/themes/_core/ThemeRenderer';
import { PREVIEW_READY, parsePreviewMessage } from '@/lib/preview/message';
import type { PublicInvitationDTO } from '@/types/dto';

/**
 * Penerima pratinjau hidup. Hanya menerima postMessage dari origin yang sama
 * dan payload yang lolos Zod; update di-debounce 150 ms tanpa reload iframe.
 */
export function PreviewLive({ initial }: { initial: PublicInvitationDTO }) {
  const [view, setView] = useState<PublicInvitationDTO>(initial);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const onMessage = (event: MessageEvent): void => {
      const message = parsePreviewMessage(event.data, event.origin, window.location.origin);
      if (!message) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setView((previous) => ({
          ...previous,
          content: message.content,
          design: message.design ?? previous.design,
          themeSlug: message.themeSlug ?? previous.themeSlug,
          sectionOrder: message.sectionOrder ?? previous.sectionOrder,
          sectionVisible: message.sectionVisible ?? previous.sectionVisible,
        }));
      }, 150);
    };

    window.addEventListener('message', onMessage);
    // Beri tahu dashboard bahwa iframe siap menerima snapshot awal.
    window.parent.postMessage({ type: PREVIEW_READY }, window.location.origin);

    return () => {
      window.removeEventListener('message', onMessage);
      window.clearTimeout(timer.current);
    };
  }, []);

  return (
    <div data-testid="preview-live" data-slug={view.slug}>
      <ThemeRenderer invitation={view} isPreview />
    </div>
  );
}
