'use client';

import {
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { useRef, type RefObject } from 'react';
import type { MotionIntensity } from '@/themes/_core/contract';
import { allowsParallax } from '@/themes/_core/motion/useMotionLevel';

export interface ParallaxResult {
  ref: RefObject<HTMLDivElement | null>;
  y: MotionValue<string>;
}

/**
 * Parallax vertikal halus (translateY ±speed%) memakai MotionValue sehingga
 * hanya `transform` yang dianimasikan (docs/06 §5).
 */
export function useParallax(speed = 0.12, level: MotionIntensity = 'medium'): ParallaxResult {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() ?? false;
  const staticY = useMotionValue('0%');

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const range = Math.max(0, speed) * 100;
  const animated = useTransform(scrollYProgress, [0, 1], [`-${range}%`, `${range}%`]);

  if (reduced || !allowsParallax(level)) {
    return { ref, y: staticY };
  }

  return { ref, y: animated };
}
