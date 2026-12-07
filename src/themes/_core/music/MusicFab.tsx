'use client';

import { cn } from '@/lib/utils';
import type { MusicState } from '@/themes/_core/music/useMusic';

/** Tombol musik melayang (docs/05 "Elemen global"). */
export function MusicFab({ music, className }: { music: MusicState; className?: string }) {
  if (!music.hasAudio) return null;

  return (
    <button
      type="button"
      onClick={music.toggle}
      aria-label={music.isPlaying ? 'Jeda musik' : 'Putar musik'}
      aria-pressed={music.isPlaying}
      data-testid="music-fab"
      className={cn(
        'fixed right-4 bottom-20 z-40 flex size-11 items-center justify-center rounded-full',
        'border border-white/40 bg-black/45 text-white shadow-lg backdrop-blur-md',
        'focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'text-base leading-none',
          music.isPlaying ? 'motion-safe:animate-[spin_6s_linear_infinite]' : 'opacity-60',
        )}
      >
        ♫
      </span>
    </button>
  );
}
