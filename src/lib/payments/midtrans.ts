import { createHash, timingSafeEqual } from 'node:crypto';
import type { OrderDTO } from '@/types/dto';

/**
 * Integrasi Midtrans Snap (ROADMAP Fase 8B).
 *
 * Semua di sini murni/teruji: pembuatan payload, tanda tangan notifikasi,
 * pemetaan status, dan pencocokan nominal. Panggilan jaringan dibuat lewat
 * `fetch` yang bisa disuntik sehingga unit test tidak menghubungi Midtrans.
 *
 * Tidak ada kunci di dalam kode. Tanpa `MIDTRANS_SERVER_KEY`, fitur pembayaran
 * otomatis **mati** (fail-closed): webhook menolak semua notifikasi dan tombol
 * bayar otomatis tidak dirender, sementara pembayaran manual (Fase 8A) tetap
 * berjalan seperti biasa.
 */

export const MIDTRANS_PROVIDER = 'midtrans';

export interface MidtransSettings {
  serverKey: string;
  clientKey: string | null;
  isProduction: boolean;
  /** Base URL API Snap (pembuatan transaksi). */
  snapBaseUrl: string;
  /** True bila kunci server tersedia → pembayaran otomatis bisa dipakai. */
  enabled: boolean;
}

export function midtransSettings(
  env: Record<string, string | undefined> = process.env,
): MidtransSettings {
  const serverKey = (env.MIDTRANS_SERVER_KEY ?? '').trim();
  const clientKey = (env.MIDTRANS_CLIENT_KEY ?? '').trim() || null;
  const isProduction = (env.MIDTRANS_IS_PRODUCTION ?? '').trim() === '1';
  return {
    serverKey,
    clientKey,
    isProduction,
    snapBaseUrl: isProduction
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions',
    enabled: serverKey.length > 0,
  };
}

/** `order_id` Midtrans harus unik per percobaan bayar; awalan ini memetakan balik. */
export const MIDTRANS_ORDER_PREFIX = 'UD-';

/**
 * Susun `order_id` Midtrans dari id order internal + nomor percobaan.
 * Contoh: `UD-<uuid>-1`. Midtrans membatasi 50 karakter, uuid 36 + awalan 3 +
 * nomor tetap aman.
 */
export function buildMidtransOrderId(orderId: string, attempt: number): string {
  const safeAttempt = Math.max(1, Math.trunc(attempt));
  return `${MIDTRANS_ORDER_PREFIX}${orderId}-${safeAttempt}`;
}

/** Ambil kembali id order internal dari `order_id` Midtrans (null bila bukan milik kita). */
export function parseOrderIdFromProviderRef(orderId: string): string | null {
  if (!orderId.startsWith(MIDTRANS_ORDER_PREFIX)) return null;
  const rest = orderId.slice(MIDTRANS_ORDER_PREFIX.length);
  const match = rest.match(/^([0-9a-fA-F-]{36})-\d+$/);
  return match?.[1] ?? null;
}

/** Nomor percobaan dari `order_id` (null bila format tidak dikenal). */
export function parseAttemptFromProviderRef(orderId: string): number | null {
  const match = orderId.match(/-(\d+)$/);
  if (!match?.[1]) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

/**
 * Tanda tangan notifikasi Midtrans:
 * `sha512(order_id + status_code + gross_amount + serverKey)` (hex).
 */
export function midtransSignature(input: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  serverKey: string;
}): string {
  return createHash('sha512')
    .update(`${input.orderId}${input.statusCode}${input.grossAmount}${input.serverKey}`)
    .digest('hex');
}

/** Verifikasi tanda tangan dengan perbandingan waktu-konstan. */
export function isValidMidtransSignature(
  payload: {
    orderId: string;
    statusCode: string;
    grossAmount: string;
    signatureKey: string;
  },
  serverKey: string,
): boolean {
  if (!serverKey || !payload.signatureKey) return false;
  const expected = midtransSignature({ ...payload, serverKey });
  const given = payload.signatureKey.trim().toLowerCase();
  if (given.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(given, 'hex'), Buffer.from(expected, 'hex'));
  } catch {
    return false;
  }
}

export type MidtransOutcome = 'approved' | 'rejected' | 'waiting' | 'ignored';

/**
 * Terjemahkan status notifikasi Midtrans menjadi keputusan order.
 *
 * - `settlement`, atau `capture` + `fraud_status=accept` → lunas (approved).
 * - `pending` → tunggu (belum mengubah apa pun).
 * - `deny`, `cancel`, `expire`, `failure` → gagal (rejected).
 * - `refund`/`partial_refund` dan status tak dikenal → diabaikan; uang sudah
 *   masuk lalu dikembalikan, jadi keputusan harus lewat admin (tidak otomatis).
 */
