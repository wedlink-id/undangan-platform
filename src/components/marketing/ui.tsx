import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Label kecil di atas judul section. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-muted text-[0.62rem] font-semibold tracking-[0.22em] uppercase">
      {children}
    </p>
  );
}

/**
 * Judul section dengan kata kunci miring script berwarna aksen (docs/14 §6).
 * `accent` dirender terpisah agar bisa digayakan tanpa mengubah teksnya.
 */
export function SectionHeading({
  eyebrow,
  title,
  accent,
  lead,
  align = 'left',
  id,
}: {
  eyebrow?: string;
  title: string;
  accent?: string;
  lead?: string;
  align?: 'left' | 'center';
  id?: string;
}) {
  return (
    <header className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <h2 id={id} className="font-display mt-1.5 text-2xl leading-tight text-balance sm:text-3xl">
        {title}
        {accent ? (
          <>
            {' '}
            <span className="font-script text-primary">{accent}</span>
          </>
        ) : null}
      </h2>
      {lead ? <p className="text-muted mt-2 text-sm leading-relaxed">{lead}</p> : null}
    </header>
  );
}

/** Kartu dasar marketing: radius besar, garis tipis, bayangan lembut. */
export function SurfaceCard({
  children,
  className,
  tone = 'light',
}: {
  children: ReactNode;
  className?: string;
  tone?: 'light' | 'cream' | 'dark';
}) {
  return (
    <div
      className={cn(
        'rounded-[24px] border p-4 sm:p-5',
        tone === 'light' && 'border-black/5 bg-white',
        tone === 'cream' && 'border-black/5 bg-[#fbf5f6]',
        tone === 'dark' && 'border-white/10 bg-[#241a1e] text-white',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Penanda "segera hadir" untuk fitur yang belum dibangun. */
export function SoonBadge({ label = 'segera hadir' }: { label?: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-black/[0.08] px-2 py-0.5 text-[0.55rem] font-semibold tracking-wide text-[#3f3238] uppercase">
      {label}
    </span>
  );
}
