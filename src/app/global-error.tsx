'use client';

import { useEffect } from 'react';
import { reportError } from '@/lib/monitoring/sentry';

/** Fallback bila layout akar sendiri gagal (harus memuat <html>/<body>). */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void reportError(error, { tags: { scope: 'global-error' } });
  }, [error]);

  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          padding: 24,
          fontFamily: 'system-ui, sans-serif',
          textAlign: 'center',
        }}
      >
        <h1 style={{ fontSize: 22, margin: 0 }}>Ada gangguan sebentar</h1>
        <p style={{ color: '#6b5d63', fontSize: 14, maxWidth: 360 }}>
          Muat ulang halaman ini. Bila masih gagal, hubungi kami lewat WhatsApp di halaman kontak.
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            borderRadius: 999,
            border: 0,
            background: '#e11d48',
            color: '#fff',
            padding: '12px 20px',
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          Coba lagi
        </button>
      </body>
    </html>
  );
}
