'use client';

import { useReducedMotion } from 'motion/react';
import type { MotionIntensity } from '@/themes/_core/contract';

export interface RevealResult {
  initial: { opacity: number; y: number } | false;
  whileInView: { opacity: number; y: number };
  viewport: { once: boolean; amount: number };
  transition: { duration: number; delay: number; ease: [number, number, number, number] };
}

export interface RevealOptions {
  /** Level intensitas perangkat; `low` = fade cepat tanpa geser. */
  level?: MotionIntensity;
  delay?: number;
  /** Jarak geser vertikal awal (px). */
  y?: number;
  duration?: number;
  once?: boolean;
  amount?: number;
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Reveal on scroll standar (docs/06 §3).
 * `prefers-reduced-motion` / level `low` → fade 0.3s tanpa pergeseran.
 */
export function useReveal(options: RevealOptions = {}): RevealResult {
  const {
    level = 'medium',
    delay = 0,
    y = 28,
    duration = 0.8,
    once = true,
    amount = 0.3,
  } = options;
  const reduced = useReducedMotion() ?? false;

  if (reduced || level === 'low') {
    return {
      initial: { opacity: 0, y: 0 },
      whileInView: { opacity: 1, y: 0 },
      viewport: { once, amount: 0.15 },
      transition: { duration: 0.3, delay: 0, ease: EASE },
    };
  }

  return {
    initial: { opacity: 0, y },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once, amount },
    transition: { duration, delay, ease: EASE },
  };
}
