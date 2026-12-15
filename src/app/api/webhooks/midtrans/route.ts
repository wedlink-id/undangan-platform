import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getAdminRepositories } from '@/lib/repositories/server';
import {
  amountMatchesOrder,
  interpretMidtransNotification,
  isValidMidtransSignature,
  midtransSettings,
} from '@/lib/payments/midtrans';
import { isProduction } from '@/lib/env';
import { settleVendorActivation } from '@/features/vendor/settlement';

export const dynamic = 'force-dynamic';

/**
 * POST /api/webhooks/midtrans — notifikasi pembayaran otomatis (Fase 8B).
 *
 * Keamanan:
 * - Tidak memakai sesi: autentikasi = tanda tangan `signature_key`
 *   (SHA512 order_id + status_code + gross_amount + server key) yang dicek
 *   dengan perbandingan waktu-konstan.
 * - Tanpa `MIDTRANS_SERVER_KEY` endpoint menolak semua permintaan (503,
 *   fail-closed) — salah konfigurasi tidak boleh meloloskan notifikasi palsu.
 * - Nominal notifikasi harus sama dengan tagihan order; kalau beda, status
 *   tidak diubah dan kejadiannya dicatat sebagai galat.
 * - Idempoten: notifikasi yang sama dua kali tidak mengaktifkan dua kali.
 *
 * Respons 200 selalu dipakai untuk notifikasi yang sudah diproses/diabaikan
 * (Midtrans akan mengulang kiriman bila bukan 2xx).
 */
const notificationSchema = z.object({
  order_id: z.string().min(1),
  status_code: z.string().min(1),
  gross_amount: z.string().min(1),
  signature_key: z.string().min(1),
  transaction_status: z.string().min(1),
  fraud_status: z.string().nullish(),
  transaction_id: z.string().nullish(),
  payment_type: z.string().nullish(),
});

function json(body: Record<string, unknown>, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const settings = midtransSettings();
  if (!settings.enabled) {
    return json({ ok: false, error: 'belum-aktif' }, 503);
  }

  const raw = await request.json().catch(() => null);
  const parsed = notificationSchema.safeParse(raw);
  if (!parsed.success) {
    return json({ ok: false, error: 'payload-tidak-valid' }, 400);
  }

  const notification = parsed.data;
  const signatureValid = isValidMidtransSignature(
    {
      orderId: notification.order_id,
      statusCode: notification.status_code,
      grossAmount: notification.gross_amount,
      signatureKey: notification.signature_key,
    },
    settings.serverKey,
  );
  if (!signatureValid) {
    console.error('[midtrans] tanda tangan tidak valid untuk order', notification.order_id);
    return json({ ok: false, error: 'tanda-tangan-tidak-valid' }, 401);
  }

  const repositories = await getAdminRepositories();
  const order = await repositories.orders.findByProviderRef(notification.order_id);
  if (!order) {
    // Bukan order kita (atau sudah dihapus). Tetap 200 supaya tidak dikirim ulang.
    return json({ ok: true, ignored: 'order-tidak-dikenal' });
  }

  if (!amountMatchesOrder(order, notification.gross_amount)) {
    console.error(
      `[midtrans] nominal tidak cocok order=${order.id} notif=${notification.gross_amount} tagihan=${order.amount}`,
    );
    return json({ ok: true, ignored: 'nominal-tidak-cocok' });
  }

  const outcome = interpretMidtransNotification({
    transactionStatus: notification.transaction_status,
    fraudStatus: notification.fraud_status ?? null,
  });

  if (outcome === 'waiting' || outcome === 'ignored') {
    return json({ ok: true, status: outcome });
  }

  try {
    const result = await repositories.orders.settleFromProvider({
      providerRef: notification.order_id,
      outcome,
      providerStatus: notification.transaction_status,
      paidAt: outcome === 'approved' ? new Date().toISOString() : null,
    });

    // Efek vendor (poin & level) dijalankan sekali; idempoten di settlement.
    if (result.ok && outcome === 'approved' && !result.alreadyApplied) {
      const invitation = await repositories.invitations
        .get({ id: 'system', role: 'super_admin' }, result.invitationId)
        .catch(() => null);
      if (invitation?.vendorId) {
        await settleVendorActivation({
          vendorId: invitation.vendorId,
          invitationId: result.invitationId,
          orderId: result.orderId,
          basis: order.amount,
        }).catch(() => undefined);
      }
    }

    // eslint-disable-next-line no-console -- jejak audit webhook dibaca di log platform
    console.info(
      `[midtrans] order=${order.id} status=${notification.transaction_status} outcome=${outcome}` +
        ` hasil=${result.ok ? (result.alreadyApplied ? 'sudah-diterapkan' : 'diterapkan') : result.code}` +
        (isProduction ? '' : ' (sandbox)'),
    );

    if (!result.ok) return json({ ok: true, ignored: result.code });
    return json({
      ok: true,
      orderId: result.orderId,
      status: outcome,
      alreadyApplied: result.alreadyApplied,
    });
  } catch (error) {
    console.error(
      '[midtrans] gagal memproses notifikasi:',
      error instanceof Error ? error.message : String(error),
    );
    return json({ ok: false, error: 'gagal' }, 500);
  }
}
