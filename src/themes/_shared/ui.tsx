'use client';

import Image from 'next/image';
import { m } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useReveal } from '@/themes/_core/motion/useReveal';

export function Section({
  id,
  children,
  className,
  testId,
  layout,
}: {
  id: string;
  children: ReactNode;
  className?: string;
  testId?: string;
  /** Preset tata letak aktif (docs/19 §A) — dipakai QA/uji atribut. */
  layout?: string;
}) {
  return (
    <section
      id={id}
      data-layout={layout}
      data-testid={testId ?? `section-${id}`}
      className={cn('relative px-6 py-14 sm:py-16', className)}
    >
      {children}
    </section>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  align = 'center',
}: {
  eyebrow?: string;
  title: string;
  align?: 'center' | 'left';
}) {
  return (
    <header className={cn('mb-6 space-y-2', align === 'center' ? 'text-center' : 'text-left')}>
      {eyebrow ? (
        <p className="text-[0.65rem] font-semibold tracking-[0.28em] uppercase opacity-70">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="font-display text-2xl leading-tight text-balance sm:text-[1.7rem]">{title}</h2>
    </header>
  );
}

export function Reveal({
  children,
  delay = 0,
  y = 26,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reveal = useReveal({ delay, y });
  return (
    <m.div
      initial={reveal.initial}
      whileInView={reveal.whileInView}
      viewport={reveal.viewport}
      transition={reveal.transition}
      className={className}
    >
      {children}
    </m.div>
  );
}

/**
 * Foto dengan placeholder rapi (gradien + inisial) selama aset asli belum ada.
 * Tidak memakai next/image agar URL placeholder yang belum ada tidak
 * menghasilkan broken image; semuanya jatuh ke placeholder yang sama.
 */
export function Photo({
  src,
  alt,
  className,
  aspect = 'aspect-[3/4]',
  monogram,
  rounded = 'rounded-[var(--radius)]',
}: {
  src?: string;
  alt: string;
  className?: string;
  aspect?: string;
  monogram?: string;
  rounded?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showPlaceholder = !src || failed;

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-[linear-gradient(150deg,color-mix(in_oklab,var(--c-accent)_28%,var(--c-bg)),color-mix(in_oklab,var(--c-primary)_22%,var(--c-bg)))]',
        aspect,
        rounded,
        className,
      )}
    >
      {showPlaceholder ? (
        <div className="absolute inset-0 grid place-items-center">
          <span
            aria-hidden="true"
            className="font-script text-4xl opacity-45"
            style={{ color: 'var(--c-text)' }}
          >
            {monogram ?? alt.slice(0, 1).toUpperCase()}
          </span>
          <span className="absolute inset-3 rounded-[calc(var(--radius)-6px)] border border-white/40" />
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 480px) 100vw, 380px"
          onError={() => setFailed(true)}
          className="object-cover"
        />
      )}
    </div>
  );
}

export function OrnamentDivider({ className }: { className?: string }) {
  return (
    <div
      className={cn('flex items-center justify-center gap-3 py-2', className)}
      aria-hidden="true"
    >
      <span className="h-px w-10 bg-current opacity-30" />
      <span className="size-1.5 rotate-45 bg-current opacity-50" />
      <span className="h-px w-10 bg-current opacity-30" />
    </div>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-current/20 px-3 py-1 text-[0.7rem] font-medium tracking-wide">
      {children}
    </span>
  );
}
