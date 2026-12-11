'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Alert, Card } from '@/components/ui/card';
import { usherSignInAction } from '@/features/checkin/usher-actions';

interface Props {
  slug: string;
  /** Nama acara dari konten undangan, untuk memastikan usher membuka acara yang benar. */
  coupleTitle: string;
}

/**
 * Gerbang PIN usher (Fase 20A lanjutan).
 *
 * Usher tidak punya akun: cukup PIN 6 digit dari pemilik undangan. Setelah
 * benar, server memasang cookie bertanda tangan yang hanya berlaku untuk
 * undangan ini selama 12 jam.
 */
export function UsherGate({ slug, coupleTitle }: Props) {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [name, setName] = useState('');
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const submit = (event: React.FormEvent): void => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const result = await usherSignInAction({ slug, pin, name });
        if (!result.ok) {
          setError(result.message);
          return;
        }
        setPin('');
        router.refresh();
      } catch {
        setError('Gagal menghubungi server. Coba lagi.');
      }
    });
  };

  return (
    <Card className="space-y-3" data-testid="usher-gate">
      <div>
        <p className="text-muted text-[0.62rem] tracking-[0.18em] uppercase">Aplikasi usher</p>
        <h1 className="font-display text-lg">{coupleTitle}</h1>
        <p className="text-muted mt-1 text-xs">
          Masukkan PIN acara dari pemilik undangan. Perangkat ini akan tetap masuk selama 12 jam.
        </p>
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}

      <form onSubmit={submit} className="space-y-2">
        <label htmlFor="usher-pin" className="text-xs font-semibold">
          PIN usher (6 digit)
        </label>
        <input
          id="usher-pin"
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="••••••"
          data-testid="usher-pin-input"
          className="w-full rounded-xl border border-black/10 px-3 py-3 text-center font-mono text-2xl tracking-[0.4em]"
        />

        <label htmlFor="usher-name" className="text-xs font-semibold">
          Nama usher (opsional)
        </label>
        <input
          id="usher-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="mis. Rina"
          data-testid="usher-name-input"
          className="w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
        />

        <Button
          type="submit"
          disabled={pending || pin.length !== 6}
          data-testid="usher-pin-submit"
          className="w-full"
        >
          {pending ? 'Memeriksa…' : 'Masuk'}
        </Button>
      </form>

      <p className="text-muted text-[0.62rem]">
        PIN diatur pemilik di halaman <strong>Buku tamu hari H</strong> pada dasbor undangan.
      </p>
    </Card>
  );
}
