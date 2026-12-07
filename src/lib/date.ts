export type TzLabel = 'WIB' | 'WITA' | 'WIT';

export const TZ_OFFSETS: Record<TzLabel, string> = {
  WIB: '+07:00',
  WITA: '+08:00',
  WIT: '+09:00',
};

export const TZ_IANA: Record<TzLabel, string> = {
  WIB: 'Asia/Jakarta',
  WITA: 'Asia/Makassar',
  WIT: 'Asia/Jayapura',
};

export interface EventTiming {
  date: string;
  start: string;
  end?: string;
  tz: TzLabel;
}

function isTz(value: string): value is TzLabel {
  return value === 'WIB' || value === 'WITA' || value === 'WIT';
}

/** Bangun Date dari tanggal + jam lokal acara (zona waktu Indonesia). */
export function eventStartDate(event: EventTiming): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(event.date)) return null;
  const start = /^\d{2}:\d{2}$/.test(event.start) ? event.start : '00:00';
  const offset = isTz(event.tz) ? TZ_OFFSETS[event.tz] : TZ_OFFSETS.WIB;
  const parsed = new Date(`${event.date}T${start}:00${offset}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function eventEndDate(event: EventTiming): Date | null {
  const start = eventStartDate(event);
  if (!start) return null;
  if (event.end && /^\d{2}:\d{2}$/.test(event.end)) {
    const offset = isTz(event.tz) ? TZ_OFFSETS[event.tz] : TZ_OFFSETS.WIB;
    const end = new Date(`${event.date}T${event.end}:00${offset}`);
    if (!Number.isNaN(end.getTime()) && end > start) return end;
  }
  return new Date(start.getTime() + 2 * 60 * 60 * 1000);
}

/** "Sabtu, 12 Juni 2027" (bahasa Indonesia). */
export function formatEventDate(event: EventTiming): string {
  const date = eventStartDate(event);
  if (!date) return event.date;
  const tz = isTz(event.tz) ? TZ_IANA[event.tz] : TZ_IANA.WIB;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: tz,
  }).format(date);
}

export function formatEventTime(event: EventTiming, untilFinished = 'selesai'): string {
  if (!/^\d{2}:\d{2}$/.test(event.start)) return '';
  const endLabel =
    event.end && /^\d{2}:\d{2}$/.test(event.end) ? `– ${event.end}` : `– ${untilFinished}`;
  return `${event.start} ${endLabel} ${event.tz}`;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  finished: boolean;
}

/** Sisa waktu ke target; `finished` true bila sudah lewat. */
export function countdownParts(target: Date | null, now: Date): CountdownParts {
  if (!target) return { days: 0, hours: 0, minutes: 0, seconds: 0, finished: true };
  const diff = target.getTime() - now.getTime();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, finished: true };
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    finished: false,
  };
}
