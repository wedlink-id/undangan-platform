/**
 * Pelaporan error opsional (Fase 14). Aktif hanya bila `SENTRY_DSN` diisi.
 * Tidak memakai SDK berat: error dikirim sebagai envelope HTTP ke Sentry Store
 * API, sehingga bundle & build tetap sama saat DSN kosong.
 * Ganti ke `@sentry/nextjs` bila nanti butuh sourcemap/tracing penuh.
 */
export interface ReportContext {
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
}

function parseDsn(dsn: string): { endpoint: string; key: string } | null {
  try {
    const url = new URL(dsn);
    const segments = url.pathname.split('/').filter(Boolean);
    const project = segments.pop();
    const key = url.username;
    if (!project || !key) return null;
    return { endpoint: `${url.protocol}//${url.host}/api/${project}/envelope/`, key };
  } catch {
    return null;
  }
}

/** Kirim error ke Sentry bila DSN tersedia. Tidak pernah melempar error. */
export async function reportError(error: unknown, context: ReportContext = {}): Promise<void> {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  const parsed = parseDsn(dsn);
  if (!parsed) return;

  const normalized = error instanceof Error ? error : new Error(String(error));
  const eventId = `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
  const event = {
    event_id: eventId,
    timestamp: new Date().toISOString(),
    platform: 'javascript',
    level: 'error',
    environment: process.env.NODE_ENV,
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    tags: context.tags ?? {},
    extra: context.extra ?? {},
    exception: {
      values: [{ type: normalized.name, value: normalized.message }],
    },
  };

  const envelope = [
    JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString() }),
    JSON.stringify({ type: 'event' }),
    JSON.stringify(event),
  ].join('\n');

  try {
    await fetch(parsed.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-sentry-envelope',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${parsed.key}, sentry_client=undangan-digital/1.0`,
      },
      body: envelope,
      keepalive: true,
    });
  } catch {
    // Pelaporan tidak boleh mengganggu pengguna.
  }
}
