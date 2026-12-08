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
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      data-ornament="paper-texture"
      style={{ opacity }}
    >
      <defs>
        <filter id={`paper-${id}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="7" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <pattern id={`paper-tile-${id}`} width="33" height="33" patternUnits="userSpaceOnUse">
          <rect width="33" height="33" filter={`url(#paper-${id})`} />
        </pattern>
      </defs>
      <rect width="100" height="100" fill={`url(#paper-tile-${id})`} />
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
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      data-ornament="grain"
      style={{ opacity }}
    >
      <defs>
        <filter id={`grain-${id}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="11" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <pattern id={`grain-tile-${id}`} width="25" height="25" patternUnits="userSpaceOnUse">
          <rect width="25" height="25" filter={`url(#grain-${id})`} />
        </pattern>
      </defs>
      <rect width="100" height="100" fill={`url(#grain-tile-${id})`} />
    </svg>
  );
}

/** Pola batik kawung: empat bulat telur mengelilingi titik tengah (Jawa). */
export function BatikKawung({ tokens, className, opacity = 0.18 }: OrnamentProps) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 200 200"
      preserveAspectRatio="none"
      data-ornament="batik-kawung"
      style={{ opacity }}
    >
      <defs>
        <pattern id={`kawung-${id}`} width="44" height="44" patternUnits="userSpaceOnUse">
          <g fill="none" stroke={hex(tokens, 'primary')} strokeWidth="1.4">
            <ellipse cx="22" cy="8" rx="9" ry="7" />
            <ellipse cx="22" cy="36" rx="9" ry="7" />
            <ellipse cx="8" cy="22" rx="7" ry="9" />
            <ellipse cx="36" cy="22" rx="7" ry="9" />
          </g>
          <circle cx="22" cy="22" r="1.8" fill={hex(tokens, 'accent')} />
        </pattern>
      </defs>
      <rect width="200" height="200" fill={`url(#kawung-${id})`} />
    </svg>
  );
}

/** Gunungan wayang: puncak meruncing dengan sulur simetris (Jawa). */
export function Gunungan({ tokens, className, opacity = 0.9 }: OrnamentProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 120 160"
      data-ornament="gunungan"
      style={{ opacity }}
    >
      <path
        d="M60 6 C 78 40, 104 74, 104 108 C 104 136, 84 152, 60 152 C 36 152, 16 136, 16 108 C 16 74, 42 40, 60 6 Z"
        fill="none"
        stroke={hex(tokens, 'accent')}
        strokeWidth="2"
      />
      <path
        d="M60 24 C 72 52, 88 82, 88 108 C 88 126, 75 138, 60 138 C 45 138, 32 126, 32 108 C 32 82, 48 52, 60 24 Z"
        fill="none"
        stroke={hex(tokens, 'primary')}
        strokeWidth="1.1"
      />
      <g stroke={hex(tokens, 'primary')} strokeWidth="1" fill="none">
        <path d="M60 52 C 52 70, 46 88, 60 104 C 74 88, 68 70, 60 52 Z" />
        <path d="M44 96 C 50 104, 54 112, 60 118 C 66 112, 70 104, 76 96" />
      </g>
    </svg>
  );
}

/** Lengkung mihrab (ogee) sebagai bingkai foto/cover. */
export function MihrabArch({ tokens, className, opacity = 0.85 }: OrnamentProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 200 280"
      preserveAspectRatio="none"
      data-ornament="mihrab-arch"
      style={{ opacity }}
    >
      <path
        d="M10 270 L10 96 C 10 52, 34 26, 60 14 C 84 3, 116 3, 140 14 C 166 26, 190 52, 190 96 L190 270"
        fill="none"
        stroke={hex(tokens, 'accent')}
        strokeWidth="3"
      />
      <path
        d="M20 270 L20 98 C 20 58, 42 34, 66 23 C 88 13, 112 13, 134 23 C 158 34, 180 58, 180 98 L180 270"
        fill="none"
        stroke={hex(tokens, 'primary')}
        strokeWidth="1"
        strokeDasharray="3 5"
      />
      <circle cx="100" cy="10" r="3.2" fill={hex(tokens, 'accent')} />
    </svg>
  );
}

/** Hilal & bintang kecil (islami). */
export function CrescentStar({ tokens, className, opacity = 0.9 }: OrnamentProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 120 80"
      data-ornament="crescent-star"
      style={{ opacity }}
    >
      <path
        d="M52 8 A 32 32 0 1 0 52 72 A 26 26 0 1 1 52 8 Z"
        fill="none"
        stroke={hex(tokens, 'accent')}
        strokeWidth="2.4"
      />
      <path
        d="M82 26 L86 36 L96 36 L88 43 L91 53 L82 47 L73 53 L76 43 L68 36 L78 36 Z"
        fill={hex(tokens, 'accent')}
      />
      <circle cx="102" cy="20" r="1.6" fill={hex(tokens, 'primary')} />
      <circle cx="16" cy="64" r="1.3" fill={hex(tokens, 'primary')} />
    </svg>
  );
}

