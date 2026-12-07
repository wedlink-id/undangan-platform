export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  url: string;
  /** Paket minimum yang boleh memakai track ini. */
  plan: 'basic' | 'premium' | 'eksklusif' | 'luxury';
  mood: 'romantis' | 'tenang' | 'elegan' | 'akustik';
}

/**
 * Pustaka musik bawaan. Berkas audio asli belum disediakan (tidak boleh
 * mengarang aset) — daftar berkas yang dibutuhkan ada di docs/ASET-MUSIK.md.
 * Sampai aset tersedia, pemutaran akan gagal senyap (MusicFab tetap aman).
 */
export const MUSIC_LIBRARY: MusicTrack[] = [
  {
    id: 'sunset-romance',
    title: 'Sunset Romance',
    artist: 'Library',
    url: '/audio/library/sunset-romance.mp3',
    plan: 'basic',
    mood: 'romantis',
  },
  {
    id: 'gentle-piano',
    title: 'Gentle Piano',
    artist: 'Library',
    url: '/audio/library/gentle-piano.mp3',
    plan: 'basic',
    mood: 'tenang',
  },
  {
    id: 'wedding-strings',
    title: 'Wedding Strings',
    artist: 'Library',
    url: '/audio/library/wedding-strings.mp3',
    plan: 'premium',
    mood: 'elegan',
  },
  {
    id: 'acoustic-morning',
    title: 'Acoustic Morning',
    artist: 'Library',
    url: '/audio/library/acoustic-morning.mp3',
    plan: 'premium',
    mood: 'akustik',
  },
];

const PLAN_ORDER = { basic: 0, premium: 1, eksklusif: 2, luxury: 3 } as const;

export function findMusicTrack(id: string): MusicTrack | null {
  return MUSIC_LIBRARY.find((track) => track.id === id) ?? null;
}

export function musicAllowedForPlan(track: MusicTrack, plan: keyof typeof PLAN_ORDER): boolean {
  return PLAN_ORDER[plan] >= PLAN_ORDER[track.plan];
}

/** Upload musik sendiri hanya Premium+ (docs/01). */
export function canUploadOwnMusic(plan: keyof typeof PLAN_ORDER): boolean {
  return PLAN_ORDER[plan] >= PLAN_ORDER.premium;
}
