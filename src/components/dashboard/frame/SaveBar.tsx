'use client';

import { useState } from 'react';
import { saveDraftAction } from '@/features/invitations/dashboard-actions';
import { SaveIndicator } from '@/components/editor/SaveIndicator';
import { getTranslator } from '@/lib/i18n';
import { useDraftStore } from '@/stores/draft-store';

const t = getTranslator('id');

/**
 * Bilah bawah panel kerja (docs/15 §1): nama bagian + tombol Simpan + status.
 * Untuk panel berbasis draft (tampilan/konten/galeri) tombol ini memaksa simpan
 * segera; untuk panel lain yang menyimpan per aksi, statusnya jujur ditulis
 * "tersimpan otomatis" dan tombolnya tidak dipalsukan.
 */
export function SaveBar({
  sectionLabel,
  draftBased,
  className,
}: {
  sectionLabel: string;
  draftBased: boolean;
  className?: string;
}) {
  const draft = useDraftStore((state) => state.draft);
  const status = useDraftStore((state) => state.status);
  const markSaving = useDraftStore((state) => state.markSaving);
  const markSaved = useDraftStore((state) => state.markSaved);
  const markError = useDraftStore((state) => state.markError);
  const [busy, setBusy] = useState(false);

  const saveNow = async (): Promise<void> => {
    const current = useDraftStore.getState();
    if (!current.draft) return;
    setBusy(true);
    markSaving();
    const result = await saveDraftAction({
      invitationId: current.draft.invitationId,
      content: current.draft.content,
      design: current.draft.design,
      expectedUpdatedAt: current.draft.updatedAt,
    });
    setBusy(false);
    if (result.status === 'saved') markSaved(result.updatedAt);
    else if (result.status === 'error') markError(result.message);
    else if (result.status === 'conflict') markError('Ada perubahan dari perangkat lain.');
  };

  const canSave = draftBased && Boolean(draft);

  return (
    <div
      data-testid="save-bar"
      data-section={sectionLabel}
      className={
        'sticky bottom-[5.35rem] z-20 mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/5 bg-white/95 px-3 py-2.5 backdrop-blur md:bottom-0 ' +
        (className ?? '')
      }
    >
      <div className="min-w-0">
        <p className="text-muted text-[0.55rem] tracking-[0.16em] uppercase">
          {t('dash.save.section')}
        </p>
        <p className="truncate text-xs font-semibold">{sectionLabel}</p>
      </div>

      <div className="flex items-center gap-2">
        {canSave ? (
          <SaveIndicator testId="save-bar-status" />
        ) : (
          <p className="text-muted text-[0.68rem]">{t('dash.save.auto')}</p>
        )}
        <button
          type="button"
          data-testid="save-bar-save"
          onClick={() => void saveNow()}
          disabled={!canSave || busy || status === 'saving'}
          className="inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3.5 text-xs font-semibold text-white disabled:opacity-50"
        >
          {busy || status === 'saving' ? t('dash.save.saving') : t('dash.save.save')}
        </button>
      </div>
    </div>
  );
}
