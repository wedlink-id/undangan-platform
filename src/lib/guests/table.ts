import type { GuestDTO, RsvpStatus } from '@/types/dto';

export type GuestStatusFilter =
  'semua' | 'belum-dibuka' | 'dibuka' | 'rsvp' | 'hadir' | 'tidak' | 'ragu' | 'pending';

export type SortKey = 'name' | 'status' | 'pax' | 'code';

export function guestStatus(guest: GuestDTO): GuestStatusFilter {
  if (guest.rsvpStatus === 'hadir') return 'hadir';
  if (guest.rsvpStatus === 'tidak') return 'tidak';
  if (guest.rsvpStatus === 'ragu') return 'ragu';
  if (guest.openCount > 0 || guest.openedAt) return 'dibuka';
  return 'belum-dibuka';
}

export const STATUS_LABEL: Record<GuestStatusFilter, string> = {
  semua: 'Semua',
  'belum-dibuka': 'Belum dibuka',
  dibuka: 'Dibuka',
  rsvp: 'Sudah RSVP',
  hadir: 'Hadir',
  tidak: 'Tidak hadir',
  ragu: 'Masih ragu',
  pending: 'Menunggu RSVP',
};

const STATUS_ORDER: Record<RsvpStatus, number> = {
  hadir: 0,
  ragu: 1,
  pending: 2,
  tidak: 3,
};

export interface GuestFilterOptions {
  search?: string;
  status?: GuestStatusFilter;
  groupId?: string | null;
}

export function filterGuests(
  guests: readonly GuestDTO[],
  { search = '', status = 'semua', groupId = null }: GuestFilterOptions,
): GuestDTO[] {
  const needle = search.trim().toLowerCase();
  return guests.filter((guest) => {
    if (needle) {
      const haystack = `${guest.name} ${guest.code} ${guest.phone ?? ''}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    if (groupId && guest.groupId !== groupId) return false;
    if (status === 'semua') return true;
    if (status === 'rsvp') return guest.rsvpStatus !== 'pending';
    if (status === 'pending') return guest.rsvpStatus === 'pending';
    return guestStatus(guest) === status;
  });
}

export function sortGuests(
  guests: readonly GuestDTO[],
  key: SortKey,
  dir: 'asc' | 'desc' = 'asc',
): GuestDTO[] {
  const factor = dir === 'asc' ? 1 : -1;
  return [...guests].sort((a, b) => {
    if (key === 'name') return a.name.localeCompare(b.name, 'id') * factor;
    if (key === 'code') return a.code.localeCompare(b.code) * factor;
    if (key === 'pax')
      return (a.rsvpPax ?? 0) - (b.rsvpPax ?? 0) === 0
        ? 0
        : ((a.rsvpPax ?? 0) - (b.rsvpPax ?? 0)) * factor;
    return (STATUS_ORDER[a.rsvpStatus] - STATUS_ORDER[b.rsvpStatus]) * factor;
  });
}

export interface GuestStats {
  total: number;
  opened: number;
  pendingRsvp: number;
  attending: number;
  attendingPax: number;
}

export function guestStats(guests: readonly GuestDTO[]): GuestStats {
  let opened = 0;
  let pendingRsvp = 0;
  let attending = 0;
  let attendingPax = 0;
  for (const guest of guests) {
    if (guest.openCount > 0) opened += 1;
    if (guest.rsvpStatus === 'pending') pendingRsvp += 1;
    if (guest.rsvpStatus === 'hadir') {
      attending += 1;
      attendingPax += guest.rsvpPax ?? 1;
    }
  }
  return { total: guests.length, opened, pendingRsvp, attending, attendingPax };
}

/** Potongan data untuk tabel ter-virtualisasi. */
export function visibleSlice<T>(items: readonly T[], start: number, size: number): T[] {
  if (size <= 0) return [];
  return items.slice(Math.max(0, start), Math.max(0, start) + size);
}

export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
}
