'use client';

import { useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { usePreviewBridge } from '@/components/editor/use-preview-bridge';

type Device = 'phone' | 'laptop';

export interface PreviewPanelProps {
  invitationId: string;
  /** Tinggi bingkai di desktop. */
  height?: number;
  className?: string;
  onClose?: () => void;
}

/**
 * Bingkai pratinjau hidup (iframe ke /preview/[inv]).
 * Iframe sengaja dipakai agar token CSS tema (yang menimpa variabel global)
 * tidak bocor ke dashboard, dan agar preview dapat menerima postMessage.
 */
export function PreviewPanel({
  invitationId,
  height = 620,
  className,
  onClose,
}: PreviewPanelProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [device, setDevice] = useState<Device>('phone');
  const [nonce, setNonce] = useState(0);

  usePreviewBridge(iframeRef, true);

  return (
    <section
      data-testid="preview-panel"
      aria-label="Pratinjau undangan"
      className={cn('bg-surface rounded-card border border-black/5 p-3 shadow-sm', className)}
    >
      <div className="flex items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          <h2 className="text-xs font-semibold tracking-wide uppercase">Pratinjau langsung</h2>
        </div>

        <div className="flex items-center gap-1">
          <div
            className="flex rounded-full bg-black/[0.05] p-0.5"
            role="group"
            aria-label="Mode tampilan"
          >
            <button
              type="button"
              aria-pressed={device === 'phone'}
              onClick={() => setDevice('phone')}
              data-testid="preview-device-phone"
              className={cn(
                'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 text-[0.7rem] font-medium transition-colors',
                device === 'phone' ? 'text-ink bg-white shadow-sm' : 'text-muted',
              )}
            >
              HP
            </button>
            <button
              type="button"
              aria-pressed={device === 'laptop'}
              onClick={() => setDevice('laptop')}
              data-testid="preview-device-laptop"
              className={cn(
                'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 text-[0.7rem] font-medium transition-colors',
                device === 'laptop' ? 'text-ink bg-white shadow-sm' : 'text-muted',
              )}
            >
              Laptop
            </button>
          </div>

          <button
            type="button"
            aria-label="Muat ulang pratinjau"
            onClick={() => setNonce((value) => value + 1)}
            className="text-muted grid size-11 place-items-center rounded-full hover:bg-black/5"
          >
            ↻
          </button>
          {onClose ? (
            <button
              type="button"
              aria-label="Tutup pratinjau"
              onClick={onClose}
              className="text-muted grid h-7 w-7 place-items-center rounded-full hover:bg-black/5 md:hidden"
            >
              ✕
            </button>
          ) : null}
        </div>
      </div>

      <div
        data-testid="preview-viewport"
        data-device={device}
        className={cn(
          'mx-auto overflow-hidden rounded-[1.5rem] border border-black/10 bg-black shadow-inner',
          device === 'phone' ? 'w-full max-w-[380px]' : 'w-full max-w-[640px] rounded-xl',
        )}
        style={{ height }}
      >
        <iframe
          key={nonce}
          ref={iframeRef}
          data-testid="preview-frame"
          title="Pratinjau undangan"
          src={`/preview/${invitationId}`}
          className="h-full w-full border-0 bg-white"
          sandbox="allow-scripts allow-same-origin allow-popups"
        />
      </div>

      <p className="text-muted pt-2 text-center text-[0.65rem]">
        Pratinjau memakai data draft — tidak dihitung sebagai kunjungan tamu.
      </p>
    </section>
  );
}
