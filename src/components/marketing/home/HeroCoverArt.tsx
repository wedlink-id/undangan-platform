/**
 * Ilustrasi lengkung pratinjau hero saat `public/demo/hero.webp` belum ada
 * (docs/ASET-DEMO.md). Digambar sendiri sebagai SVG inline: siluet pasangan
 * berhadapan di dalam lengkung taman, warnanya mengikuti palet tema aktif
 * sehingga tiap tema tetap punya nuansanya sendiri — bukan kotak kosong.
 *
 * Semua bentuk berada di dalam viewBox 300×380 dengan margin aman 16px agar
 * tidak pernah terpotong tepi bingkai ponsel.
 */
export function HeroCoverArt({
  primary,
  accent,
  bg,
}: {
  primary: string;
  accent: string;
  bg: string;
}) {
  return (
    <svg
      aria-hidden="true"
      data-testid="hero-cover-art"
      viewBox="0 0 300 380"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
    >
      <defs>
        <radialGradient id="hero-art-glow" cx="0.5" cy="0.42" r="0.62">
          <stop offset="0" stopColor={accent} stopOpacity="0.42" />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hero-art-veil" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={accent} stopOpacity="0.75" />
          <stop offset="1" stopColor={primary} stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id="hero-art-gown" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={primary} stopOpacity="0.62" />
          <stop offset="1" stopColor={primary} stopOpacity="0.74" />
        </linearGradient>
        <linearGradient id="hero-art-suit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={primary} stopOpacity="0.58" />
          <stop offset="1" stopColor={primary} stopOpacity="0.7" />
        </linearGradient>
      </defs>

      <rect width="300" height="380" fill={bg} />
      <circle cx="150" cy="150" r="132" fill="url(#hero-art-glow)" />

      {/* Lengkung taman (mihrab) — dua garis tipis, seluruhnya di dalam kanvas */}
      <g fill="none">
        <path
          d="M46 380V180a104 104 0 0 1 208 0v200"
          stroke={primary}
          strokeOpacity="0.3"
          strokeWidth="1.5"
        />
        <path
          d="M60 380V186a90 90 0 0 1 180 0v194"
          stroke={accent}
          strokeOpacity="0.45"
          strokeWidth="1"
        />
      </g>

      {/* Bulatan cahaya di belakang pasangan */}
      <circle cx="150" cy="150" r="78" fill={accent} fillOpacity="0.14" />
      <circle cx="150" cy="150" r="78" fill="none" stroke={primary} strokeOpacity="0.18" />

      {/* Kelopak melayang, aman di dalam lengkung */}
      <g fill={accent} fillOpacity="0.45">
        <ellipse cx="88" cy="126" rx="6" ry="3" transform="rotate(-32 88 126)" />
        <ellipse cx="218" cy="104" rx="5" ry="2.6" transform="rotate(28 218 104)" />
        <ellipse cx="232" cy="176" rx="4.4" ry="2.2" transform="rotate(54 232 176)" />
        <ellipse cx="72" cy="196" rx="4.4" ry="2.2" transform="rotate(-58 72 196)" />
      </g>

      {/* Bayangan lantai */}
      <ellipse cx="150" cy="352" rx="98" ry="15" fill={primary} fillOpacity="0.12" />

      {/* Mempelai pria (kiri, sedikit di belakang) */}
      <g>
        <circle cx="112" cy="212" r="21" fill="url(#hero-art-suit)" />
        <path d="M84 352c0-52 8-106 28-106s28 54 28 106Z" fill="url(#hero-art-suit)" />
        <ellipse cx="112" cy="256" rx="25" ry="10" fill={primary} fillOpacity="0.5" />
      </g>

      {/* Mempelai wanita (kanan) dengan veil */}
      <g>
        <path
          d="M188 166c-29 2-42 30-42 60 0 28 5 52 12 74h60c7-22 12-46 12-74 0-30-13-58-42-60Z"
          fill="url(#hero-art-veil)"
        />
        <path
          d="M188 166c-29 2-42 30-42 60 0 28 5 52 12 74h60c7-22 12-46 12-74 0-30-13-58-42-60Z"
          fill="none"
          stroke={bg}
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        <circle cx="188" cy="212" r="20" fill={primary} fillOpacity="0.66" />
        <path d="M156 352c2-52 14-100 32-100s30 48 32 100Z" fill="url(#hero-art-gown)" />
        <ellipse cx="188" cy="258" rx="24" ry="10" fill={primary} fillOpacity="0.58" />
      </g>

      {/* Tangan tergenggam — titik aksen di tengah */}
      <circle cx="150" cy="290" r="7" fill={bg} fillOpacity="0.8" />
      <circle cx="150" cy="290" r="4.2" fill={accent} fillOpacity="0.9" />
    </svg>
  );
}
