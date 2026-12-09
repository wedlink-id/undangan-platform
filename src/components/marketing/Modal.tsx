'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  testId?: string;
}

/**
 * Dialog ringan tanpa library: fokus pindah ke panel saat dibuka, Esc menutup,
 * klik latar menutup, dan scroll halaman dikunci selama terbuka.
 */
export function Modal({ open, onClose, title, description, children, testId }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    panel.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      if (opener.current instanceof HTMLElement) opener.current.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const content = (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 p-3 sm:items-center">
      <button
        type="button"
        aria-label={t('common.close')}
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default"
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${testId ?? 'modal'}-title`}
        tabIndex={-1}
        data-testid={testId}
        className="relative max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-[26px] border border-black/5 bg-white p-4 shadow-2xl outline-none sm:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={`${testId ?? 'modal'}-title`} className="font-display text-lg">
              {title}
            </h2>
            {description ? <p className="text-muted mt-0.5 text-xs">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid={testId ? `${testId}-close` : undefined}
            className="inline-flex min-h-11 items-center rounded-full border border-black/10 px-3 text-xs font-medium"
          >
            {t('common.close')}
          </button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );

  // Portal ke body: elemen `fixed` di dalam header ber-backdrop-blur akan
  // terkurung oleh containing block header (dialog terpotong di layar HP).
  return typeof document === 'undefined' ? content : createPortal(content, document.body);
}
