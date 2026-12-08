/**
 * Kontak & tautan eksternal. Nomor WhatsApp diambil dari env agar tidak
 * mengarang nomor; tanpa env, wa.me membuka pemilih kontak WhatsApp.
 */
function normalizeWa(raw: string | undefined): string {
  const digits = (raw ?? '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  return digits.startsWith('62')
    ? digits
    : digits.startsWith('0')
      ? `62${digits.slice(1)}`
      : digits;
}

// Nomor CS katalog (docs/12 §2.9). NEXT_PUBLIC_WHATSAPP_NUMBER diutamakan,
// NEXT_PUBLIC_WA_ADMIN dipertahankan untuk konfigurasi lama.
const ADMIN_WA = normalizeWa(
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? process.env.NEXT_PUBLIC_WA_ADMIN,
);

export const WHATSAPP_ADMIN = ADMIN_WA;

export const DESIGN_CUSTOM_WA = ADMIN_WA
  ? `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(
      'Halo, saya ingin diskusi desain undangan custom.',
    )}`
  : `https://wa.me/?text=${encodeURIComponent('Halo, saya ingin diskusi desain undangan custom.')}`;

export function waLinkFor(message: string): string {
  return ADMIN_WA
    ? `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;
}
