'use client';

import { checkPalette } from '@/lib/color/contrast';
import { DraftStatusBar } from '@/components/editor/DraftStatusBar';
import { Labeled, Select } from '@/components/editor/fields';
import { fontOptionsForRole, type FontRole } from '@/lib/theme-options';
import { cn } from '@/lib/utils';
import { useDraftStore } from '@/stores/draft-store';
import type { MotionIntensity, ThemeTokens } from '@/themes/_core/contract';

const COLOR_KEYS = ['primary', 'accent', 'bg', 'surface', 'text', 'muted'] as const;
const COLOR_LABEL: Record<(typeof COLOR_KEYS)[number], string> = {
  primary: 'Aksen utama',
  accent: 'Aksen kedua',
  bg: 'Latar',
  surface: 'Permukaan kartu',
  text: 'Teks utama',
  muted: 'Teks redup',
};

const MOTIONS: Array<{ value: MotionIntensity; label: string; hint: string }> = [
  { value: 'low', label: 'Rendah', hint: 'Hanya fade halus' },
  { value: 'medium', label: 'Sedang', hint: 'Parallax ringan' },
  { value: 'high', label: 'Tinggi', hint: 'Partikel & 3D' },
];

export function DesignControls({ tokens }: { tokens: ThemeTokens }) {
  const draft = useDraftStore((state) => state.draft);
  const setDesign = useDraftStore((state) => state.setDesign);
  if (!draft) return null;

  const colors = {
    primary: draft.design.colors?.primary ?? tokens.colors.primary,
    accent: draft.design.colors?.accent ?? tokens.colors.accent,
    bg: draft.design.colors?.bg ?? tokens.colors.bg,
    surface: draft.design.colors?.surface ?? tokens.colors.surface,
    text: draft.design.colors?.text ?? tokens.colors.text,
    muted: draft.design.colors?.muted ?? tokens.colors.muted,
  };

  const checks = checkPalette(colors);
  const motion = draft.design.motion ?? tokens.motion.intensity;

  const setColor = (key: (typeof COLOR_KEYS)[number], value: string): void => {
    setDesign((design) => ({
      ...design,
      colors: { ...design.colors, [key]: value },
    }));
  };

  const setFont = (role: FontRole, stack: string): void => {
    setDesign((design) => ({ ...design, fonts: { ...design.fonts, [role]: stack } }));
  };

  return (
    <div className="space-y-4" data-testid="design-controls">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Warna</h2>
          <p className="text-muted text-xs">Kontras dicek otomatis (WCAG AA).</p>
        </div>
        <DraftStatusBar />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {COLOR_KEYS.map((key) => (
          <div
            key={key}
            className="flex items-center gap-2 rounded-xl border border-black/5 bg-white/70 p-2"
          >
            <input
              type="color"
              aria-label={`Pilih ${COLOR_LABEL[key]}`}
              value={colors[key]}
              onChange={(event) => setColor(key, event.target.value)}
              className="h-8 w-9 cursor-pointer rounded border border-black/10 bg-transparent"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[0.7rem] font-medium">{COLOR_LABEL[key]}</p>
              <input
                aria-label={`Kode hex ${COLOR_LABEL[key]}`}
                value={colors[key]}
                maxLength={7}
                onChange={(event) => setColor(key, event.target.value)}
                className="text-muted w-full bg-transparent font-mono text-[0.7rem] outline-none"
              />
            </div>
          </div>
        ))}
      </div>

      <ul className="space-y-1" data-testid="contrast-report">
        {checks.map((check) => (
          <li
            key={check.pair}
            className={cn(
              'flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-1 text-[0.7rem]',
              check.level === 'pass'
                ? 'bg-emerald-50 text-emerald-700'
                : check.level === 'large'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-red-50 text-red-700',
            )}
            role={check.level === 'fail' ? 'alert' : undefined}
          >
            <span>{check.pair}</span>
            <span className="font-medium">
              {check.ratio ?? '—'}:1 · {check.message}
            </span>
          </li>
        ))}
      </ul>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold">Font</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {(['display', 'script', 'body'] as FontRole[]).map((role) => (
            <Labeled
              key={role}
              label={role === 'display' ? 'Judul' : role === 'script' ? 'Nama (script)' : 'Teks'}
            >
              <Select
                aria-label={`Font ${role}`}
                value={draft.design.fonts?.[role] ?? tokens.fonts[role] ?? tokens.fonts.display}
                onChange={(event) => setFont(role, event.target.value)}
              >
                {fontOptionsForRole(role).map((option) => (
                  <option key={option.key} value={option.stack}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Labeled>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold">Intensitas animasi</h2>
        <div className="flex flex-wrap gap-2">
          {MOTIONS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={motion === item.value}
              data-testid={`motion-${item.value}`}
              onClick={() => setDesign((design) => ({ ...design, motion: item.value }))}
              className={cn(
                'rounded-xl border px-3 py-2 text-left text-xs',
                motion === item.value
                  ? 'border-[#e11d48] bg-[#e11d48]/5'
                  : 'border-black/10 bg-white',
              )}
            >
              <span className="block font-semibold">{item.label}</span>
              <span className="text-muted text-[0.65rem]">{item.hint}</span>
            </button>
          ))}
        </div>
        <p className="text-muted text-[0.65rem]">
          Pengguna dengan preferensi <em>reduced motion</em> selalu mendapat animasi rendah.
        </p>
      </div>

      <button
        type="button"
        onClick={() => setDesign(() => ({}))}
        data-testid="reset-design"
        className="rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold"
      >
        Reset ke default tema
      </button>
    </div>
  );
}
