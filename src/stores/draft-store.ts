'use client';

import { create } from 'zustand';
import type { InvitationDesign, InvitationDTO } from '@/types/dto';
import type { InvitationContent } from '@/types/section-data';
import type { SaveStatus } from '@/lib/invitations/draft';

/**
 * Draft editor undangan (Zustand).
 * Sumber kebenaran saat mengedit = store ini; server hanya menerima hasil
 * autosave. `revision` naik setiap perubahan sehingga hook autosave dapat
 * mendeduplikasi simpanan dan preview tahu kapan harus mengirim postMessage.
 */
export interface DraftSnapshot {
  invitationId: string;
  slug: string;
  content: InvitationContent;
  design: InvitationDesign;
  themeSlug: string;
  sectionOrder: string[];
  sectionVisible: Record<string, boolean>;
  updatedAt: string;
}

/** Batas riwayat undo/redo (Fase 13C: minimal 20 langkah). */
export const HISTORY_LIMIT = 30;

interface DraftState {
  draft: DraftSnapshot | null;
  revision: number;
  status: SaveStatus;
  error: string | null;
  /** Versi server terbaru saat terjadi konflik (untuk tombol "Muat versi terbaru"). */
  conflict: InvitationDTO | null;
  /** Riwayat draft sebelum perubahan (terbaru di akhir). */
  past: DraftSnapshot[];
  future: DraftSnapshot[];
  init: (snapshot: DraftSnapshot) => void;
  patchContent: (mutate: (current: InvitationContent) => InvitationContent) => void;
  setDesign: (mutate: (current: InvitationDesign) => InvitationDesign) => void;
  setTheme: (themeSlug: string) => void;
  setSections: (sections: {
    sectionOrder: string[];
    sectionVisible: Record<string, boolean>;
  }) => void;
  markDirty: () => void;
  markSaving: () => void;
  markSaved: (updatedAt: string) => void;
  markError: (message: string) => void;
  markConflict: (current: InvitationDTO) => void;
  acceptServerVersion: (invitation: InvitationDTO) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
}

const EMPTY: Pick<
  DraftState,
  'draft' | 'revision' | 'status' | 'error' | 'conflict' | 'past' | 'future'
> = {
  draft: null,
  revision: 0,
  status: 'idle',
  error: null,
  conflict: null,
  past: [],
  future: [],
};

/** Push draft lama ke riwayat, potong agar tidak tumbuh tanpa batas. */
function pushHistory(past: DraftSnapshot[], draft: DraftSnapshot): DraftSnapshot[] {
  const next = [...past, structuredClone(draft)];
  return next.length > HISTORY_LIMIT ? next.slice(next.length - HISTORY_LIMIT) : next;
}

export const useDraftStore = create<DraftState>((set) => ({
  ...EMPTY,

  init: (snapshot) => set({ ...EMPTY, draft: snapshot }),

  patchContent: (mutate) =>
    set((state) => {
      if (!state.draft) return state;
      const nextContent = mutate(structuredClone(state.draft.content));
      return {
        draft: { ...state.draft, content: nextContent },
        past: pushHistory(state.past, state.draft),
        future: [],
        revision: state.revision + 1,
        status: 'dirty',
        error: null,
      };
    }),

  setDesign: (mutate) =>
    set((state) => {
      if (!state.draft) return state;
      const nextDesign = mutate(structuredClone(state.draft.design));
      return {
        draft: { ...state.draft, design: nextDesign },
        past: pushHistory(state.past, state.draft),
        future: [],
        revision: state.revision + 1,
        status: 'dirty',
        error: null,
      };
    }),

  setTheme: (themeSlug) =>
    set((state) => {
      if (!state.draft || state.draft.themeSlug === themeSlug) return state;
      return {
        draft: { ...state.draft, themeSlug },
        past: pushHistory(state.past, state.draft),
        future: [],
        revision: state.revision + 1,
        status: 'dirty',
      };
    }),

  setSections: (sections) =>
    set((state) => {
      if (!state.draft) return state;
      return {
        draft: { ...state.draft, ...sections },
        past: pushHistory(state.past, state.draft),
        future: [],
        revision: state.revision + 1,
        status: 'dirty',
      };
    }),

  markDirty: () => set({ status: 'dirty' }),
  markSaving: () => set({ status: 'saving', error: null }),
  markSaved: (updatedAt) =>
    set((state) =>
      state.draft ? { draft: { ...state.draft, updatedAt }, status: 'saved', error: null } : state,
    ),
  markError: (message) => set({ status: 'error', error: message }),
  markConflict: (current) => set({ status: 'conflict', conflict: current }),
  acceptServerVersion: (invitation) =>
    set((state) => {
      if (!state.draft) return state;
      return {
        draft: {
          ...state.draft,
          content: invitation.content,
          design: invitation.design,
          themeSlug: invitation.themeSlug,
          sectionOrder: invitation.sectionOrder,
          sectionVisible: invitation.sectionVisible,
          updatedAt: invitation.updatedAt,
        },
        past: [],
        future: [],
        revision: state.revision + 1,
        status: 'idle',
        error: null,
        conflict: null,
      };
    }),

  undo: () =>
    set((state) => {
      if (!state.draft || state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1]!;
      return {
        draft: previous,
        past: state.past.slice(0, -1),
        future: [structuredClone(state.draft), ...state.future].slice(0, HISTORY_LIMIT),
        revision: state.revision + 1,
        status: 'dirty',
        error: null,
      };
    }),

  redo: () =>
    set((state) => {
      if (!state.draft || state.future.length === 0) return state;
      const next = state.future[0]!;
      return {
        draft: next,
        past: pushHistory(state.past, state.draft),
        future: state.future.slice(1),
        revision: state.revision + 1,
        status: 'dirty',
        error: null,
      };
    }),

  reset: () => set({ ...EMPTY }),
}));
