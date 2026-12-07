'use client';

import { cn } from '@/lib/utils';
import type { ThemeOpening } from '@/themes/_core/contract';
import { usePrefersReducedMotion } from '@/themes/_core/motion/useReducedMotion';

export interface OpeningGateProps {
  type: ThemeOpening;
  /** Animasi sedang berjalan. */
  isPlaying: boolean;
  durationMs: number;
  className?: string;
}

/**
 * Layer animasi pembuka generik (docs/06 §2).
 * Tema memilih tipe opening-nya di manifest, lalu memakai komponen ini di cover.
 * - `fade`  : konten cover memudar + membesar halus
 * - `door`  : dua panel (pintu/gebyok) terbuka ke samping
 * - `envelope`: segel pecah → flap terbuka → surat naik
 * Tipe lain (gate/curtain/book/scroll/character-select) memakai gerak terdekat
 * sampai tema khususnya dibuat pada fase tema premium.
 */
export function OpeningGate({ type, isPlaying, durationMs, className }: OpeningGateProps) {
  const reducedMotion = usePrefersReducedMotion();
  const animate = !reducedMotion;

  if (!isPlaying) return null;

  const style = (name: string, delayMs = 0) => ({
    animation: animate ? `${name} ${durationMs}ms var(--ease) ${delayMs}ms both` : 'none',
    opacity: animate ? undefined : 0,
    transition: animate ? undefined : 'opacity 220ms linear',
  });

  if (type === 'envelope') {
    return (
      <div
        className={cn('pointer-events-none absolute inset-0 z-20 overflow-hidden', className)}
        aria-hidden="true"
      >
        <div className="absolute inset-0" style={{ backgroundColor: 'var(--c-bg)' }} />
        <div
          className="absolute inset-x-0 top-0 flex h-full items-end justify-center"
          style={style('fade-up-out', Math.max(500, durationMs - 600))}
        >
          <div className="relative h-[58%] w-[86%] max-w-[360px]">
            <div
              className="absolute inset-0 rounded-t-md border border-current/20 shadow-2xl"
              style={{
                backgroundColor: 'color-mix(in oklab, var(--c-primary) 82%, black)',
                transformOrigin: 'top center',
              }}
            >
              <div className="absolute inset-x-6 top-1/2 h-px bg-[var(--c-accent)]/50" />
            </div>
            <div
              className="absolute inset-x-0 top-0 h-1/2 origin-top rounded-t-md border border-current/20"
              style={{
                backgroundColor: 'color-mix(in oklab, var(--c-primary) 68%, black)',
                ...style('flap-open', 220),
              }}
            />
            <div
              className="absolute inset-x-8 top-6 h-2/3 rounded-sm border border-current/10 bg-[var(--c-surface)] shadow-lg"
              style={style('letter-rise', 420)}
            />
            <div
              className="absolute top-1/2 left-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[0.55rem] font-semibold tracking-widest"
              style={{
                backgroundColor: 'var(--c-accent)',
                color: 'color-mix(in oklab, var(--c-primary) 70%, black)',
                ...style('seal-break', 80),
              }}
            >
              ♥
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'door' || type === 'gate' || type === 'curtain') {
    const panelStyle = 'absolute inset-y-0 w-1/2 border border-current/10';
    const background =
      'linear-gradient(180deg, color-mix(in oklab, var(--c-primary) 82%, black), color-mix(in oklab, var(--c-primary) 52%, black))';
    return (
      <div
        className={cn('pointer-events-none absolute inset-0 z-20 overflow-hidden', className)}
        aria-hidden="true"
      >
        <div
          className={cn(panelStyle, 'left-0 origin-left')}
          style={{ background, ...style('curtain-left') }}
        />
        <div
          className={cn(panelStyle, 'right-0 origin-right')}
          style={{ background, ...style('curtain-right') }}
        />
        <div
          className="absolute top-1/2 left-1/2 h-16 w-px -translate-x-1/2 -translate-y-1/2 bg-[var(--c-accent)]/70"
          style={style('fade-up-out', 0)}
        />
      </div>
    );
  }

  // fade + fallback untuk tipe opening lain
  return (
    <div className={cn('pointer-events-none absolute inset-0 z-20', className)} aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{ backgroundColor: 'var(--c-bg)', ...style('fade-up-out') }}
      />
      <div className="absolute inset-0" style={style('fade-up-out', 60)} />
    </div>
  );
}

export const OPENING_DURATIONS: Record<ThemeOpening, number> = {
  fade: 1200,
  door: 1600,
  envelope: 2400,
  curtain: 1500,
  gate: 1800,
  book: 1700,
  scroll: 1400,
  'character-select': 2200,
};
