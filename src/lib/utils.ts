import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Gabungkan class Tailwind dengan aman (konflik di-resolve oleh tailwind-merge). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Normalisasi nomor telepon Indonesia ke format internasional tanpa "+" (untuk wa.me).
 * `08xx` → `628xx`, `+62 8xx` → `628xx`, `8xx` → `628xx`.
 * Mengembalikan string digit saja; kosong bila tidak ada digit.
 */
export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits === '') return '';
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

/** Buat link WhatsApp dengan pesan terisi. Nomor dinormalisasi otomatis. */
export function waLink(phone: string, message: string): string {
  const number = normalizePhone(phone);
  const text = encodeURIComponent(message);
  return number === '' ? `https://wa.me/?text=${text}` : `https://wa.me/${number}?text=${text}`;
}

/** Ubah teks menjadi slug URL: huruf kecil, a-z0-9, pemisah tanda hubung tunggal. */
export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Batasi teks panjang agar tidak merusak layout (dipakai untuk nama tamu mis.). */
export function truncate(input: string, max: number): string {
  if (max <= 0) return '';
  const chars = [...input];
  return chars.length <= max ? input : `${chars.slice(0, Math.max(0, max - 1)).join('')}…`;
}
