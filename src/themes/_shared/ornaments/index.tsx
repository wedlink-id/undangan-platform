'use client';

import { useId } from 'react';
import type { ThemeTokens } from '@/themes/_core/contract';

/**
 * Ornamen prosedural (docs/12 §3 & docs/19 §A) — SVG parametrik yang membaca
 * token warna tema, jadi satu keluarga tema tetap unik tanpa aset raster.
 * Semua komponen murni (tanpa state) dan aman untuk SSR.
 */

export interface OrnamentProps {
  tokens: ThemeTokens;
  className?: string;
  opacity?: number;
}

const hex = (tokens: ThemeTokens, key: keyof ThemeTokens['colors']): string => tokens.colors[key];

/** Pola batik parang: deretan diagonal bergelombang (Jawa). */
export function BatikParang({ tokens, className, opacity = 0.18 }: OrnamentProps) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 200 200"
      preserveAspectRatio="none"
      data-ornament="batik-parang"
      style={{ opacity }}
    >
      <defs>
        <pattern id={`parang-${id}`} width="40" height="40" patternUnits="userSpaceOnUse">
          <path
            d="M-5 35 C 8 10, 18 10, 20 20 C 22 30, 32 30, 45 5"
            fill="none"
            stroke={hex(tokens, 'primary')}
            strokeWidth="2.4"
          />
          <path
            d="M-5 45 C 8 20, 18 20, 20 30 C 22 40, 32 40, 45 15"
            fill="none"
            stroke={hex(tokens, 'accent')}
            strokeWidth="1.2"
          />
        </pattern>
      </defs>
      <rect width="200" height="200" fill={`url(#parang-${id})`} />
    </svg>
  );
}

/** Pola bintang 8 segi (arabesque) berulang. */
export function Arabesque({ tokens, className, opacity = 0.16 }: OrnamentProps) {
  const id = useId();
  const star =
    'M20 2 L24 12 L35 9 L28 18 L38 24 L27 26 L30 37 L20 30 L10 37 L13 26 L2 24 L12 18 L5 9 L16 12 Z';
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 200 200"
      preserveAspectRatio="none"
      data-ornament="arabesque"
      style={{ opacity }}
    >
      <defs>
        <pattern id={`arab-${id}`} width="52" height="52" patternUnits="userSpaceOnUse">
          <path d={star} fill="none" stroke={hex(tokens, 'accent')} strokeWidth="1.3" />
          <circle cx="41" cy="41" r="1.6" fill={hex(tokens, 'primary')} />
        </pattern>
      </defs>
      <rect width="200" height="200" fill={`url(#arab-${id})`} />
    </svg>
  );
}

/** Ukiran lengkung simetris (gebyok/karang bentulu). */
export function Carving({ tokens, className, opacity = 0.22 }: OrnamentProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 240 120"
      data-ornament="carving"
      style={{ opacity }}
    >
      <g fill="none" stroke={hex(tokens, 'accent')} strokeWidth="1.6" strokeLinecap="round">
        <path d="M10 96 C 46 96, 52 40, 86 40 C 112 40, 120 66, 120 96" />
        <path d="M230 96 C 194 96, 188 40, 154 40 C 128 40, 120 66, 120 96" />
        <path d="M36 96 C 62 96, 66 62, 92 62" />
        <path d="M204 96 C 178 96, 174 62, 148 62" />
        <circle cx="120" cy="22" r="4" fill={hex(tokens, 'primary')} stroke="none" />
      </g>
    </svg>
  );
}

