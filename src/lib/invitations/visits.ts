/**
 * Statistik kunjungan undangan dari data nyata (`invitation_views` di Supabase,
 * array view bertimestamp di repository mock). Tidak ada angka contoh: hari
 * tanpa kunjungan ditampilkan sebagai nol.
 */
export interface ViewRow {
  /** ISO timestamp kunjungan. */
  createdAt: string;
}

export interface DailyViews {
  /** `YYYY-MM-DD` menurut zona undangan (WIB/WITA/WIT). */
  date: string;
  dayLabel: string;
  count: number;
}

export interface VisitStats {
  total: number;
  uniqueDays: number;
  peak: number;
  days: DailyViews[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

const DAY_LABEL = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

/** Tanggal lokal (bukan UTC) supaya "hari ini" cocok dengan yang dilihat pengguna. */
function dateKey(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Kelompokkan kunjungan per hari untuk `days` hari terakhir (1 = hari ini).
 * `now` bisa diinjeksi untuk tes.
 */
export function aggregateVisits(rows: ViewRow[], days: number, now: Date = new Date()): VisitStats {
  const span = Math.max(1, Math.min(90, Math.trunc(days)));
  const buckets = new Map<string, number>();
  const order: Array<{ key: string; dayLabel: string }> = [];

  for (let index = span - 1; index >= 0; index -= 1) {
    const date = new Date(now.getTime() - index * DAY_MS);
    const key = dateKey(date);
    buckets.set(key, 0);
    order.push({ key, dayLabel: DAY_LABEL[date.getDay()] ?? '' });
  }

  let total = 0;
  for (const row of rows) {
    const parsed = new Date(row.createdAt);
    if (Number.isNaN(parsed.getTime())) continue;
    const key = dateKey(parsed);
    const current = buckets.get(key);
    if (current === undefined) continue;
    buckets.set(key, current + 1);
    total += 1;
  }

  const list = order.map((item) => ({
    date: item.key,
    dayLabel: item.dayLabel,
    count: buckets.get(item.key) ?? 0,
  }));

  return {
    total,
    uniqueDays: list.filter((item) => item.count > 0).length,
    peak: list.reduce((max, item) => Math.max(max, item.count), 0),
    days: list,
  };
}
