'use client';

import { useEffect, useState } from 'react';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');
const STORAGE_KEY = 'katalog:konsultasi-ditutup';

/**
 * Banner melayang "Belum nemu desain yang cocok?" (docs/12 §2.9).
 * Penutupan diingat di localStorage; semua akses storage dibungkus try/catch
 * karena mode privat / storage penuh bisa melempar error.
 */
export function FloatingConsult({ waHref }: { waHref: string }) {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(STORAGE_KEY) === '1');
    } catch {
      // Tanpa storage: banner tetap tampil, penutupan hanya berlaku sesi ini.
      setDismissed(false);
    }
  }, []);

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // abaikan: preferensi tidak tersimpan
    }
  };

  if (dismissed) return null;

  return (
    <aside
      data-testid="floating-consult"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-md items-center gap-3 rounded-[18px] border border-black/10 bg-white/95 p-3 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.5)] backdrop-blur"
    >
      <div className="min-w-0 flex-1">
        <p className="text-[0.8rem] font-semibold">{t('catalog.consultTitle')}</p>
        <p className="text-muted mt-0.5 line-clamp-2 text-[0.7rem]">{t('catalog.consultBody')}</p>
      </div>
      <a
        href={waHref}
        target="_blank"
        rel="noreferrer"
        data-testid="floating-consult-cta"
        className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-emerald-700 px-3 text-[0.7rem] font-semibold text-white"
      >
        {t('catalog.consultCta')}
      </a>
      <button
        type="button"
        onClick={dismiss}
        aria-label={t('catalog.consultDismiss')}
        data-testid="floating-consult-close"
        className="grid size-11 shrink-0 place-items-center rounded-full text-black/40 hover:text-black/70"
      >
        ✕
      </button>
    </aside>
  );
}
