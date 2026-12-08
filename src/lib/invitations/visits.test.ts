import { describe, expect, it } from 'vitest';
import { aggregateVisits } from '@/lib/invitations/visits';

const NOW = new Date('2026-06-12T10:00:00+07:00');

function isoDaysAgo(days: number, hour = 9): string {
  const date = new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

describe('aggregateVisits', () => {
  it('tanpa kunjungan tetap mengembalikan deret hari bernilai nol', () => {
    const stats = aggregateVisits([], 7, NOW);
    expect(stats.days).toHaveLength(7);
    expect(stats.total).toBe(0);
    expect(stats.peak).toBe(0);
    expect(stats.uniqueDays).toBe(0);
    expect(stats.days.every((day) => day.count === 0)).toBe(true);
  });

  it('menghitung hari terakhir sebagai hari ini', () => {
    const stats = aggregateVisits([{ createdAt: isoDaysAgo(0) }], 7, NOW);
    const last = stats.days[stats.days.length - 1];
    expect(last?.count).toBe(1);
    expect(stats.total).toBe(1);
    expect(stats.peak).toBe(1);
  });

  it('mengabaikan kunjungan di luar rentang', () => {
    const stats = aggregateVisits(
      [{ createdAt: isoDaysAgo(0) }, { createdAt: isoDaysAgo(20) }],
      7,
      NOW,
    );
    expect(stats.total).toBe(1);
  });

  it('mengelompokkan beberapa kunjungan pada hari yang sama', () => {
    const stats = aggregateVisits(
      [
        { createdAt: isoDaysAgo(2) },
        { createdAt: isoDaysAgo(2, 15) },
        { createdAt: isoDaysAgo(1) },
      ],
      7,
      NOW,
    );
    expect(stats.total).toBe(3);
    expect(stats.uniqueDays).toBe(2);
    expect(stats.peak).toBe(2);
  });

  it('mengabaikan timestamp rusak', () => {
    const stats = aggregateVisits([{ createdAt: 'bukan-tanggal' }], 7, NOW);
    expect(stats.total).toBe(0);
  });

  it('membatasi rentang 1–90 hari', () => {
    expect(aggregateVisits([], 0, NOW).days).toHaveLength(1);
    expect(aggregateVisits([], 200, NOW).days).toHaveLength(90);
  });
});
