import { describe, expect, it } from 'vitest';
import {
  TOUR_STEP_IDS,
  allTourStepsSeen,
  firstUnseenTourStep,
  markTourStepsSeen,
  parseTourState,
  serializeTourState,
  tourStorageKey,
} from '@/lib/dashboard/tour';

describe('tur onboarding: status per pengguna', () => {
  it('memakai kunci penyimpanan per akun', () => {
    expect(tourStorageKey('user-1')).toBe('ud:tour:user-1:v1');
    expect(tourStorageKey('user-1')).not.toBe(tourStorageKey('user-2'));
    expect(tourStorageKey('')).toBe('ud:tour:anon:v1');
  });

  it('membaca data kosong atau rusak sebagai belum pernah melihat', () => {
    expect(parseTourState(null).seen).toEqual([]);
    expect(parseTourState('bukan json').seen).toEqual([]);
    expect(parseTourState('{"version":1,"seen":["welcome","asing"]}').seen).toEqual(['welcome']);
    expect(parseTourState('null').seen).toEqual([]);
  });

  it('menyimpan dan membaca kembali langkah yang sudah dilihat', () => {
    const raw = serializeTourState(['appearance', 'welcome', 'appearance']);
    expect(parseTourState(raw).seen).toEqual(['welcome', 'appearance']);
  });

  it('menandai langkah per fitur tanpa duplikat', () => {
    const seen = markTourStepsSeen([], ['welcome', 'appearance']);
    expect(seen).toEqual(['welcome', 'appearance']);
    expect(markTourStepsSeen(seen, ['appearance', 'content'])).toEqual([
      'welcome',
      'appearance',
      'content',
    ]);
    expect(allTourStepsSeen(seen)).toBe(false);
    expect(allTourStepsSeen(markTourStepsSeen([], [...TOUR_STEP_IDS]))).toBe(true);
  });

  it('memulai dari langkah pertama yang belum dilihat', () => {
    expect(firstUnseenTourStep([])).toBe(0);
    expect(firstUnseenTourStep(['welcome'])).toBe(1);
    expect(firstUnseenTourStep(['welcome', 'appearance', 'settings'])).toBe(2);
    expect(firstUnseenTourStep([...TOUR_STEP_IDS])).toBe(0);
  });
});
