'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { DemoArt, type DemoArtVariant } from '@/themes/_shared/DemoArt';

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

/**
 * Reveal saat masuk viewport untuk isi undangan.
 *
 * Memakai IntersectionObserver + transisi CSS, bukan animasi berbasis library:
 * versi lama meninggalkan wrapper di opasitas ~0 saat halaman dibuka dari balik
 * lapisan cover, sehingga foto dan section tidak pernah muncul. Versi ini:
 *  - langsung menampilkan isi bila sudah terlihat saat mount,
 *  - punya pengaman 1,2 dtk sehingga isi tidak mungkin tertinggal tersembunyi,
 *  - menghormati `prefers-reduced-motion` (tanpa geser, durasi mendekati nol).
 */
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
  const ref = useRef<HTMLDivElement>(null);
  // Mulai `true` agar HTML dari server langsung terlihat: LCP tidak menunggu
  // hidrasi JS. Bagian yang masih di luar layar disembunyikan sesudah hidrasi
  // supaya animasi reveal tetap berjalan saat digulir.
  const [shown, setShown] = useState(true);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    // Konten yang sudah terlihat saat mount (mis. section pertama di balik
    // cover) dibiarkan tampil. Ini menjaga LCP tetap cepat dan mencegah isi
    // tertahan transparan bila observer belum sempat melapor.
    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      return;
    }

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      return;
    }

    setShown(false);

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    observer.observe(element);

    // Pengaman: jangan biarkan isi undangan tersembunyi bila observer tidak
    // pernah melapor (mis. bagian dirender di balik overlay cover).
    const safety = window.setTimeout(() => setShown(true), 1200);

    return () => {
      observer.disconnect();
      window.clearTimeout(safety);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-reveal={shown ? 'in' : 'out'}
      style={shown && delay > 0 ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn(
        'transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0',
        shown ? 'translate-y-0 opacity-100' : 'opacity-0',
        className,
      )}
      data-offset-y={y}
    >
      {children}
    </div>
  );
}

/**
 * Foto dengan pengganti seni prosedural bila aset asli belum ada
 * (docs/ASET-DEMO.md): siluet pasangan, lengkung ornamen, dan monogram yang
 * mewarisi token warna tema — bukan kotak abu-abu. Begitu foto asli tersedia di
 * `public/demo/`, gambar itulah yang tampil.
 */
export function Photo({
  src,
  alt,
  className,
  aspect = 'aspect-[3/4]',
  monogram,
  art,
  rounded = 'rounded-[var(--radius)]',
  priority = false,
}: {
  src?: string;
  alt: string;
  className?: string;
  aspect?: string;
  monogram?: string;
  /** Variasi seni pengganti; default diturunkan dari rasio bingkai. */
  art?: DemoArtVariant;
  rounded?: string;
  /** True untuk gambar di atas lipatan (mis. foto cover): muat lebih awal. */
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const showPlaceholder = !src || failed;
  const variant: DemoArtVariant = art ?? (aspect.includes('square') ? 'gallery' : 'portrait');

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-[color-mix(in_oklab,var(--c-accent)_16%,var(--c-bg))]',
        aspect,
        rounded,
        className,
      )}
    >
      {showPlaceholder ? (
        <>
          <DemoArt variant={variant} monogram={monogram ?? alt.slice(0, 1).toUpperCase()} />
          <span
            aria-hidden="true"
            className="absolute inset-3 rounded-[calc(var(--radius)-6px)] border border-white/40"
          />
          <span className="sr-only">{alt}</span>
        </>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 480px) 100vw, 380px"
          priority={priority}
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
