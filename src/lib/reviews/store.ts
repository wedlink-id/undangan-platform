import { z } from 'zod';

/**
 * Ulasan pengunjung (docs/14 §4). Disimpan sementara di memori proses karena
 * tabel ulasan belum ada di skema; bentuk record sudah final sehingga tinggal
 * dipindahkan ke repositori Supabase.
 *
 * Aturan data: ulasan baru berstatus `pending` dan TIDAK tampil di beranda
 * sebelum disetujui admin. Tidak ada ulasan contoh yang dikarang.
 */
export interface ReviewRecord {
  id: string;
  name: string;
  stars: number;
  quote: string;
  /** Kode/slug undangan yang direview (opsional). */
  invitationCode: string | null;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  /** Bulan tayang, mis. "Maret 2026" — dihitung dari createdAt saat disetujui. */
  month: string;
}

export const reviewSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(60, 'Nama maksimal 60 karakter.'),
  stars: z.coerce
    .number()
    .int('Bintang harus bilangan bulat.')
    .min(1, 'Pilih 1–5 bintang.')
    .max(5, 'Pilih 1–5 bintang.'),
  quote: z
    .string()
    .trim()
    .min(20, 'Tulis minimal 20 karakter agar berguna untuk pembaca lain.')
    .max(600, 'Ulasan maksimal 600 karakter.'),
  invitationCode: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

export type ReviewInput = z.input<typeof reviewSchema>;

const MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/** "Maret 2026" dari tanggal ISO (dipakai kartu testimoni). */
export function reviewMonth(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

interface ReviewStore {
  items: ReviewRecord[];
}

const globalForReviews = globalThis as unknown as { __reviewStore?: ReviewStore };
const store: ReviewStore = (globalForReviews.__reviewStore ??= { items: [] });

function sortNewestFirst(items: ReviewRecord[]): ReviewRecord[] {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Simpan ulasan baru (status pending). Validasi dilakukan pemanggil. */
export function addReview(input: z.output<typeof reviewSchema>): ReviewRecord {
  const createdAt = new Date().toISOString();
  const record: ReviewRecord = {
    id: `rev-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`,
    name: input.name,
    stars: input.stars,
    quote: input.quote,
    invitationCode: input.invitationCode,
    status: 'pending',
    createdAt,
    month: reviewMonth(createdAt),
  };
  store.items.push(record);
  return record;
}

export function listApprovedReviews(): ReviewRecord[] {
  return sortNewestFirst(store.items.filter((item) => item.status === 'approved'));
}

export function listPendingReviews(): ReviewRecord[] {
  return sortNewestFirst(store.items.filter((item) => item.status === 'pending'));
}

export function listAllReviews(): ReviewRecord[] {
  return sortNewestFirst(store.items);
}

export function setReviewStatus(id: string, status: ReviewRecord['status']): boolean {
  const item = store.items.find((entry) => entry.id === id);
  if (!item) return false;
  item.status = status;
  return true;
}

/** Dipakai uji: kosongkan kembali tanpa memalsukan data. */
export function resetReviews(): void {
  store.items = [];
}
