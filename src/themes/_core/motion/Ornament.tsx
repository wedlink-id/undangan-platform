'use client';

import { cn } from '@/lib/utils';

export type OrnamentPreset = 'botanical' | 'flourish' | 'hairline' | 'arch' | 'leaf';

export interface OrnamentProps {
  preset?: OrnamentPreset;
  className?: string;
  color?: string;
  /** Ayunkan pelan (docs/06 §3: rotate ±2°, 6–10 dtk). */
  sway?: boolean;
  flip?: boolean;
}

/**
 * Ornamen SVG (pengganti Lottie ketika aset .lottie belum tersedia).
 * Semua bentuk digambar dengan stroke/fill memakai currentColor agar mengikuti
 * token warna tema.
 */
export function Ornament({
  preset = 'flourish',
  className,
  color = 'currentColor',
  sway = false,
  flip = false,
}: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      focusable="false"
      className={cn(
        'pointer-events-none',
        sway && 'motion-safe:animate-[ornament-sway_9s_ease-in-out_infinite_alternate]',
        flip && 'scale-x-[-1]',
        className,
      )}
      style={{ color }}
    >
      {preset === 'botanical' ? <Botanical /> : null}
      {preset === 'flourish' ? <Flourish /> : null}
      {preset === 'hairline' ? <Hairline /> : null}
      {preset === 'arch' ? <Arch /> : null}
      {preset === 'leaf' ? <Leaf /> : null}
    </svg>
  );
}

function Botanical() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
      <path d="M20 180C55 140 70 105 80 60" />
      <path d="M80 60c-14 4-24 14-26 28 14-2 24-12 26-28Z" fill="currentColor" fillOpacity="0.12" />
      <path d="M62 96c-16-2-28 4-34 16 14 6 28 2 34-16Z" fill="currentColor" fillOpacity="0.12" />
      <path d="M74 78c12-8 26-8 38 0-10 12-26 12-38 0Z" fill="currentColor" fillOpacity="0.12" />
      <path d="M56 120c14-6 28-2 36 8-12 10-28 6-36-8Z" fill="currentColor" fillOpacity="0.12" />
      <circle cx="80" cy="52" r="7" />
      <circle cx="92" cy="40" r="5" />
      <circle cx="70" cy="38" r="4" />
    </g>
  );
}

function Flourish() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round">
      <path
        d="M100 30c0 40-24 60-24 90 0 22 14 36 24 50 10-14 24-28 24-50 0-30-24-50-24-90Z"
        opacity="0.55"
      />
      <path d="M60 100c-18-6-32 2-40 16 18 8 34 2 40-16Z" opacity="0.5" />
      <path d="M140 100c18-6 32 2 40 16-18 8-34 2-40-16Z" opacity="0.5" />
      <circle cx="100" cy="34" r="3" fill="currentColor" stroke="none" />
      <circle cx="100" cy="168" r="2" fill="currentColor" stroke="none" />
    </g>
  );
}

function Hairline() {
  return (
    <g stroke="currentColor" strokeWidth="0.75" fill="none">
      <path d="M0 100h200" />
      <circle cx="100" cy="100" r="5" />
      <path d="M84 100h-18M134 100h18" />
    </g>
  );
}

function Arch() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="0.8">
      <path d="M30 190V92a70 70 0 0 1 140 0v98" />
      <path d="M44 190V94a56 56 0 0 1 112 0v96" opacity="0.6" />
      <path d="M100 26v164" opacity="0.25" />
    </g>
  );
}

function Leaf() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
      <path
        d="M100 170C60 140 60 80 100 30c40 50 40 110 0 140Z"
        fill="currentColor"
        fillOpacity="0.08"
      />
      <path d="M100 40v126" opacity="0.5" />
      <path
        d="M100 70c-12 6-20 16-24 28M100 96c-12 6-20 16-24 28M100 70c12 6 20 16 24 28M100 96c12 6 20 16 24 28"
        opacity="0.45"
      />
    </g>
  );
}

export interface LottieOrnamentProps {
  preset?: OrnamentPreset;
  className?: string;
  color?: string;
  sway?: boolean;
}

/**
 * Pengganti `lottie-react` sampai aset `.lottie` tersedia: ornamen SVG dengan
 * gerakan ayun lambat. Saat file Lottie asli dibuat (docs/07 §4), komponen ini
 * diisi dynamic import `lottie-react` — API pemanggil tidak berubah.
 */
export function LottieOrnament({ preset, className, color, sway = true }: LottieOrnamentProps) {
  return <Ornament preset={preset} className={className} color={color} sway={sway} />;
}