/** Cap pos (postmark) bergaya arsip — lingkaran ganda + garis tanggal. */
export function Postmark({ tokens, className, opacity = 0.45 }: OrnamentProps) {
  const color = hex(tokens, 'primary');
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 120 120"
      data-ornament="postmark"
      style={{ opacity }}
    >
      <g fill="none" stroke={color} strokeWidth="1.6">
        <circle cx="60" cy="60" r="54" />
        <circle cx="60" cy="60" r="46" strokeDasharray="2 4" />
        <path d="M24 60 H96" strokeWidth="1" strokeDasharray="4 6" />
        <path d="M24 70 H96" strokeWidth="0.8" strokeDasharray="2 8" />
      </g>
      <g fill={color} fontFamily="inherit" fontSize="7" letterSpacing="1.6">
        <text x="60" y="40" textAnchor="middle">
          POSTKANTOR
        </text>
        <text x="60" y="86" textAnchor="middle">
          ARSIP 01
        </text>
      </g>
      <path d="M40 56 l8 -10 l8 10 l8 -10 l8 10" fill="none" stroke={color} strokeWidth="1.2" />
    </svg>
  );
}

/** Segel lilin (wax seal) bergerigi dengan monogram simpul. */
export function WaxSeal({ tokens, className, opacity = 0.95 }: OrnamentProps) {
  const petals = Array.from({ length: 16 }).map((_, index) => {
    const angle = (index / 16) * Math.PI * 2;
    const x = 60 + Math.cos(angle) * 46;
    const y = 60 + Math.sin(angle) * 46;
    return <circle key={index} cx={x.toFixed(1)} cy={y.toFixed(1)} r="7" />;
  });
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 120 120"
      data-ornament="wax-seal"
      style={{ opacity }}
    >
      <g fill={hex(tokens, 'primary')}>
        {petals}
        <circle cx="60" cy="60" r="44" />
      </g>
      <circle
        cx="60"
        cy="60"
        r="34"
        fill="none"
        stroke={hex(tokens, 'accent')}
        strokeWidth="1.6"
        strokeDasharray="3 4"
      />
      <path
        d="M44 66 C 44 50, 52 44, 60 56 C 68 44, 76 50, 76 66 C 76 74, 68 78, 60 72 C 52 78, 44 74, 44 66 Z"
        fill="none"
        stroke={hex(tokens, 'accent')}
        strokeWidth="1.8"
      />
    </svg>
  );
}

/** Gerbang candi bentar: dua menara terbelah dengan ukiran bertingkat (Bali). */
export function CandiBentar({ tokens, className, opacity = 0.9 }: OrnamentProps) {
  const tower = (dir: 1 | -1) => {
    const flip = dir === 1 ? '' : ' scale(-1,1)';
    return (
      <g transform={`translate(${dir === 1 ? 0 : 200},0)${flip}`}>
        <path
          d="M34 190 L34 96 L44 84 L44 62 L52 50 L60 62 L60 84 L70 96 L70 190"
          fill="none"
          stroke={hex(tokens, 'primary')}
          strokeWidth="2.4"
        />
        <path
          d="M42 118 L62 118 M42 134 L62 134 M42 150 L62 150 M42 166 L62 166"
          stroke={hex(tokens, 'accent')}
          strokeWidth="1.2"
        />
        <path
          d="M52 50 L52 34 L56 28 L60 34 L60 50"
          fill="none"
          stroke={hex(tokens, 'accent')}
          strokeWidth="1.6"
        />
      </g>
    );
  };
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 200 200"
      preserveAspectRatio="xMidYMax meet"
      data-ornament="candi-bentar"
      style={{ opacity }}
    >
      {tower(1)}
      {tower(-1)}
      <circle cx="100" cy="120" r="4" fill={hex(tokens, 'accent')} />
    </svg>
  );
}

