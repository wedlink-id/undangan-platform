'use client';

import { useState, useTransition } from 'react';
import { createClientAccountAction, type CreateClientResult } from '@/features/vendor/actions';

/**
 * Vendor membuat akun klien (docs/17 §2). Kata sandi sementara ditampilkan
 * sekali setelah akun dibuat — vendor wajib meneruskannya ke klien.
 */
export function CreateClientForm() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<CreateClientResult | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (): void => {
    setResult(null);
    startTransition(async () => {
      const response = await createClientAccountAction({ fullName, email });
      setResult(response);
      if (response.status === 'ok') {
        setFullName('');
        setEmail('');
      }
    });
  };

  return (
    <section className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold">Tambah klien</h2>
      <p className="text-muted mt-1 text-[0.7rem]">
        Akun klien dibuat di sini, lalu Anda bisa membuat undangan untuknya. Klien tidak melihat
        harga modal Anda.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="text-[0.68rem] font-semibold">
          Nama klien
          <input
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Nama mempelai / klien"
            data-testid="client-name"
            className="mt-1 min-h-11 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-[0.68rem] font-semibold">
          Email klien
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="klien@email.com"
            data-testid="client-email"
            className="mt-1 min-h-11 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
          />
        </label>
      </div>
      <button
        type="button"
        onClick={submit}
        disabled={pending || fullName.trim().length < 2 || !email.includes('@')}
        data-testid="client-create"
        className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
      >
        {pending ? 'Membuat…' : 'Buat akun klien'}
      </button>

      {result ? (
        <div
          role="status"
          data-testid="client-result"
          className={
            'mt-3 rounded-xl px-3 py-2 text-[0.7rem] ' +
            (result.status === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700')
          }
        >
          <p>{result.message}</p>
          {result.temporaryPassword ? (
            <p className="mt-1 font-mono text-[0.68rem]" data-testid="client-temp-password">
              Kata sandi sementara: {result.temporaryPassword}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
