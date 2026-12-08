'use client';

import { useState } from 'react';
import { useDraftStore } from '@/stores/draft-store';
import type { InvitationDesign } from '@/types/dto';

const COLOR_KEYS = ['primary', 'accent', 'bg', 'surface', 'text', 'muted'] as const;
const FONT_KEYS = ['display', 'body', 'script'] as const;
const HEX = /^#[0-9a-f]{6}$/i;

interface ParsedDesign {
  design: InvitationDesign;
  warnings: string[];
}

/**
 * Validasi manual (tanpa `any`) untuk JSON impor. Kunci yang tidak dikenal
 * dibuang supaya file asing tidak bisa menyelipkan properti ke database.
 */
function parseDesignJson(raw: string): ParsedDesign | { error: string } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { error: 'JSON tidak valid. Periksa tanda kutip dan koma.' };
  }
  if (!data || typeof data !== 'object') return { error: 'Isi harus berupa objek JSON.' };

  const source = data as Record<string, unknown>;
  const design: InvitationDesign = {};
  const warnings: string[] = [];

  if (source.colors && typeof source.colors === 'object') {
    const colors: Partial<Record<(typeof COLOR_KEYS)[number], string>> = {};
    for (const key of COLOR_KEYS) {
      const value = (source.colors as Record<string, unknown>)[key];
      if (typeof value === 'string' && HEX.test(value)) colors[key] = value.toLowerCase();
      else if (value !== undefined) warnings.push(`Warna "${key}" dilewati (harus #rrggbb).`);
    }
    design.colors = colors;
  }

  if (source.fonts && typeof source.fonts === 'object') {
    const fonts: Partial<Record<(typeof FONT_KEYS)[number], string>> = {};
    for (const key of FONT_KEYS) {
      const value = (source.fonts as Record<string, unknown>)[key];
      if (typeof value === 'string' && value.length > 0 && value.length <= 40) fonts[key] = value;
      else if (value !== undefined) warnings.push(`Font "${key}" dilewati.`);
    }
    design.fonts = fonts;
  }

  if (typeof source.motion === 'string' && ['low', 'medium', 'high'].includes(source.motion)) {
    design.motion = source.motion as InvitationDesign['motion'];
  } else if (source.motion !== undefined) {
    warnings.push('Intensitas animasi dilewati (low/medium/high).');
  }

  if (typeof source.colorwayId === 'string' && source.colorwayId.length <= 40) {
    design.colorwayId = source.colorwayId;
  }

  if (source.layouts && typeof source.layouts === 'object') {
    const layouts: Record<string, string> = {};
    for (const [key, value] of Object.entries(source.layouts as Record<string, unknown>)) {
      if (typeof value === 'string' && value.length <= 60) layouts[key] = value;
    }
    design.layouts = layouts;
  }

  const unknownKeys = Object.keys(source).filter(
    (key) => !['colors', 'fonts', 'motion', 'colorwayId', 'layouts'].includes(key),
  );
  if (unknownKeys.length > 0)
    warnings.push(`Kunci tak dikenal diabaikan: ${unknownKeys.join(', ')}.`);

  return { design, warnings };
}

/**
 * Kustom lanjutan (docs/15 §3): ekspor/impor pengaturan desain sebagai JSON dan
 * reset ke default tema. Hanya token yang aman (warna, font, intensitas,
 * varian, preset) — tidak ada CSS mentah yang bisa merusak tema.
 */
export function AdvancedDesign({ themeSlug }: { themeSlug: string }) {
  const draft = useDraftStore((state) => state.draft);
  const setDesign = useDraftStore((state) => state.setDesign);
  const [text, setText] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  if (!draft) return null;

  const current = JSON.stringify({ ...draft.design, themeSlug }, null, 2);

  const apply = (): void => {
    const parsed = parseDesignJson(text);
    if ('error' in parsed) {
      setMessage(parsed.error);
      setWarnings([]);
      return;
    }
    setDesign(() => parsed.design);
    setWarnings(parsed.warnings);
    setMessage('Pengaturan diterapkan. Simpan untuk memakainya.');
  };

  const reset = (): void => {
    setDesign(() => ({}));
    setWarnings([]);
    setMessage('Dikembalikan ke default tema. Simpan untuk memakainya.');
  };

  const download = (): void => {
    const blob = new Blob([current], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `desain-${themeSlug}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage('Berkas JSON diunduh.');
  };

  return (
    <div className="space-y-3" data-testid="advanced-design">
      <div>
        <h2 className="text-sm font-semibold">Kustom lanjutan</h2>
        <p className="text-muted mt-0.5 text-[0.72rem] leading-relaxed">
          Ekspor pengaturan desain untuk disimpan, atau tempel JSON untuk memakai pengaturan lain.
          Hanya warna (#rrggbb), font, intensitas animasi, varian warna, dan preset tata letak yang
          diterima.
        </p>
      </div>

      <div className="rounded-xl bg-black/[0.03] p-2">
        <pre className="max-h-40 overflow-auto text-[0.65rem] leading-relaxed">{current}</pre>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void navigator.clipboard?.writeText(current)}
          className="rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold"
        >
          Salin JSON
        </button>
        <button
          type="button"
          onClick={download}
          data-testid="design-export"
          className="rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold"
        >
          Ekspor berkas
        </button>
        <button
          type="button"
          onClick={reset}
          data-testid="design-reset"
          className="rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold"
        >
          Reset ke default tema
        </button>
      </div>

      <label className="block text-xs font-semibold" htmlFor="design-json">
        Impor JSON
      </label>
      <textarea
        id="design-json"
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={6}
        placeholder={'{\n  "colors": { "primary": "#e11d48" }\n}'}
        data-testid="design-import-input"
        className="w-full rounded-xl border border-black/10 px-3 py-2 font-mono text-[0.7rem]"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={apply}
          data-testid="design-import"
          disabled={text.trim().length === 0}
          className="rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          Terapkan
        </button>
        {message ? (
          <p role="status" data-testid="design-message" className="text-muted text-[0.7rem]">
            {message}
          </p>
        ) : null}
      </div>

      {warnings.length > 0 ? (
        <ul className="rounded-xl bg-amber-50 px-3 py-2 text-[0.68rem] text-amber-900">
          {warnings.map((warning) => (
            <li key={warning}>• {warning}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
