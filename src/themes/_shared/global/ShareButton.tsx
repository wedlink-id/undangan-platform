'use client';

import { useState } from 'react';
import { useLanguage } from '@/themes/_core/i18n/LanguageProvider';

/** Tombol bagikan undangan (Web Share API + fallback salin tautan). */
export function ShareButton() {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  const share = async () => {
    setFailed(false);
    const url = window.location.href;
    const title = document.title;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setFailed(true);
    }
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={() => void share()}
        data-testid="share-button"
        className="inline-flex min-h-11 items-center rounded-full border border-current/30 px-5 text-sm font-semibold"
      >
        {t('closing.share')}
      </button>
      <p aria-live="polite" className="text-[0.7rem] opacity-70">
        {copied ? t('closing.shareCopied') : ''}
        {failed ? t('common.retry') : ''}
      </p>
    </div>
  );
}
