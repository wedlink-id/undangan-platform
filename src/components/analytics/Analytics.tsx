'use client';

import { Analytics as VercelAnalytics } from '@vercel/analytics/react';

/**
 * Vercel Analytics (docs/02: "Analitik: Vercel Analytics").
 * Hanya dimuat di produksi yang benar-benar berjalan di Vercel — di lokal,
 * CI, atau self-host skripnya tidak ada sehingga tidak menimbulkan 404.
 */
export function Analytics() {
  if (process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_VERCEL_ANALYTICS !== 'on') {
    return null;
  }
  return <VercelAnalytics />;
}
