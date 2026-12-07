'use client';

import { useEffect, type ReactNode } from 'react';
import type { InvitationDTO } from '@/types/dto';
import { useDraftStore } from '@/stores/draft-store';
import { useAutosave } from '@/components/editor/use-autosave';

/**
 * Menyiapkan draft store dari data server undangan, lalu menyalakan autosave.
 * `invitation.updatedAt` dipakai sebagai versi awal (deteksi konflik).
 */
export function DraftProvider({
  invitation,
  children,
}: {
  invitation: InvitationDTO;
  children: ReactNode;
}) {
  const init = useDraftStore((state) => state.init);

  useEffect(() => {
    // Server action / refresh RSC bisa mengirim objek invitation baru. Jangan
    // reset draft lokal bila masih sama versinya atau sedang ada editan aktif.
    const current = useDraftStore.getState().draft;
    if (current?.invitationId === invitation.id) {
      if (current.updatedAt === invitation.updatedAt) return;
      const { status } = useDraftStore.getState();
      if (status === 'dirty' || status === 'saving') return;
    }

    init({
      invitationId: invitation.id,
      slug: invitation.slug,
      content: invitation.content,
      design: invitation.design,
      themeSlug: invitation.themeSlug,
      sectionOrder: invitation.sectionOrder,
      sectionVisible: invitation.sectionVisible,
      updatedAt: invitation.updatedAt,
    });
  }, [invitation, init]);

  useAutosave(true, 1200);

  return <>{children}</>;
}
