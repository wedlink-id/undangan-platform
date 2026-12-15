'use client';

import { useEffect, useState } from 'react';
import { saveDraftAction } from '@/features/invitations/dashboard-actions';
import { SaveIndicator } from '@/components/editor/SaveIndicator';
import { getTranslator } from '@/lib/i18n';
import { useDraftStore } from '@/stores/draft-store';

const t = getTranslator('id');

/**
 * Bilah bawah panel kerja (docs/15 §1 & §8): nama bagian, tombol Undo/Redo,
 * status simpan, dan tombol Simpan.
 *
 * Undo/redo bekerja pada draft yang sama dengan autosave, sehingga:
 * - setiap perubahan (termasuk hasil undo) menandai draft `dirty` dan autosave
 *   berikutnya menyimpan keadaan terbaru;
 * - saat ada konflik `updated_at` (perangkat lain menyimpan lebih dulu), tombol
 *   undo/redo dinonaktifkan supaya perubahan tidak menimpa versi baru tanpa
 *   pemilik memuatnya lebih dulu;
 * - hasil simpan yang datang terlambat tidak menimpa status draft yang sudah
 *   berubah lagi (dibandingkan lewat `revision`).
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
  const markDirty = useDraftStore((state) => state.markDirty);
  const markConflict = useDraftStore((state) => state.markConflict);
  const past = useDraftStore((state) => state.past);
  const future = useDraftStore((state) => state.future);
  const undo = useDraftStore((state) => state.undo);
  const redo = useDraftStore((state) => state.redo);
  const [busy, setBusy] = useState(false);

  const conflicted = status === 'conflict';

  // Pintasan papan tunjuk: Ctrl/Cmd+Z (undo), Ctrl+Y atau Ctrl/Cmd+Shift+Z (redo).
  // Diabaikan saat fokus berada di kolom isian agar tidak menimpa undo bawaan.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) return;
      const key = event.key.toLowerCase();
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if ((key === 'z' && event.shiftKey) || key === 'y') {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  const saveNow = async (): Promise<void> => {
    const current = useDraftStore.getState();
    if (!current.draft) return;
    const revisionAtSave = current.revision;
    setBusy(true);
    markSaving();
    const result = await saveDraftAction({
      invitationId: current.draft.invitationId,
      content: current.draft.content,
      design: current.draft.design,
      expectedUpdatedAt: current.draft.updatedAt,
    });
    setBusy(false);
    if (result.status === 'saved') {
      // Hanya tandai tersimpan bila draft tidak berubah selama permintaan
      // berjalan. Bila pengguna menekan Undo saat menyimpan, biarkan autosave
      // berikutnya yang menyimpan keadaan terbaru.
      if (useDraftStore.getState().revision === revisionAtSave) {
        markSaved(result.updatedAt);
      } else {
        markDirty();
      }
    } else if (result.status === 'conflict') {
      markConflict(result.current);
    } else {
      markError(result.message);
    }
  };

  const canSave = draftBased && Boolean(draft);

  return (
    <div
      data-testid="save-bar"
      data-section={sectionLabel}
      className={
        'sticky bottom-[5.35rem] z-20 mt-4 rounded-2xl border border-black/5 bg-white/95 px-3 py-2.5 backdrop-blur md:bottom-0 ' +
        (className ?? '')
      }
    >
      {/* Ruang kanan di HP: tombol asisten mengambang di area itu. */}
      <div className="flex flex-wrap items-center justify-between gap-2 pr-[4.25rem] md:pr-0">
        <div className="min-w-0">
          <p className="text-muted text-[0.55rem] tracking-[0.16em] uppercase">
            {t('dash.save.section')}
          </p>
          <p className="truncate text-xs font-semibold">{sectionLabel}</p>
        </div>

        <div className="flex items-center gap-2">
          {canSave ? (
            <>
              <div
                className="flex items-center gap-1"
                role="group"
                aria-label={t('dash.undo.group')}
              >
                <button
                  type="button"
                  onClick={undo}
                  disabled={past.length === 0 || conflicted}
                  data-testid="undo-button"
                  aria-label={t('dash.undo.undo', { count: past.length })}
                  title={t('dash.undo.undoTitle')}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-black/10 bg-white text-sm disabled:opacity-40"
                >
                  <span aria-hidden="true">↶</span>
                </button>
                <button
                  type="button"
                  onClick={redo}
                  disabled={future.length === 0 || conflicted}
                  data-testid="redo-button"
                  aria-label={t('dash.undo.redo', { count: future.length })}
                  title={t('dash.undo.redoTitle')}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-black/10 bg-white text-sm disabled:opacity-40"
                >
                  <span aria-hidden="true">↷</span>
                </button>
              </div>
              <SaveIndicator testId="save-bar-status" />
            </>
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

      {conflicted ? (
        <p
          role="status"
          data-testid="save-bar-conflict"
          className="mt-2 rounded-xl bg-amber-50 px-2 py-1.5 text-[0.68rem] text-amber-900"
        >
          {t('dash.undo.conflict')}
        </p>
      ) : null}
    </div>
  );
}
