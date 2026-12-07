'use client';

import { useState } from 'react';
import { saveDraftAction } from '@/features/invitations/dashboard-actions';
import { SaveIndicator } from '@/components/editor/SaveIndicator';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/card';
import { useDraftStore } from '@/stores/draft-store';

/**
 * Indikator autosave + penanganan konflik sederhana (`updated_at`).
 * - "Muat versi terbaru" → buang draft lokal, pakai versi server.
 * - "Simpan versi saya" → timpa versi server (dengan peringatan).
 */
export function DraftStatusBar({ className }: { className?: string }) {
  const status = useDraftStore((state) => state.status);
  const error = useDraftStore((state) => state.error);
  const conflict = useDraftStore((state) => state.conflict);
  const acceptServerVersion = useDraftStore((state) => state.acceptServerVersion);
  const markSaved = useDraftStore((state) => state.markSaved);
  const markError = useDraftStore((state) => state.markError);
  const [overwriting, setOverwriting] = useState(false);

  const overwrite = async (): Promise<void> => {
    const draft = useDraftStore.getState().draft;
    if (!draft) return;
    setOverwriting(true);
    const result = await saveDraftAction({
      invitationId: draft.invitationId,
      content: draft.content,
      design: draft.design,
      expectedUpdatedAt: null,
    });
    setOverwriting(false);
    if (result.status === 'saved') markSaved(result.updatedAt);
    else if (result.status === 'error') markError(result.message);
  };

  if (status === 'conflict' && conflict) {
    return (
      <Alert tone="error" className={className}>
        <p className="font-semibold">Undangan ini baru saja diubah di tab/perangkat lain.</p>
        <p className="mt-1 text-xs">
          Versi server diperbarui{' '}
          {new Date(conflict.updatedAt).toLocaleString('id-ID', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })}
          . Pilih versi yang ingin dipakai.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => acceptServerVersion(conflict)}>
            Muat versi terbaru
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void overwrite()}
            disabled={overwriting}
          >
            {overwriting ? 'Menyimpan…' : 'Simpan versi saya'}
          </Button>
        </div>
      </Alert>
    );
  }

  if (status === 'error') {
    return (
      <Alert tone="error" className={className}>
        {error ?? 'Gagal menyimpan. Periksa koneksi lalu coba lagi.'}
      </Alert>
    );
  }

  return (
    <div className={className}>
      <SaveIndicator />
    </div>
  );
}
