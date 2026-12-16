'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createVendorProfileAction } from '@/features/vendor/actions';

/** Reseller lama yang belum punya profil usaha melengkapinya di sini. */
export function VendorSignupForm() {
  const router = useRouter();
  const [businessName, setBusinessName] = useState('');
  const [slug, setSlug] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (): void => {
    setStatus(null);
    startTransition(async () => {
      const result = await createVendorProfileAction({ businessName, slug });
      setStatus({ ok: result.status === 'ok', message: result.message });
      if (result.status === 'ok') router.push('/mitra');
    });
  };

  return (
    <div className="rounded-card space-y-3 border border-black/5 bg-white p-4 shadow-sm">
      <label className="block text-[0.68rem] font-semibold">
        Nama usaha
        <input
          value={businessName}
          onChange={(event) => setBusinessName(event.target.value)}
          data-testid="vendor-signup-name"
          className="mt-1 min-h-11 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
        />
      </label>
      <label className="block text-[0.68rem] font-semibold">
        Slug portofolio
        <input
          value={slug}
          onChange={(event) => setSlug(event.target.value.toLowerCase())}
          placeholder="nama-usaha"
          data-testid="vendor-signup-slug"
          className="mt-1 min-h-11 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
        />
      </label>
      <button
        type="button"
        onClick={submit}
        disabled={pending || businessName.trim().length < 3 || slug.trim().length < 3}
        data-testid="vendor-signup-submit"
        className="inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
      >
        {pending ? 'Menyimpan…' : 'Simpan profil usaha'}
      </button>
      {status ? (
        <p
          role="status"
          data-testid="vendor-signup-status"
          className={status.ok ? 'text-xs text-emerald-600' : 'text-xs text-red-600'}
        >
          {status.message}
        </p>
      ) : null}
    </div>
  );
}
