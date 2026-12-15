import type { SVGProps } from 'react';

/**
 * Maskot asisten "Kak Tera" — ORISINAL, dibuat sendiri sebagai SVG sederhana.
 * Bentuknya amplop bersayap daun (bukan burung hantu atau maskot produk lain),
 * memakai dua warna tema (merah muda + krem) dan garis tebal supaya kontras AA.
 */
export function Mascot({
  className,
  decorative = false,
  ...props
}: SVGProps<SVGSVGElement> & { decorative?: boolean }) {
  return (
    <svg
      viewBox="0 0 96 96"
      width={72}
      height={72}
      className={className}
      role={decorative ? 'presentation' : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : 'Kak Tera, maskot asisten undangan'}
      {...props}
    >
      {/* Sayap daun kiri & kanan */}
      <path
        d="M14 50C6 44 4 32 10 24c10 2 18 10 20 22-5 4-10 5-16 4Z"
        fill="#bbf7d0"
        stroke="#166534"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M82 50c8-6 10-18 4-26-10 2-18 10-20 22 5 4 10 5 16 4Z"
        fill="#bbf7d0"
        stroke="#166534"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Badan amplop */}
      <rect
        x="20"
        y="28"
        width="56"
        height="44"
        rx="12"
        fill="#fff1f2"
        stroke="#9f1239"
        strokeWidth="3"
      />
      <path
        d="M22 34l26 20 26-20"
        fill="none"
        stroke="#9f1239"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Mata ramah + pipi */}
      <circle cx="38" cy="50" r="3.2" fill="#4c0519" />
      <circle cx="58" cy="50" r="3.2" fill="#4c0519" />
      <path
        d="M44 58c2.5 2.4 5.5 2.4 8 0"
        fill="none"
        stroke="#9f1239"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="31" cy="56" r="2.6" fill="#fda4af" opacity="0.9" />
      <circle cx="65" cy="56" r="2.6" fill="#fda4af" opacity="0.9" />

      {/* Kaki kecil */}
      <path d="M36 72v6M60 72v6" stroke="#9f1239" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
