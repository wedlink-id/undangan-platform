'use client';

import { useEffect } from 'react';

/**
 * Kunci scroll body selama cover/opening (docs/05 §1).
 * Menyimpan nilai overflow sebelumnya agar tidak merusak halaman lain.
 */
export function useScrollLock(locked: boolean): void {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const body = document.body;
    if (!locked) return;

    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;

    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;
    };
  }, [locked]);
}
