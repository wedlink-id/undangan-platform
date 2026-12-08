'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { getTranslator } from '@/lib/i18n';

const t = getTranslator('id');

/**
 * Baris katalog yang baru dimuat saat mendekati viewport (docs/12 §2.11).
 * Skeleton dipakai sebagai placeholder berukuran tetap agar tidak ada CLS.
 */
export function LazyRow({ children, id }: { children: ReactNode; id: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container} data-testid={`lazy-${id}`} data-loaded={visible ? 'true' : 'false'}>
      {visible ? children : <RowSkeleton label={t('catalog.rowLoading')} />}
    </div>
  );
}

/** Skeleton baris: ukuran sama dengan kartu asli supaya layout tidak bergeser. */
export function RowSkeleton({ label }: { label?: string }) {
  return (
    <div
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'status' : undefined}
    >
      <div className="mb-3 h-6 w-40 animate-pulse rounded-full bg-black/[0.06]" />
      <div className="flex gap-3 overflow-hidden">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className="w-[9.5rem] min-w-[9.5rem] shrink-0 overflow-hidden rounded-[20px] border border-black/5 sm:w-[13rem] sm:min-w-[13rem]"
          >
            <div className="aspect-[4/3] w-full animate-pulse bg-black/[0.06]" />
            <div className="space-y-2 p-3.5">
              <div className="h-3.5 w-2/3 animate-pulse rounded-full bg-black/[0.06]" />
              <div className="h-2.5 w-full animate-pulse rounded-full bg-black/[0.04]" />
              <div className="h-2.5 w-4/5 animate-pulse rounded-full bg-black/[0.04]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