/** Karang bentulu: sulur daun melengkung khas ukiran Bali. */
export function KarangBentulu({ tokens, className, opacity = 0.55 }: OrnamentProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 200 120"
      preserveAspectRatio="none"
      data-ornament="karang-bentulu"
      style={{ opacity }}
    >
      <g fill="none" stroke={hex(tokens, 'accent')} strokeWidth="1.6" strokeLinecap="round">
        <path d="M6 108 C 40 96, 62 66, 78 34 C 88 16, 104 14, 116 28" />
        <path d="M194 108 C 160 96, 138 66, 122 34 C 112 16, 96 14, 84 28" />
        <path d="M40 92 C 30 78, 34 64, 48 58" />
        <path d="M160 92 C 170 78, 166 64, 152 58" />
      </g>
      <g fill={hex(tokens, 'primary')} opacity="0.55">
        <ellipse cx="70" cy="44" rx="10" ry="4" transform="rotate(-36 70 44)" />
        <ellipse cx="130" cy="44" rx="10" ry="4" transform="rotate(36 130 44)" />
        <circle cx="100" cy="104" r="3" />
      </g>
    </svg>
  );
}

/** Penjor: bambu melengkung dengan janur dan hasil bumi (Bali). */
export function Penjor({ tokens, className, opacity = 0.7 }: OrnamentProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 80 220"
      preserveAspectRatio="xMidYMax meet"
      data-ornament="penjor"
      style={{ opacity }}
    >
      <path
        d="M14 218 C 14 150, 20 96, 44 48 C 52 32, 62 24, 74 20"
        fill="none"
        stroke={hex(tokens, 'primary')}
        strokeWidth="2.2"
      />
      {[
        { x: 26, y: 168 },
        { x: 30, y: 138 },
        { x: 36, y: 108 },
        { x: 44, y: 80 },
        { x: 56, y: 56 },
        { x: 68, y: 32 },
      ].map(({ x, y }, index) => (
        <path
          key={index}
          d={`M${x} ${y} C ${x + 12} ${y - 4}, ${x + 18} ${y + 10}, ${x + 6} ${y + 14}`}
          fill="none"
          stroke={hex(tokens, 'accent')}
          strokeWidth="1.4"
        />
      ))}
      <circle cx="24" cy="198" r="3" fill={hex(tokens, 'accent')} />
    </svg>
  );
}

/** Kamboja (frangipani) untuk partikel kelopak & hiasan sudut. */
export function Kamboja({ tokens, className, opacity = 0.8 }: OrnamentProps) {
  const petals = [0, 72, 144, 216, 288];
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 100 100"
      data-ornament="kamboja"
      style={{ opacity }}
    >
      {petals.map((angle) => (
        <ellipse
          key={angle}
          cx="50"
          cy="26"
          rx="9"
          ry="18"
          fill={hex(tokens, 'accent')}
          opacity="0.85"
          transform={`rotate(${angle} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="5" fill={hex(tokens, 'primary')} />
    </svg>
  );
}

/** Tirai beludru dua panel dengan lipatan (royal-gold). */
export function VelvetCurtain({ tokens, className, opacity = 1 }: OrnamentProps) {
  const id = useId();
  const folds = Array.from({ length: 9 }).map((_, index) => (
    <rect
      key={index}
      x={index * 12}
      y="0"
      width="6"
      height="200"
      fill={hex(tokens, 'bg')}
      opacity={index % 2 === 0 ? 0.22 : 0.08}
    />
  ));
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 108 200"
      preserveAspectRatio="none"
      data-ornament="velvet-curtain"
      style={{ opacity }}
    >
      <defs>
        <linearGradient id={`curtain-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={hex(tokens, 'primary')} />
          <stop offset="1" stopColor={hex(tokens, 'primary')} stopOpacity="0.75" />
        </linearGradient>
      </defs>
      <rect width="108" height="200" fill={`url(#curtain-${id})`} />
      {folds}
    </svg>
  );
}

/** Bingkai ganda emas (kartu VIP / royal-gold). */
export function GoldFrame({ tokens, className, opacity = 0.85 }: OrnamentProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 200 280"
      preserveAspectRatio="none"
      data-ornament="gold-frame"
      style={{ opacity }}
    >
      <rect
        x="6"
        y="6"
        width="188"
        height="268"
        fill="none"
        stroke={hex(tokens, 'accent')}
        strokeWidth="2"
      />
      <rect
        x="14"
        y="14"
        width="172"
        height="252"
        fill="none"
        stroke={hex(tokens, 'accent')}
        strokeWidth="0.8"
      />
      {[
        [6, 6],
        [194, 6],
        [6, 274],
        [194, 274],
      ].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r="4" fill={hex(tokens, 'accent')} />
        </g>
      ))}
    </svg>
  );
}

/** Sorot panggung sinematik (dark-moody): radial + vignette, tanpa filter. */
export function Spotlight({ tokens, className, opacity = 1 }: OrnamentProps) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 200 200"
      preserveAspectRatio="none"
      data-ornament="spotlight"
      style={{ opacity }}
    >
      <defs>
        <radialGradient id={`spot-${id}`} cx="50%" cy="38%" r="58%">
          <stop offset="0" stopColor={hex(tokens, 'accent')} stopOpacity="0.28" />
          <stop offset="0.55" stopColor={hex(tokens, 'accent')} stopOpacity="0.06" />
          <stop offset="1" stopColor={hex(tokens, 'bg')} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="200" height="200" fill={`url(#spot-${id})`} />
    </svg>
  );
}

