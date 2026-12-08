/**
 * Analitik konversi (docs/14 §8). Memakai Vercel Analytics bila tersedia
 * (`window.va`), dan tidak melakukan apa pun di lingkungan lain — tanpa
 * dependensi tambahan, tanpa cookie iklan, dan tanpa data pribadi tamu.
 * Yang dicatat hanya nama event dan asal tombol.
 */
export type ConversionEvent =
  | 'create_invitation_click'
  | 'plan_select'
  | 'whatsapp_click'
  | 'theme_preview_click'
  | 'review_submit'
  | 'vendor_calc_use';

type VaQueue = { (...args: unknown[]): void } & { q?: unknown[][] };

export function track(event: ConversionEvent, props?: Record<string, string | number>): void {
  if (typeof window === 'undefined') return;
  const wa = (window as Window & { va?: VaQueue }).va;
  if (typeof wa !== 'function') return;
  try {
    wa('event', { name: event, ...props });
  } catch {
    // Analitik tidak boleh merusak halaman.
  }
}
