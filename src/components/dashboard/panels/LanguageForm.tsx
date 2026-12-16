'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateSettingsAction } from '@/features/invitations/dashboard-actions';
import { Button } from '@/components/ui/button';
import type { Lang } from '@/types/dto';

/**
 * Sub-menu Bahasa (docs/15 §5). Menyimpan pilihan bahasa undangan lewat server
 * action yang sudah ada; terjemahan otomatis menyusul di Fase 17 dan ditulis
 * apa adanya, bukan tombol palsu.
 */
export function LanguageForm({
  invitationId,
  lang,
  bilingual,
  planLabel,
}: {
  invitationId: string;
  lang: Lang;
  bilingual: boolean;
  planLabel: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState<Lang>(lang);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);

  const save = async (next: Lang): Promise<void> => {
    setValue(next);
    setStatus('saving');
    setMessage(null);
    const result = await updateSettingsAction({ invitationId, lang: next });
    if (result.status === 'saved') {
      setStatus('saved');
      router.refresh();
      return;
    }
    setStatus('error');
    setMessage(result.status === 'error' ? result.message : 'Gagal menyimpan bahasa.');
  };

  return (
    <div className="space-y-3" data-testid="language-form">
      <div className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold">Bahasa undangan</p>
        <p className="text-muted mt-1 text-[0.7rem]">
          Teks baku (label tombol, sapaan tamu) mengikuti pilihan ini.
        </p>
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Bahasa undangan">
          {(
            [
              { value: 'id' as Lang, label: 'Indonesia' },
              { value: 'en' as Lang, label: 'English' },
            ] satisfies Array<{ value: Lang; label: string }>
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={value === option.value}
              data-testid={`language-${option.value}`}
              disabled={!bilingual && option.value === 'en'}
              onClick={() => void save(option.value)}
              className={
                'inline-flex min-h-11 items-center rounded-xl border px-3 text-xs font-semibold ' +
                (value === option.value
                  ? 'border-[#e11d48]/30 bg-[#e11d48]/10 text-[#be123c]'
                  : 'text-ink/75 border-black/10 bg-white disabled:opacity-45')
              }
            >
              {option.label}
              {!bilingual && option.value === 'en' ? ' 🔒' : ''}
            </button>
          ))}
        </div>
        {!bilingual ? (
          <p className="text-muted mt-2 text-[0.68rem]">
            Dua bahasa (ID/EN) termasuk paket Eksklusif ke atas. Paket Anda: {planLabel}.
          </p>
        ) : null}
        {status === 'saved' ? (
          <p role="status" className="mt-2 text-[0.7rem] font-medium text-emerald-600">
            Bahasa tersimpan.
          </p>
        ) : null}
        {message ? (
          <p role="alert" className="mt-2 text-[0.7rem] font-medium text-red-600">
            {message}
          </p>
        ) : null}
      </div>

      <div className="rounded-card border border-dashed border-black/15 bg-white/60 p-4">
        <p className="text-xs font-semibold">Terjemahan otomatis & edit per bagian</p>
        <p className="text-muted mt-1 text-[0.7rem] leading-relaxed">
          Tombol “Terjemahkan ulang” (LLM) dan penyuntingan hasil terjemahan per bagian belum aktif.
          Sampai fitur itu siap, teks yang Anda tulis dipakai untuk kedua bahasa.
        </p>
        <Button variant="outline" size="sm" className="mt-2" disabled>
          Terjemahkan ulang (segera)
        </Button>
      </div>
    </div>
  );
}
