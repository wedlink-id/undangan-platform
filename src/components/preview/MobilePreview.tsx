'use client';

import { useState } from 'react';
import { PreviewPanel } from '@/components/preview/PreviewPanel';
import { Button } from '@/components/ui/button';
import { SaveIndicator } from '@/components/editor/SaveIndicator';

/** Tombol "Lihat pratinjau" untuk mobile: membuka panel pratinjau layar penuh. */
export function MobilePreview({ invitationId }: { invitationId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        data-testid="open-mobile-preview"
        className="xl:hidden"
      >
        Lihat pratinjau
      </Button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[#1b1418]/95 p-3 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau undangan"
          data-testid="mobile-preview-overlay"
        >
          <div className="flex items-center justify-between pb-2 text-white">
            <p className="text-xs font-semibold tracking-[0.2em] uppercase">Pratinjau</p>
            <div className="flex items-center gap-3">
              <SaveIndicator className="text-white/80" />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            <PreviewPanel invitationId={invitationId} height={620} onClose={() => setOpen(false)} />
          </div>
        </div>
      ) : null}
    </>
  );
}
