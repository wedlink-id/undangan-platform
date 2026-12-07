'use client';

import { useRef, useState } from 'react';
import type { UploadKind } from '@/lib/upload/validate';
import { cn } from '@/lib/utils';

export interface ImageUploadProps {
  invitationId: string;
  kind: UploadKind;
  value: string;
  onChange: (url: string) => void;
  label: string;
  hint?: string;
  aspect?: 'square' | 'portrait' | 'wide';
  accept?: string;
  testId?: string;
}

const ASPECT: Record<NonNullable<ImageUploadProps['aspect']>, string> = {
  square: 'aspect-square',
  portrait: 'aspect-[3/4]',
  wide: 'aspect-video',
};

/**
 * Upload ke `/api/upload` (sharp → WebP, EXIF dibuang di server).
 * Menampilkan progres, error validasi dari server, dan pratinjau.
 */
export function ImageUpload({
  invitationId,
  kind,
  value,
  onChange,
  label,
  hint,
  aspect = 'square',
  accept = 'image/jpeg,image/png,image/webp',
  testId,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.set('invitationId', invitationId);
      body.set('kind', kind);
      body.set('file', file);
      const response = await fetch('/api/upload', { method: 'POST', body });
      const json: unknown = await response.json().catch(() => null);
      const parsed =
        json && typeof json === 'object' && 'url' in json && typeof json.url === 'string'
          ? { url: json.url, error: null }
          : {
              url: null,
              error:
                json &&
                typeof json === 'object' &&
                'error' in json &&
                typeof json.error === 'string'
                  ? json.error
                  : 'Gagal mengunggah berkas.',
            };
      if (!response.ok || !parsed.url) {
        setError(parsed.error ?? 'Gagal mengunggah berkas.');
        return;
      }
      onChange(parsed.url);
    } catch {
      setError('Koneksi gagal saat mengunggah.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium">{label}</p>
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'relative w-24 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-black/[0.03]',
            ASPECT[aspect],
          )}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- pratinjau unggahan lokal, ukuran dinamis
            <img src={value} alt={label} className="h-full w-full object-cover" />
          ) : (
            <span className="text-muted absolute inset-0 grid place-items-center text-[0.6rem]">
              Belum ada
            </span>
          )}
        </div>

        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              data-testid={testId}
              className="rounded-xl border border-black/10 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
            >
              {busy ? 'Mengunggah…' : value ? 'Ganti foto' : 'Unggah foto'}
            </button>
            {value ? (
              <button
                type="button"
                onClick={() => onChange('')}
                className="text-muted rounded-xl px-2 py-1.5 text-xs"
              >
                Hapus
              </button>
            ) : null}
          </div>
          {hint ? <p className="text-muted text-[0.65rem] leading-snug">{hint}</p> : null}
          {error ? (
            <p className="text-[0.68rem] text-red-600" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        data-testid={testId ? `${testId}-input` : undefined}
        accept={accept}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />
    </div>
  );
}
