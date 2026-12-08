'use client';

import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { track, type ConversionEvent } from '@/lib/analytics';

type TrackedLinkProps = ComponentProps<typeof Link> & {
  event: ConversionEvent;
  eventProps?: Record<string, string | number>;
  children: ReactNode;
};

/** Tautan biasa yang mencatat satu event konversi saat diklik. */
export function TrackedLink({ event, eventProps, onClick, children, ...rest }: TrackedLinkProps) {
  return (
    <Link
      {...rest}
      onClick={(clickEvent) => {
        track(event, eventProps);
        onClick?.(clickEvent);
      }}
    >
      {children}
    </Link>
  );
}
