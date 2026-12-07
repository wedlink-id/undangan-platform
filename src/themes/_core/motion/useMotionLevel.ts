'use client';

import { useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { MotionIntensity } from '@/themes/_core/contract';

const LEVELS: readonly MotionIntensity[] = ['low', 'medium', 'high'];

export interface DeviceHints {
  reducedMotion: boolean;
  cores?: number;
  memoryGb?: number;
}

/** Turunkan satu tingkat intensitas animasi. */
export function downgradeIntensity(level: MotionIntensity, steps = 1): MotionIntensity {
  const index = LEVELS.indexOf(level);
  const next = Math.max(0, index - steps);
  return LEVELS[next] ?? 'low';
}

/**
 * Intensitas final: `prefers-reduced-motion` → low; perangkat lemah
 * (cores ≤ 4 atau memori ≤ 2GB) → turun satu tingkat (docs/06 §4).
 * Fungsi murni supaya bisa diuji.
 */
export function pickMotionLevel(preferred: MotionIntensity, hints: DeviceHints): MotionIntensity {
  if (hints.reducedMotion) return 'low';
  const weak = (hints.cores ?? 8) <= 4 || (hints.memoryGb ?? 8) <= 2;
  return weak ? downgradeIntensity(preferred, 1) : preferred;
}

function readHints(reducedMotion: boolean): DeviceHints {
  if (typeof navigator === 'undefined') return { reducedMotion };
  const cores = navigator.hardwareConcurrency;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return { reducedMotion, cores, memoryGb: memory };
}

/** Hook: intensitas animasi yang boleh dipakai di perangkat ini. */
export function useMotionLevel(preferred: MotionIntensity): MotionIntensity {
  const reduced = useReducedMotion() ?? false;
  const [level, setLevel] = useState<MotionIntensity>(() =>
    pickMotionLevel(preferred, { reducedMotion: reduced }),
  );

  useEffect(() => {
    setLevel(pickMotionLevel(preferred, readHints(reduced)));
  }, [preferred, reduced]);

  return level;
}

export function allowsParallax(level: MotionIntensity): boolean {
  return level === 'medium' || level === 'high';
}

export function allowsParticles(level: MotionIntensity): boolean {
  return level === 'high';
}
