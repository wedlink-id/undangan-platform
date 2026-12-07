'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface MusicState {
  hasAudio: boolean;
  isPlaying: boolean;
  /** Mulai dari awal apa pun status sebelumnya (dipanggil saat "Buka Undangan"). */
  start: () => void;
  toggle: () => void;
}

const MUTE_KEY = 'ud-music-muted';

/**
 * Musik latar undangan (docs/06 §7):
 * - hanya diputar setelah gestur pengguna (tombol Buka Undangan),
 * - fade-in 1.5 dtk, loop,
 * - status mute diingat di sessionStorage.
 */
export function useMusic(src?: string): MusicState {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRef = useRef<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!src) return;
    const audio = new Audio(src);
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = 0;
    const onError = () => setUnavailable(true);
    audio.addEventListener('error', onError);
    audioRef.current = audio;

    return () => {
      audio.removeEventListener('error', onError);
      audio.pause();
      audio.src = '';
      audioRef.current = null;
      if (fadeRef.current) window.cancelAnimationFrame(fadeRef.current);
    };
  }, [src]);

  const fadeIn = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const startedAt = performance.now();
    const target = 0.42;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / 1500);
      audio.volume = target * progress;
      if (progress < 1) fadeRef.current = window.requestAnimationFrame(tick);
    };
    fadeRef.current = window.requestAnimationFrame(tick);
  }, []);

  const start = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || typeof window === 'undefined') return;
    try {
      sessionStorage.removeItem(MUTE_KEY);
    } catch {
      /* ignore */
    }
    audio
      .play()
      .then(() => {
        fadeIn();
        setIsPlaying(true);
      })
      .catch(() => {
        setUnavailable(true);
      });
  }, [fadeIn]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio
        .play()
        .then(() => {
          fadeIn();
          setIsPlaying(true);
        })
        .catch(() => setUnavailable(true));
    } else {
      audio.pause();
      setIsPlaying(false);
      try {
        sessionStorage.setItem(MUTE_KEY, '1');
      } catch {
        /* ignore */
      }
    }
  }, [fadeIn]);

  return { hasAudio: Boolean(src) && !unavailable, isPlaying, start, toggle };
}
