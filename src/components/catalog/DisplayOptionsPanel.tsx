'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { ThemeOptionDef, ThemeOptionValues } from '@/themes/_core/options';
import { toOptionsJson } from '@/themes/_core/options';

/**
 * Panel "Atur tampilan" di halaman demo (Fase 25C, docs/21 §2).
 *
 * Perubahan diterapkan lewat URL (`?opsi=`), sehingga pratinjau yang dirender
 * server langsung ikut berubah tanpa menyimpan state kembar di klien. Pilihan
 * yang sama dibawa ke `/design/buat/[slug]` saat pengguna menekan
 * "Buat undangan".
 */
export function DisplayOptionsPanel({
  slug,
  variantId,
  defs,
  values,
}: {
  slug: string;
  variantId?: string;
  defs: ThemeOptionDef[];
  values: ThemeOptionValues;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ThemeOptionValues>(values);

  const set = (key: string, value: string | number | boolean) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) setDraft(values);
  };

  const apply = () => {
    const params = new URLSearchParams();
    if (variantId) params.set('varian', variantId);
    params.set('opsi', toOptionsJson(draft));
    router.replace(`/design/coba/${slug}?${params.toString()}`, { scroll: false });
    setOpen(false);
  };

  const createHref = `/design/buat/${slug}?opsi=${encodeURIComponent(toOptionsJson(draft))}`;

  return (
    <div className="fixed inset-x-0 bottom-4 z-[70] mx-auto w-full max-w-[480px] px-3">
      {open ? (
        <div
          className="mb-2 space-y-3 rounded-2xl bg-white p-4 text-black shadow-2xl"
          data-testid="display-options-panel"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Atur tampilan</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              data-testid="display-options-close"
              className="min-h-9 rounded-lg px-2 text-xs underline"
            >
              Tutup
            </button>
          </div>

          {defs.map((def) => (
            <label key={def.key} className="block text-xs">
              <span className="font-medium">{def.label}</span>
              {def.type === 'color' ? (
                <input
                  type="color"
                  value={String(draft[def.key] ?? def.default)}
                  onChange={(event) => set(def.key, event.target.value)}
                  data-testid={`option-${def.key}`}
                  className="mt-1 block h-9 w-full rounded-lg border border-black/15"
                />
              ) : def.type === 'range' ? (
                <input
                  type="range"
                  min={def.min ?? 0}
                  max={def.max ?? 100}
                  value={Number(draft[def.key] ?? def.default)}
                  onChange={(event) => set(def.key, Number(event.target.value))}
                  data-testid={`option-${def.key}`}
                  className="mt-1 block w-full"
                />
              ) : def.type === 'toggle' ? (
                <input
                  type="checkbox"
                  checked={Boolean(draft[def.key] ?? def.default)}
                  onChange={(event) => set(def.key, event.target.checked)}
                  data-testid={`option-${def.key}`}
                  className="mt-1 block size-4"
                />
              ) : (
                <select
                  value={String(draft[def.key] ?? def.default)}
                  onChange={(event) => set(def.key, event.target.value)}
                  data-testid={`option-${def.key}`}
                  className="mt-1 min-h-9 w-full rounded-lg border border-black/15 px-2"
                >
                  {(def.choices ?? []).map((choice) => (
                    <option key={choice.value} value={choice.value}>
                      {choice.label}
                    </option>
                  ))}
                </select>
              )}
              {def.hint ? <span className="text-muted mt-0.5 block">{def.hint}</span> : null}
            </label>
          ))}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={apply}
              data-testid="display-options-apply"
              className="min-h-11 rounded-xl bg-black px-4 text-xs font-semibold text-white"
            >
              Terapkan perubahan
            </button>
            <a
              href={createHref}
              data-testid="display-options-create"
              className="min-h-11 rounded-xl border border-black/15 px-4 text-xs leading-[2.75rem] font-semibold"
            >
              Buat undangan dengan tampilan ini
            </a>
          </div>
          <p className="text-[0.62rem] text-black/50">
            Ini hanya demo. Konfigurasi lengkap tersedia setelah masuk.
          </p>
        </div>
      ) : null}

      <button
        type="button"
        onClick={toggle}
        data-testid="display-options-toggle"
        className="mx-auto block min-h-11 rounded-full bg-black/85 px-5 text-xs font-semibold text-white shadow-xl"
      >
        Atur tampilan
      </button>
    </div>
  );
}
