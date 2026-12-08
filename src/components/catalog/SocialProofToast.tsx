'use client';

import { useEffect, useState } from 'react';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

export interface SocialProofStats {
  invitationsLast30d: number;
}

/**
 * Toast bukti sosial (docs/12 §2.9) — HANYA dirender bila server mengirim
 * angka nyata (lihat `socialProofFrom`). Tanpa data, komponen ini tidak
 * menghasilkan markup apa pun, jadi tidak ada angka karangan.
 */
export function SocialProofToast({ stats }: { stats: SocialProofStats | null }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!stats) return;
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 9000);
    return () => window.clearTimeout(timer);
  }, [stats]);

  if (!stats || !visible) return null;

  return (
    <output
      data-testid="social-proof-toast"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-3 z-40 mx-auto max-w-sm rounded-full bg-black/85 px-4 py-2 text-center text-[0.7rem] font-medium text-white shadow-lg"
    >
      {t('catalog.proofInvitations', { count: stats.invitationsLast30d })}
    </output>
  );
}
