'use client';

import { cn } from '@/lib/utils';

export type DemoArtVariant = 'portrait' | 'scene' | 'gallery';

/**
 * Seni pengganti foto demo (docs/ASET-DEMO.md).
 *
 * Dipakai saat foto asli di `public/demo/` belum ada: siluet pasangan bergaya
 * lembut, ornamen lengkung, dan monogram. Warna diambil dari token tema
 * (`--c-primary`, `--c-accent`, `--c-bg`) sehingga setiap keluarga tema punya
 * nuansa sendiri tanpa perlu aset raster. Karena SVG-nya inline, tidak ada
 * permintaan jaringan dan tidak ada kotak abu-abu.
 */
export function DemoArt({
  variant = 'scene',
  monogram,
  className,
  label,
}: {
  variant?: DemoArtVariant;
  monogram?: string;
  className?: string;
  /** Nama tema/pasangan untuk lapisan tipografi halus (opsional). */
  label?: string;
}) {
  const id = `demo-art-${variant}`;

  return (
    <svg
      aria-hidden="true"
      data-testid="demo-art"
      data-variant={variant}
      viewBox="0 0 300 400"
      preserveAspectRatio="xMidYMid slice"
      className={cn('absolute inset-0 size-full', className)}
      style={{ color: 'var(--c-primary)' }}
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--c-bg)' }} />
          <stop offset="0.55" style={{ stopColor: 'var(--c-accent)', stopOpacity: 0.28 }} />
          <stop offset="1" style={{ stopColor: 'var(--c-primary)', stopOpacity: 0.32 }} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.34" r="0.55">
          <stop offset="0" style={{ stopColor: 'var(--c-bg)', stopOpacity: 0.92 }} />
          <stop offset="1" style={{ stopColor: 'var(--c-bg)', stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id={`${id}-veil`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--c-accent)', stopOpacity: 0.55 }} />
          <stop offset="1" style={{ stopColor: 'var(--c-primary)', stopOpacity: 0.45 }} />
        </linearGradient>
      </defs>

      <rect width="300" height="400" fill={`url(#${id}-bg)`} />
      <circle cx="150" cy="140" r="150" fill={`url(#${id}-glow)`} />

      {/* Lengkung ornamen: bingkai mihrab/garden arch */}
      <g fill="none" stroke="currentColor" strokeOpacity="0.28">
        <path d="M46 400V176a104 104 0 0 1 208 0v224" strokeWidth="1.6" />
        <path d="M66 400V182a84 84 0 0 1 168 0v218" strokeWidth="1" strokeOpacity="0.2" />
      </g>

      {variant === 'portrait' ? <Portrait monogram={monogram} id={id} /> : null}
      {variant === 'scene' ? <Scene id={id} monogram={monogram} /> : null}
      {variant === 'gallery' ? <GalleryArt /> : null}

      {label ? (
        <text
          x="150"
          y="384"
          textAnchor="middle"
          style={{ fill: 'var(--c-text)', fontFamily: 'var(--f-script)' }}
          fontSize="15"
          opacity="0.5"
        >
          {label}
        </text>
      ) : null}
    </svg>
  );
}

/** Potret satu orang (mempelai) — dipakai kartu mempelai. */
function Portrait({ monogram, id }: { monogram?: string; id: string }) {
  return (
    <g>
      <ellipse cx="150" cy="352" rx="86" ry="18" fill="currentColor" opacity="0.1" />
      {/* veil */}
      <path
        d="M150 96c-44 0-70 34-70 78 0 40 10 74 26 106h88c16-32 26-66 26-106 0-44-26-78-70-78Z"
        fill={`url(#${id}-veil)`}
        opacity="0.5"
      />
      {/* head + shoulders */}
      <circle cx="150" cy="166" r="30" fill="currentColor" opacity="0.42" />
      <path d="M96 300c4-46 24-74 54-74s50 28 54 74Z" fill="currentColor" opacity="0.34" />
      <circle cx="150" cy="166" r="30" fill="none" stroke="var(--c-bg)" strokeOpacity="0.4" />
      {monogram ? (
        <text
          x="150"
          y="236"
          textAnchor="middle"
          style={{ fill: 'var(--c-text)', fontFamily: 'var(--f-script)' }}
          fontSize="42"
          opacity="0.55"
        >
          {monogram}
        </text>
      ) : null}
    </g>
  );
}

/** Dua siluet berhadapan — dipakai hero foto pasangan. */
function Scene({ id, monogram }: { id: string; monogram?: string }) {
  return (
    <g>
      {/* matahari/taman glow */}
      <circle cx="150" cy="150" r="74" fill="var(--c-accent)" opacity="0.32" />
      <circle cx="150" cy="150" r="74" fill="none" stroke="currentColor" strokeOpacity="0.3" />
      <ellipse cx="150" cy="366" rx="118" ry="20" fill="currentColor" opacity="0.12" />

      {/* mempelai pria */}
      <g fill="currentColor" opacity="0.4">
        <circle cx="118" cy="182" r="22" />
        <path d="M88 352c2-62 12-104 30-104s28 42 30 104Z" />
      </g>
      {/* mempelai wanita + veil */}
      <path
        d="M182 140c-30 0-44 24-44 52 0 26 6 48 14 68h60c8-20 14-42 14-68 0-28-14-52-44-52Z"
        fill={`url(#${id}-veil)`}
        opacity="0.65"
      />
      <g fill="currentColor" opacity="0.46">
        <circle cx="182" cy="176" r="23" />
        <path d="M148 356c4-66 16-110 34-110s30 44 34 110Z" />
      </g>
      {/* tangan tergenggam */}
      <circle cx="150" cy="264" r="8" fill="var(--c-bg)" opacity="0.65" />

      {monogram ? (
        <text
          x="150"
          y="82"
          textAnchor="middle"
          style={{ fill: 'var(--c-text)', fontFamily: 'var(--f-script)' }}
          fontSize="30"
          opacity="0.5"
        >
          {monogram}
        </text>
      ) : null}
    </g>
  );
}

/** Latar galeri: lengkung, kelopak, dan bingkai — tanpa figur. */
function GalleryArt() {
  return (
    <g>
      <circle cx="150" cy="190" r="96" fill="none" stroke="currentColor" strokeOpacity="0.22" />
      <circle cx="150" cy="190" r="128" fill="none" stroke="currentColor" strokeOpacity="0.12" />
      {[0, 60, 120, 180, 240, 300].map((angle) => {
        const rad = (angle * Math.PI) / 180;
        const x = 150 + Math.cos(rad) * 96;
        const y = 190 + Math.sin(rad) * 96;
        return (
          <g key={angle}>
            <circle cx={x} cy={y} r="9" fill="var(--c-accent)" opacity="0.55" />
            <circle
              cx={x}
              cy={y}
              r="15"
              fill="none"
              stroke="var(--c-accent)"
              strokeOpacity="0.35"
            />
          </g>
        );
      })}
      <path d="M150 138c16 18 16 42 0 60-16-18-16-42 0-60Z" fill="var(--c-accent)" opacity="0.5" />
    </g>
  );
}