/** Rol film: dua baris lubang sproket (dark-moody). */
export function FilmStrip({ tokens, className, opacity = 0.5 }: OrnamentProps) {
  const holes = Array.from({ length: 14 });
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 280 24"
      preserveAspectRatio="none"
      data-ornament="film-strip"
      style={{ opacity }}
    >
      <rect width="280" height="24" fill={hex(tokens, 'primary')} opacity="0.5" />
      {holes.map((_, index) => (
        <rect
          key={index}
          x={index * 20 + 4}
          y="6"
          width="10"
          height="12"
          rx="2"
          fill={hex(tokens, 'bg')}
          opacity="0.85"
        />
      ))}
    </svg>
  );
}

/** Tumpukan polaroid miring (korean-polaroid): bingkai putih + bayangan tipis. */
export function PolaroidStack({ tokens, className, opacity = 0.9 }: OrnamentProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 160 200"
      data-ornament="polaroid-stack"
      style={{ opacity }}
    >
      {[
        { x: 8, y: 22, r: -12, w: 108, h: 128 },
        { x: 30, y: 40, r: 6, w: 108, h: 128 },
        { x: 20, y: 58, r: -3, w: 112, h: 132 },
      ].map((card, index) => (
        <g
          key={index}
          transform={`rotate(${card.r} ${card.x + card.w / 2} ${card.y + card.h / 2})`}
        >
          <rect
            x={card.x}
            y={card.y}
            width={card.w}
            height={card.h}
            rx="3"
            fill={hex(tokens, 'surface')}
            stroke={hex(tokens, 'muted')}
            strokeOpacity="0.35"
          />
          <rect
            x={card.x + 8}
            y={card.y + 8}
            width={card.w - 16}
            height={card.h - 34}
            fill={hex(tokens, 'bg')}
          />
          <rect
            x={card.x + 8}
            y={card.y + card.h - 20}
            width={card.w - 16}
            height="6"
            rx="3"
            fill={hex(tokens, 'accent')}
            opacity="0.5"
          />
        </g>
      ))}
    </svg>
  );
}

/** Gelombang laut berlapis (beach-sunset) — tiga busur, warna dari token. */
export function OceanWave({ tokens, className, opacity = 0.9 }: OrnamentProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 400 120"
      preserveAspectRatio="none"
      data-ornament="ocean-wave"
      style={{ opacity }}
    >
      <path
        d="M0 54 C 60 18, 120 18, 180 54 C 240 90, 300 90, 360 54 C 380 42, 392 36, 400 34 L400 120 L0 120 Z"
        fill={hex(tokens, 'primary')}
        opacity="0.28"
      />
      <path
        d="M0 74 C 70 44, 130 44, 200 74 C 270 104, 330 104, 400 74 L400 120 L0 120 Z"
        fill={hex(tokens, 'primary')}
        opacity="0.42"
      />
      <path
        d="M0 96 C 80 74, 140 74, 210 96 C 280 118, 340 118, 400 96 L400 120 L0 120 Z"
        fill={hex(tokens, 'primary')}
        opacity="0.6"
      />
      <circle cx="318" cy="30" r="12" fill={hex(tokens, 'accent')} opacity="0.55" />
    </svg>
  );
}

/** Peta nama → komponen, dipakai tema untuk memilih ornamen dari manifest. */
export const ORNAMENTS = {
  'batik-parang': BatikParang,
  'batik-kawung': BatikKawung,
  gunungan: Gunungan,
  arabesque: Arabesque,
  'mihrab-arch': MihrabArch,
  'crescent-star': CrescentStar,
  carving: Carving,
  'floral-spray': FloralSpray,
  'leaf-vine': LeafVine,
  'paper-texture': PaperTexture,
  postmark: Postmark,
  'wax-seal': WaxSeal,
  'wood-texture': WoodTexture,
  grain: GrainOverlay,
  'candi-bentar': CandiBentar,
  'karang-bentulu': KarangBentulu,
  penjor: Penjor,
  kamboja: Kamboja,
  curtain: VelvetCurtain,
  'gold-frame': GoldFrame,
  spotlight: Spotlight,
  'film-strip': FilmStrip,
  'polaroid-stack': PolaroidStack,
  'ocean-wave': OceanWave,
} as const;

export type OrnamentName = keyof typeof ORNAMENTS;
