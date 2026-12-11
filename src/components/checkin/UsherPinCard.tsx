'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, Badge, Card } from '@/components/ui/card';
import { setUsherPinAction } from '@/features/checkin/usher-actions';

interface Props {
  invitationId: string;
  slug: string;
  hasPin: boolean;
}

/**
 * Pengaturan PIN usher (Fase 20A lanjutan).
 *
 * Pemilik menentukan PIN 6 digit supaya panitia bisa check-in dari HP mereka
 * sendiri tanpa akun platform. PIN disimpan sebagai hash di server; layar ini
 * hanya tahu apakah PIN sudah diatur.
 */
export function UsherPinCard({ invitationId, slug, hasPin }: Props) {
  const [pin, setPin] = useState('');
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const save = (value: string): void => {
    setNotice(null);
    startTransition(async () => {
      try {
        const result = await setUsherPinAction({ invitationId, pin: value });
        setNotice({ tone: result.ok ? 'success' : 'error', text: result.message });
        if (result.ok) setPin('');
      } catch {
        setNotice({ tone: 'error', text: 'Gagal menyimpan PIN. Coba lagi.' });
      }
    });
  };

  return (
    <Card className="space-y-2" data-testid="usher-pin-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Akses usher (PIN acara)</h2>
        <Badge tone={hasPin ? 'primary' : 'muted'}>{hasPin ? 'Aktif' : 'Belum diatur'}</Badge>
      </div>
      <p className="text-muted text-xs">
        Beri panitia PIN 6 digit agar mereka bisa check-in dari HP sendiri lewat{' '}
        <code className="rounded bg-black/5 px-1">/usher/{slug}</code>. Tanpa PIN, hanya akun
        pemilik yang bisa membuka halaman check-in.
      </p>

      {notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null}

      <div className="flex flex-wrap items-end gap-2">
        <label className="text-[0.62rem]">
          PIN baru
          <input
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            placeholder="6 digit"
            data-testid="usher-pin-new"
            className="mt-1 block w-28 rounded-lg border border-black/10 px-2 py-2 text-center font-mono text-sm tracking-[0.3em]"
          />
        </label>
        <Button
          size="sm"
          onClick={() => save(pin)}
          disabled={pending || pin.length !== 6}
          data-testid="usher-pin-save"
        >
          Simpan PIN
        </Button>
        {hasPin ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => save('')}
            disabled={pending}
            data-testid="usher-pin-clear"
          >
            Hapus PIN
          </Button>
        ) : null}
        <a
          href={`/usher/${slug}`}
          target="_blank"
          rel="noreferrer"
          className="text-primary text-xs underline underline-offset-4"
          data-testid="usher-link"
        >
          Buka aplikasi usher
        </a>
      </div>
    </Card>
  );
}
