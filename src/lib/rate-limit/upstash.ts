import { env } from '@/lib/env';
import type { RateLimitResult } from '@/lib/rate-limit/memory';

/**
 * Rate limit via Upstash Redis REST (tanpa SDK tambahan).
 * INCR atomik; EXPIRE hanya dipasang saat hitungan pertama.
 */
export async function upstashRateLimit(
  key: string,
  limit: number,
  windowSec: number,
  now = Date.now(),
): Promise<RateLimitResult | null> {
  const baseUrl = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!baseUrl || !token) return null;

  const redisKey = `ud:rl:${key}`;
  const auth = { Authorization: `Bearer ${token}` };

  try {
    const incrResponse = await fetch(`${baseUrl}/incr/${encodeURIComponent(redisKey)}`, {
      method: 'POST',
      headers: auth,
      cache: 'no-store',
    });
    if (!incrResponse.ok) return null;
    const incrBody = (await incrResponse.json()) as { result?: number };
    const count = incrBody.result;
    if (typeof count !== 'number') return null;

    if (count === 1) {
      await fetch(`${baseUrl}/expire/${encodeURIComponent(redisKey)}/${windowSec}`, {
        method: 'POST',
        headers: auth,
        cache: 'no-store',
      });
    }

    return {
      success: count <= limit,
      limit,
      remaining: Math.max(0, limit - count),
      resetAt: now + windowSec * 1000,
    };
  } catch {
    return null;
  }
}
