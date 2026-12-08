'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { reportError } from '@/lib/monitoring/sentry';

/** Halaman error runtime: pesan jelas, tanpa menampilkan stack ke pengguna. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void reportError(error, { tags: { scope: 'app-error', digest: error.digest ?? '' } });
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-center gap-5 px-6 py-16 text-center">
      <p className="text-muted text-[0.65rem] tracking-[0.3em] uppercase">Undangan Digital</p>
      <h1 className="font-display text-3xl leading-tight">Ada gangguan sebentar</h1>
      <p className="text-muted text-sm leading-relaxed">
        Halaman ini gagal dimuat. Coba muat ulang; kalau masih terjadi, hubungi kami dan sebutkan
        kode di bawah supaya bisa ditelusuri.
      </p>
      {error.digest ? (
        <code className="rounded-lg bg-black/5 px-2 py-1 text-[0.7rem]">Kode: {error.digest}</code>
      ) : null}

      <div className="flex flex-col gap-2 pt-2">
        <button
          type="button"
          onClick={reset}
          className="bg-primary inline-flex min-h-11 items-center justify-center rounded-full px-6 text-sm font-semibold text-white"
        >
          Coba lagi
        </button>
        <Link href="/" className="text-muted text-xs underline underline-offset-4">
          Kembali ke beranda
        </Link>
      </div>
    </main>
  );
}
