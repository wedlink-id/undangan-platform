'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useMotionLevel, allowsParticles } from '@/themes/_core/motion/useMotionLevel';
import { usePageVisibility } from '@/themes/_core/motion/usePageVisibility';
import { usePrefersReducedMotion } from '@/themes/_core/motion/useReducedMotion';

export type ParticlePreset = 'petals' | 'sparkles' | 'stars' | 'fireflies';

export interface ParticlesProps {
  preset?: ParticlePreset;
  /** Jumlah partikel; di mobile dibatasi 30 otomatis (docs/06 §3). */
  count?: number;
  colors?: string[];
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
  phase: number;
  color: string;
}

const DEFAULTS: Record<
  ParticlePreset,
  { colors: string[]; size: [number, number]; speed: number }
> = {
  petals: { colors: ['#f9a8b8', '#fecdd3', '#fbcfe8'], size: [4, 9], speed: 0.35 },
  sparkles: { colors: ['#f5d0a9', '#e9c46a', '#f6e3c5'], size: [1.5, 3.5], speed: 0.12 },
  stars: { colors: ['#ffffff', '#f8fafc', '#e0e7ff'], size: [1, 2.5], speed: 0.05 },
  fireflies: { colors: ['#fef08a', '#fde68a', '#facc15'], size: [2, 4], speed: 0.2 },
};

/**
 * Partikel canvas 2D ringan (pengganti tsParticles agar bundle kecil).
 * - berhenti saat tab tidak aktif
 * - mati total pada prefers-reduced-motion / level intensitas < high
 * - max 30 partikel di layar kecil
 */
export function Particles({ preset = 'petals', count, colors, className }: ParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const level = useMotionLevel('high');
  const reduced = usePrefersReducedMotion();
  const pageVisible = usePageVisibility();
  // Canvas baru digambar setelah halaman idle atau interaksi pertama supaya
  // tidak berebut main thread dengan LCP/hidrasi (docs/06 §6).
  const [started, setStarted] = useState(false);
  const enabled = started && !reduced && pageVisible && allowsParticles(level);

  useEffect(() => {
    let cancelled = false;
    const start = () => {
      if (!cancelled) setStarted(true);
    };
    const requestIdle = window.requestIdleCallback?.bind(window);
    const cancelIdle = window.cancelIdleCallback?.bind(window);
    const idle = requestIdle
      ? requestIdle(start, { timeout: 1800 })
      : window.setTimeout(start, 1200);
    window.addEventListener('pointerdown', start, { once: true, passive: true });
    window.addEventListener('keydown', start, { once: true });
    window.addEventListener('scroll', start, { once: true, passive: true });

    return () => {
      cancelled = true;
      if (cancelIdle) cancelIdle(idle);
      else window.clearTimeout(idle);
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
      window.removeEventListener('scroll', start);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const config = DEFAULTS[preset];
    const palette = colors && colors.length > 0 ? colors : config.colors;
    const isSmall = window.innerWidth < 480;
    const total = Math.min(count ?? 28, isSmall ? 30 : 60);

    let width = 0;
    let height = 0;
    let frame = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles: Particle[] = [];

    const create = (randomY = true): Particle => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -10,
      size: random(config.size[0], config.size[1]),
      speedY: random(0.15, 0.5) * config.speed * 3,
      speedX: random(-0.25, 0.25) * config.speed * 2,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: random(-0.01, 0.01),
      opacity: random(0.35, 0.9),
      phase: Math.random() * Math.PI * 2,
      color: palette[Math.floor(Math.random() * palette.length)] ?? '#ffffff',
    });

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent?.clientWidth ?? window.innerWidth;
      height = parent?.clientHeight ?? window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = Array.from({ length: total }, () => create());
    };

    const drawPetals = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = p.opacity;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawDot = (p: Particle, twinkle: boolean) => {
      ctx.save();
      ctx.globalAlpha = twinkle ? p.opacity * (0.5 + 0.5 * Math.sin(p.phase)) : p.opacity;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.phase += 0.02;
        p.y += p.speedY;
        p.x += p.speedX + Math.sin(p.phase) * 0.15;
        p.rotation += p.rotationSpeed;

        if (p.y > height + 20) Object.assign(p, create(false));
        if (p.x < -20) p.x = width + 10;
        if (p.x > width + 20) p.x = -10;

        if (preset === 'petals') drawPetals(p);
        else if (preset === 'sparkles' || preset === 'fireflies') drawDot(p, true);
        else drawDot(p, false);
      }
      frame = window.requestAnimationFrame(tick);
    };

    resize();
    frame = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, [enabled, preset, count, colors]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
    />
  );
}

function random(min: number, max: number): number {
  return min + Math.random() * (max - min);
}
