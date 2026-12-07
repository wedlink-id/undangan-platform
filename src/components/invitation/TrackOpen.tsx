'use client';

import { useEffect } from 'react';
import { trackOpenAction } from '@/features/invitations/track-actions';

/**
 * Pencatat kunjungan non-blocking. Dijalankan sekali per sesi browser
 * (sessionStorage) agar refresh berulang tidak menggelembungkan open_count.
 */
export function TrackOpen({ slug, code }: { slug: string; code?: string }) {
  useEffect(() => {
    const key = `ud-open:${slug}:${code ?? '-'}`;
    try {
      if (sessionStorage.getItem(key) === '1') return;
      sessionStorage.setItem(key, '1');
    } catch {
      // sessionStorage bisa diblokir (mode privat) → tetap catat sekali per mount.
    }

    const timer = window.setTimeout(() => {
      void trackOpenAction({ slug, code });
    }, 800);

    return () => window.clearTimeout(timer);
  }, [slug, code]);

  return null;
}
