/**
 * Helper tampilan vendor (docs/17). Dipakai halaman /mitra dan /vendor.
 * Semua angka berasal dari konfigurasi level di lib/vendor/profit.ts.
 */
import { VENDOR_LEVELS, levelForActiveCount } from '@/lib/vendor/profit';
import type { PlanTier } from '@/types/dto';

export function vendorLevel(activeInvitations: number) {
  return levelForActiveCount(activeInvitations) ?? VENDOR_LEVELS[0]!;
}

export function modalPrice(planPrice: number, discountPct: number): number {
  return Math.round(planPrice * (1 - discountPct / 100));
}

export function waHref(number: string | null, message?: string): string | null {
  if (!number) return null;
  const digits = number.replace(/[^\d]/g, '');
  if (digits.length < 8) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${text}`;
}

export function instagramHref(value: string | null): string | null {
  if (!value) return null;
  if (value.startsWith('http://') || value.startsWith('https://')) return value;
  const handle = value.replace(/^@/, '');
  return `https://instagram.com/${handle}`;
}

export const PLAN_LABEL: Record<PlanTier, string> = {
  basic: 'Basic',
  premium: 'Premium',
  eksklusif: 'Eksklusif',
  luxury: 'Luxury',
};