/** Rangkaian bunga & daun untuk sudut section. */
export function FloralSpray({ tokens, className, opacity = 0.5 }: OrnamentProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 160 160"
      data-ornament="floral-spray"
      style={{ opacity }}
    >
      <g fill="none" stroke={hex(tokens, 'primary')} strokeWidth="1.4" strokeLinecap="round">
        <path d="M12 148 C 44 128, 66 100, 78 62" />
        <path d="M40 122 C 30 108, 30 96, 40 86" />
        <path d="M58 104 C 70 96, 78 96, 86 102" />
      </g>
      <g fill={hex(tokens, 'accent')} opacity="0.9">
        <ellipse cx="40" cy="84" rx="9" ry="4.5" transform="rotate(-28 40 84)" />
        <ellipse cx="88" cy="102" rx="9" ry="4.5" transform="rotate(18 88 102)" />
      </g>
      <g fill={hex(tokens, 'primary')}>
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse
            key={angle}
            cx="78"
            cy="44"
            rx="7"
            ry="13"
            transform={`rotate(${angle} 78 52)`}
          />
        ))}
        <circle cx="78" cy="52" r="4.5" fill={hex(tokens, 'accent')} />
      </g>
    </svg>
  );
}

/** Sulur daun sederhana (rustic/botanical). */
export function LeafVine({ tokens, className, opacity = 0.4 }: OrnamentProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 220 80"
      data-ornament="leaf-vine"
      style={{ opacity }}
    >
      <path
        d="M4 40 C 48 4, 92 76, 136 40 C 164 18, 196 26, 216 40"
        fill="none"
        stroke={hex(tokens, 'primary')}
        strokeWidth="1.5"
      />
      {[24, 58, 92, 126, 160, 194].map((x, index) => (
        <ellipse
          key={x}
          cx={x}
          cy={index % 2 === 0 ? 30 : 50}
          rx="11"
          ry="5"
          fill={hex(tokens, 'accent')}
          transform={`rotate(${index % 2 === 0 ? -24 : 24} ${x} ${index % 2 === 0 ? 30 : 50})`}
        />
      ))}
    </svg>
  );
}

/** Tekstur kertas halus (feTurbulence ringan). */
export function PaperTexture({
  className,
  opacity = 0.06,
}: Omit<OrnamentProps, 'tokens'> & { tokens?: ThemeTokens }) {
  const id = useId();
  return (
    <svg aria-hidden="true" className={className} data-ornament="paper-texture" style={{ opacity }}>
      <filter id={`paper-${id}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="7" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#paper-${id})`} />
    </svg>
  );
}

/** Tekstur kayu: grain vertikal + serat. */
export function WoodTexture({ tokens, className, opacity = 0.12 }: OrnamentProps) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 400 400"
      preserveAspectRatio="none"
      data-ornament="wood-texture"
      style={{ opacity }}
    >
      <defs>
        <filter id={`wood-${id}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.02 0.6" numOctaves="4" seed="3" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <pattern id={`wood-lines-${id}`} width="26" height="26" patternUnits="userSpaceOnUse">
          <path
            d="M0 26 C 8 18, 6 8, 13 0"
            fill="none"
            stroke={hex(tokens, 'primary')}
            strokeWidth="0.6"
          />
        </pattern>
      </defs>
      <rect width="400" height="400" filter={`url(#wood-${id})`} />
      <rect width="400" height="400" fill={`url(#wood-lines-${id})`} />
    </svg>
  );
}

/** Grain film untuk tema gelap/sinematik. */
export function GrainOverlay({
  className,
  opacity = 0.08,
}: Omit<OrnamentProps, 'tokens'> & { tokens?: ThemeTokens }) {
  const id = useId();
  return (
    <svg aria-hidden="true" className={className} data-ornament="grain" style={{ opacity }}>
      <filter id={`grain-${id}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="11" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#grain-${id})`} />
    </svg>
  );
}

/** Peta nama → komponen, dipakai tema untuk memilih ornamen dari manifest. */
export const ORNAMENTS = {
  'batik-parang': BatikParang,
  arabesque: Arabesque,
  carving: Carving,
  'floral-spray': FloralSpray,
  'leaf-vine': LeafVine,
  'paper-texture': PaperTexture,
  'wood-texture': WoodTexture,
  grain: GrainOverlay,
} as const;

export type OrnamentName = keyof typeof ORNAMENTS;
