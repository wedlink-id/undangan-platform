import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface PhoneFrameProps {
  children: ReactNode;
  /** Foto cover/hero untuk latar blur di desktop. */
  backgroundImage?: string;
}

/**
 * Desktop: undangan tampil sebagai frame HP di tengah (maks 430px) dengan latar
 * blur. Mobile: full-screen tanpa frame. Safe-area iOS dihormati di dalam
 * renderer (padding bawah bottom nav).
 */
export function PhoneFrame({ children, backgroundImage }: PhoneFrameProps) {
  return (
    <div className="relative min-h-dvh w-full overflow-hidden bg-[#171214] md:py-8">
      {backgroundImage ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 scale-110 bg-cover bg-center opacity-60 blur-2xl"
          style={{ backgroundImage: `url(${backgroundImage})` }}
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_-10%,#4a2c37_0%,#241a1e_45%,#120e10_100%)]"
        />
      )}

      <div
        data-testid="phone-frame"
        className={cn(
          'relative mx-auto w-full bg-[var(--c-bg,#faf7f4)]',
          'md:max-w-[430px] md:overflow-hidden md:rounded-[2.25rem] md:border md:border-white/15 md:shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]',
        )}
      >
        {children}
      </div>
    </div>
  );
}
