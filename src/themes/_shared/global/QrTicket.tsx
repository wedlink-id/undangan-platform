'use client';

import { useEffect, useState } from 'react';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';

export interface QrTicketProps {
  /** Isi QR: identitas undangan + kode tamu. */
  value: string;
  guestName: string;
  code: string;
  className?: string;
}

/**
 * Tiket QR untuk tamu berstatus "hadir" (docs/05 §12).
 * Library `qrcode` di-import dinamis agar tidak masuk bundle awal.
 */
export function QrTicket({ value, guestName, code, className }: QrTicketProps) {
  const { t } = useLanguage();
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    import('qrcode')
      .then((mod) =>
        mod.toDataURL(value, {
          errorCorrectionLevel: 'M',
          margin: 1,
          width: 512,
          color: { dark: '#111111', light: '#ffffff' },
        }),
      )
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [value]);

  return (
    <div
      data-testid="qr-ticket"
      className={`rounded-[var(--radius)] border border-current/20 bg-[var(--c-surface)] p-4 text-center ${className ?? ''}`}
    >
      <p className="text-[0.6rem] font-semibold tracking-[0.24em] uppercase opacity-70">
        {t('rsvp.qrTitle')}
      </p>
      <p className="mt-1 text-sm font-semibold">{guestName}</p>

      <div className="mx-auto mt-3 flex size-44 items-center justify-center rounded-xl bg-white p-2">
        {dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- data URL hasil generate klien
          <img
            src={dataUrl}
            alt={t('rsvp.qrTitle')}
            className="size-full"
            width={176}
            height={176}
          />
        ) : (
          <span className="text-[0.6rem] tracking-[0.2em] uppercase opacity-50">
            {error ? t('rsvp.genericError') : t('common.loading')}
          </span>
        )}
      </div>

      <p className="mt-2 font-mono text-[0.7rem] tracking-[0.18em] uppercase opacity-70">{code}</p>
      <p className="mt-1 text-[0.65rem] opacity-70">{t('rsvp.qrHint')}</p>

      {dataUrl ? (
        <a
          href={dataUrl}
          download={`tiket-${code}.png`}
          data-testid="qr-download"
          className="mt-3 inline-flex min-h-9 items-center rounded-full border border-current/25 px-4 text-xs font-semibold"
        >
          {t('rsvp.qrDownload')}
        </a>
      ) : null}
    </div>
  );
}
