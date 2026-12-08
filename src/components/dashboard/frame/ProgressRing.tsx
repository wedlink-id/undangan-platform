'use client';

import { cn } from '@/lib/utils';

/**
 * Cincin progres "Persiapan n/3" di sidebar (docs/15 §1).
 * Angka dan label berasal dari `preparationProgress()` — bukan angka karangan.
 */
export function ProgressRing({
  done,
  total,
  percent,
  label,
  className,
}: {
  done: number;
  total: number;
  percent: number;
  label: string;
  className?: string;
}) {
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const dash = (Math.min(100, Math.max(0, percent)) / 100) * circumference;

  return (
    <div
      className={cn('flex items-center gap-2.5', className)}
      data-testid="preparation-ring"
      data-done={done}
      data-total={total}
    >
      <span className="relative grid size-10 shrink-0 place-items-center">
        <svg viewBox="0 0 40 40" className="size-10 -rotate-90" aria-hidden="true">
          <circle
            cx="20"
            cy="20"
            r={radius}
            fill="none"
            stroke="rgba(0,0,0,0.08)"
            strokeWidth="4"
          />
          <circle
            cx="20"
            cy="20"
            r={radius}
            fill="none"
            stroke="url(#ring-gradient)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference}`}
            className="transition-[stroke-dasharray] duration-500"
          />
          <defs>
            <linearGradient id="ring-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#fb7185" />
            </linearGradient>
          </defs>
        </svg>
        <span className="absolute text-[0.6rem] font-semibold tabular-nums">
          {done}/{total}
        </span>
      </span>
      <span className="min-w-0">
        <span className="text-muted block text-[0.6rem] tracking-[0.14em] uppercase">{label}</span>
        <span className="text-ink block text-xs font-semibold">{percent}%</span>
      </span>
    </div>
  );
}
