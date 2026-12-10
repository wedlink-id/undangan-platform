'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { parseCompareParam } from '@/lib/catalog/compare';

const STORAGE_KEY = 'ud:compare';

/**
 * Bila halaman `/design/bandingkan` dibuka tanpa `?banding=`, ambil pilihan
 * terakhir dari localStorage lalu tulis ke URL (replace, tanpa menambah
 * riwayat). Dengan begitu tabel selalu punya URL yang bisa dibagikan
 * (Fase 26B, docs/22 §2).
 */
export function CompareSync({ hasSelection }: { hasSelection: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (hasSelection) return;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return;
    }
    const slugs = parseCompareParam(raw ?? '');
    if (slugs.length > 0) {
      router.replace(`/design/bandingkan?banding=${slugs.join(',')}`, { scroll: false });
    }
  }, [hasSelection, router]);

  return null;
}
