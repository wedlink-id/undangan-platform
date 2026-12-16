'use client';

import { checkPalette } from '@/lib/color/contrast';
import { DraftStatusBar } from '@/components/editor/DraftStatusBar';
import { Labeled, Select } from '@/components/editor/fields';
import { fontOptionsForRole, type FontRole } from '@/lib/theme-options';
import { cn } from '@/lib/utils';
import { useDraftStore } from '@/stores/draft-store';
import { applyColorway, colorwaySwatches } from '@/themes/_core/tokens';
import { SECTION_LABEL, presetsFor } from '@/themes/_core/layouts';
import type { MotionIntensity, ThemeManifest } from '@/themes/_core/contract';
import type { SectionKey } from '@/types/section-data';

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

export function DesignControls({
  manifest,
  coupleNames,
}: {
  manifest: ThemeManifest;
  /** Nama mempelai untuk pratinjau font (docs/15 §8). */
  coupleNames?: { bride: string; groom: string };
}) {
  const draft = useDraftStore((state) => state.draft);
  const setDesign = useDraftStore((state) => state.setDesign);
  if (!draft) return null;

  // Varian warna menjadi dasar; override manual warna/font di bawah tetap menang.
  const tokens = applyColorway(manifest.defaultTokens, manifest.colorways, draft.design.colorwayId);
  const activeColorway = draft.design.colorwayId ?? manifest.colorways?.[0]?.id;
  const layoutSections = (Object.keys(manifest.layouts ?? {}) as SectionKey[]).filter(
    (section) => presetsFor(manifest, section).length > 0,
  );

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
      <div className="space-y-2" data-testid="colorway-picker">
        <h2 className="text-sm font-semibold">Varian warna</h2>
        <p className="text-muted text-xs">
          Satu keluarga tema, banyak suasana. Konten undangan tidak berubah saat varian ditukar.
        </p>
        <div className="flex flex-wrap gap-2">
          {(manifest.colorways ?? []).map((colorway) => {
            const active = activeColorway === colorway.id;
            return (
              <button
                key={colorway.id}
                type="button"
                aria-pressed={active}
                data-testid={`colorway-${colorway.id}`}
                onClick={() => setDesign((design) => ({ ...design, colorwayId: colorway.id }))}
                className={cn(
                  'inline-flex min-h-11 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs',
                  active ? 'border-[#e11d48] bg-[#e11d48]/5' : 'border-black/10 bg-white',
                )}
              >
                <span className="flex items-center gap-1">
                  {colorwaySwatches(colorway)
                    .slice(0, 3)
                    .map((color) => (
                      <span
                        key={color}
                        aria-hidden="true"
                        className="size-3 rounded-full border border-black/10"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                </span>
                <span className="font-medium">{colorway.name}</span>
              </button>
            );
          })}
        </div>
      </div>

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
              className="h-11 w-11 cursor-pointer rounded border border-black/10 bg-transparent"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[0.7rem] font-medium">{COLOR_LABEL[key]}</p>
              <input
                aria-label={`Kode hex ${COLOR_LABEL[key]}`}
                value={colors[key]}
                maxLength={7}
                onChange={(event) => setColor(key, event.target.value)}
                className="text-muted min-h-11 w-full bg-transparent font-mono text-[0.7rem] outline-none"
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
              <p
                className="mt-1 truncate text-sm"
                data-testid={`font-preview-${role}`}
                style={{
                  fontFamily:
                    draft.design.fonts?.[role] ?? tokens.fonts[role] ?? tokens.fonts.display,
                }}
              >
                {coupleNames?.bride || 'Mempelai'} &amp; {coupleNames?.groom || 'Mempelai'}
              </p>
            </Labeled>
          ))}
        </div>
        <p className="text-muted text-[0.68rem]">
          Pratinjau memakai nama mempelai dari undangan ini, supaya Anda melihat hasil aslinya.
        </p>
      </div>

      <div className="rounded-xl border border-dashed border-black/15 bg-white/60 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <h2 className="text-sm font-semibold">Background per bagian</h2>
          <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[0.5rem] font-semibold tracking-wide text-amber-800 uppercase">
            🔒 Eksklusif
          </span>
        </div>
        <p className="text-muted mt-1 text-[0.68rem] leading-relaxed">
          Gambar latar berbeda untuk cover, hero, dan penutup belum aktif. Sementara ini latar
          mengikuti tema dan varian warna yang Anda pilih.
        </p>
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

      {layoutSections.length > 0 ? (
        <div className="space-y-3" data-testid="layout-picker">
          <div>
            <h2 className="text-sm font-semibold">Tata letak per section</h2>
            <p className="text-muted text-xs">
              Setiap section punya beberapa preset. Hanya preset yang didukung tema ini yang tampil;
              konten tetap sama.
            </p>
          </div>
          {layoutSections.map((section) => {
            const presets = presetsFor(manifest, section);
            const selected = draft.design.layouts?.[section] ?? presets[0]?.id ?? '';
            return (
              <Labeled
                key={section}
                label={SECTION_LABEL[section] ?? section}
                htmlFor={`layout-${section}`}
                hint={presets.find((preset) => preset.id === selected)?.hint}
              >
                <Select
                  id={`layout-${section}`}
                  data-testid={`layout-${section}`}
                  value={selected}
                  onChange={(event) => {
                    const value = event.target.value;
                    setDesign((design) => ({
                      ...design,
                      layouts: { ...design.layouts, [section]: value },
                    }));
                  }}
                >
                  {presets.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </Select>
              </Labeled>
            );
          })}
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setDesign(() => ({}))}
        data-testid="reset-design"
        className="inline-flex min-h-11 items-center rounded-xl border border-black/10 bg-white px-3 text-xs font-semibold"
      >
        Reset ke default tema
      </button>
    </div>
  );
}
