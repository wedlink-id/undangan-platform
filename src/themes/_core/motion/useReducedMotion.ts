'use client';

import { useReducedMotion } from 'motion/react';

/** True bila pengguna meminta animasi minimal (docs/06 §6). */
export function usePrefersReducedMotion(): boolean {
  return useReducedMotion() ?? false;
}
