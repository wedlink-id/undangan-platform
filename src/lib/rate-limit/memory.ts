/**
 * Rate limit berbasis memori (fallback bila Upstash belum dikonfigurasi).
 * Fixed window sederhana: hitungan di-reset setelah `windowMs`.
 * Catatan: per-proses, jadi pada serverless multi-instance hanya penjaga kasar —
 * produksi memakai Upstash (lihat `upstash.ts`).
 */

interface Bucket {
  count: number;
  resetAt: number;
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}

const GLOBAL_KEY = '__ud_rate_limit_buckets__';

function buckets(): Map<string, Bucket> {
  const holder = globalThis as typeof globalThis & { [GLOBAL_KEY]?: Map<string, Bucket> };
  if (!holder[GLOBAL_KEY]) holder[GLOBAL_KEY] = new Map<string, Bucket>();
  return holder[GLOBAL_KEY];
}

let lastSweep = 0;

function sweep(now: number): void {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, bucket] of buckets()) {
    if (bucket.resetAt <= now) buckets().delete(key);
  }
}

export function memoryRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): RateLimitResult {
  sweep(now);
  const store = buckets();
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    store.set(key, { count: 1, resetAt });
    return { success: true, limit, remaining: Math.max(0, limit - 1), resetAt };
  }

  existing.count += 1;
  const remaining = Math.max(0, limit - existing.count);
  return {
    success: existing.count <= limit,
    limit,
    remaining,
    resetAt: existing.resetAt,
  };
}

/** Untuk test: kosongkan semua bucket. */
export function resetMemoryRateLimit(): void {
  buckets().clear();
  lastSweep = 0;
}