export function interpretMidtransNotification(payload: {
  transactionStatus: string;
  fraudStatus?: string | null;
}): MidtransOutcome {
  const status = payload.transactionStatus.trim().toLowerCase();
  const fraud = (payload.fraudStatus ?? '').trim().toLowerCase();

  if (status === 'settlement') return 'approved';
  if (status === 'capture') return fraud === 'challenge' ? 'waiting' : 'approved';
  if (status === 'pending' || status === 'authorize') return 'waiting';
  if (status === 'deny' || status === 'cancel' || status === 'expire' || status === 'failure') {
    return 'rejected';
  }
  return 'ignored';
}

/** Nominal Midtrans dikirim sebagai string rupiah tanpa desimal. */
export function parseGrossAmount(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const text = String(raw).trim();
  // Midtrans selalu mengirim format "12345.00" (titik desimal, tanpa pemisah
  // ribuan). Format lain ditolak supaya "105.500,00" tidak terbaca 106 rupiah.
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value);
}

/** Nominal notifikasi harus sama dengan tagihan order (mencegah manipulasi). */
export function amountMatchesOrder(
  order: Pick<OrderDTO, 'amount'>,
  grossAmount: string | number | null | undefined,
): boolean {
  const parsed = parseGrossAmount(grossAmount);
  if (parsed === null) return false;
  return parsed === Math.round(order.amount);
}

export interface SnapItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface SnapRequestBody {
  transaction_details: { order_id: string; gross_amount: number };
  item_details: SnapItem[];
  customer_details?: { first_name?: string; email?: string };
  credit_card?: { secure: boolean };
  callbacks?: { finish: string };
}

/** Item rincian untuk halaman Snap: paket, potongan upgrade, lalu biaya admin. */
export function snapItems(order: OrderDTO, planLabel: string): SnapItem[] {
  const items: SnapItem[] = [
    {
      id: `paket-${order.tier}`,
      name: `Paket ${planLabel}`.slice(0, 50),
      price: Math.max(0, Math.round(order.baseAmount)),
      quantity: 1,
    },
  ];
  if (order.creditAmount > 0) {
    items.push({
      id: 'potongan-paket-lama',
      name: 'Potongan paket sebelumnya',
      price: -Math.round(order.creditAmount),
      quantity: 1,
    });
  }
  if (order.adminFee > 0) {
    items.push({
      id: 'biaya-admin',
      name: 'Biaya admin',
      price: Math.round(order.adminFee),
      quantity: 1,
    });
  }
  return items;
}

/** Body transaksi Snap; totalnya WAJIB sama dengan `order.amount` (dijaga di sini). */
export function snapRequestBody(input: {
  order: OrderDTO;
  planLabel: string;
  attempt: number;
  customer?: { name?: string | null; email?: string | null };
  finishUrl?: string | null;
}): SnapRequestBody {
  const items = snapItems(input.order, input.planLabel);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const body: SnapRequestBody = {
    transaction_details: {
      order_id: buildMidtransOrderId(input.order.id, input.attempt),
      gross_amount: total,
    },
    item_details: items,
  };
  if (input.customer) {
    body.customer_details = {
      first_name: input.customer.name?.slice(0, 50) || undefined,
      email: input.customer.email || undefined,
    };
  }
  if (input.finishUrl) body.callbacks = { finish: input.finishUrl };
  return body;
}

export type SnapResult =
  | { ok: true; token: string; redirectUrl: string; providerRef: string }
  | { ok: false; code: 'not_configured' | 'provider_error' | 'invalid_response'; message: string };

/**
 * Buat transaksi Snap. `fetchImpl` dapat disuntik untuk test.
 * Pesan galat tidak pernah memuat kunci (hanya status HTTP + pesan penyedia).
 */
export async function createSnapTransaction(input: {
  settings: MidtransSettings;
  body: SnapRequestBody;
  fetchImpl?: typeof fetch;
}): Promise<SnapResult> {
  const { settings, body } = input;
  if (!settings.enabled) {
    return {
      ok: false,
      code: 'not_configured',
      message: 'Pembayaran otomatis belum aktif (MIDTRANS_SERVER_KEY kosong).',
    };
  }

  const doFetch = input.fetchImpl ?? fetch;
  const auth = Buffer.from(`${settings.serverKey}:`).toString('base64');
  let response: Response;
  try {
    response = await doFetch(settings.snapBaseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify(body),
    });
  } catch {
    return {
      ok: false,
      code: 'provider_error',
      message: 'Tidak bisa menghubungi penyedia pembayaran. Coba lagi.',
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      code: 'provider_error',
      message: `Penyedia pembayaran menolak permintaan (HTTP ${response.status}).`,
    };
  }

  const data = (await response.json().catch(() => null)) as {
    token?: unknown;
    redirect_url?: unknown;
  } | null;
  const token = typeof data?.token === 'string' ? data.token : '';
  const redirectUrl = typeof data?.redirect_url === 'string' ? data.redirect_url : '';
  if (!token || !redirectUrl) {
    return {
      ok: false,
      code: 'invalid_response',
      message: 'Respons penyedia pembayaran tidak dikenali.',
    };
  }

  return { ok: true, token, redirectUrl, providerRef: body.transaction_details.order_id };
}
