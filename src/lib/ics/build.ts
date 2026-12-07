import type { EventTiming } from '@/lib/date';
import {
  eventEndDate,
  eventStartDate,
  formatEventDate,
  formatEventTime,
  TZ_IANA,
} from '@/lib/date';

export interface CalendarEventInput {
  uid: string;
  title: string;
  timing: EventTiming;
  venue: string;
  address: string;
  description?: string;
}

function toIcsDate(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function foldLine(line: string): string {
  // RFC 5545: baris maksimal 75 oktet
  if (line.length <= 74) return line;
  const chunks: string[] = [];
  let rest = line;
  chunks.push(rest.slice(0, 74));
  rest = rest.slice(74);
  while (rest.length > 0) {
    chunks.push(` ${rest.slice(0, 73)}`);
    rest = rest.slice(73);
  }
  return chunks.join('\r\n');
}

/** File .ics untuk satu acara (dipakai tombol "Simpan ke Kalender"). */
export function buildIcs(event: CalendarEventInput, now: Date = new Date()): string {
  const start = eventStartDate(event.timing);
  const end = eventEndDate(event.timing);
  if (!start || !end) return '';

  const location = [event.venue, event.address].filter(Boolean).join(', ');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Undangan Digital//ID//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.uid}@undangan-digital`,
    `DTSTAMP:${toIcsDate(now)}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `LOCATION:${escapeText(location)}`,
    `DESCRIPTION:${escapeText(
      [formatEventDate(event.timing), formatEventTime(event.timing), event.description ?? '']
        .filter(Boolean)
        .join(' · '),
    )}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    'DESCRIPTION:Pengingat acara besok',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.map(foldLine).join('\r\n');
}

export function buildGoogleCalendarUrl(event: CalendarEventInput): string {
  const start = eventStartDate(event.timing);
  const end = eventEndDate(event.timing);
  if (!start || !end) return '';

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${toIcsDate(start)}/${toIcsDate(end)}`,
    details: [formatEventDate(event.timing), formatEventTime(event.timing), event.description ?? '']
      .filter(Boolean)
      .join(' · '),
    location: [event.venue, event.address].filter(Boolean).join(', '),
    ctz: TZ_IANA[event.timing.tz],
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function icsFileName(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'acara'}.ics`;
}
