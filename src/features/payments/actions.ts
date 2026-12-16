'use server';

import { revalidatePath } from 'next/cache';
import sharp from 'sharp';
import { z } from 'zod';
import { requireRole, requireSession } from '@/lib/auth/session';
import { getAdminRepositories, getUserRepositories } from '@/lib/repositories/server';
import { RepositoryError } from '@/lib/repositories/types';
import { quoteOrder } from '@/lib/payments/pricing';
import {
  createSnapTransaction,
  midtransSettings,
  MIDTRANS_PROVIDER,
  parseAttemptFromProviderRef,
  snapRequestBody,
} from '@/lib/payments/midtrans';
import { buildProofKey, validateProofFile, type ProofExtension } from '@/lib/payments/proof';
import { isOpenOrder } from '@/lib/payments/orders';
import { getPrivateStorage } from '@/lib/storage';
import { rateLimit } from '@/lib/rate-limit';
import { sendOrderDecisionEmail } from '@/lib/email';
import { env } from '@/lib/env';
import { settleVendorActivation } from '@/features/vendor/settlement';

/**
 * Server action pembayaran manual (Fase 8A).
 * Semua keputusan penting (kepemilikan undangan, nominal, transisi status,
 * peran admin) divalidasi di sini — UI hanya menampilkan hasilnya.
 */

const tierSchema = z.enum(['basic', 'premium', 'eksklusif', 'luxury']);

const createOrderSchema = z.object({
  invitationId: z.string().uuid('Undangan tidak valid.'),
  tier: tierSchema,
  note: z.string().trim().max(280).optional(),
});

export type CreateOrderResult =
  { status: 'ok'; orderId: string; amount: number } | { status: 'error'; message: string };

/** Buat order aktivasi (atau naik paket: bayar selisih, slug tidak berubah). */
export async function createOrderAction(input: unknown): Promise<CreateOrderResult> {
  const session = await requireSession();
  const actor = { id: session.id, role: session.role };

  const parsed = createOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  }

  // Akun dari onboarding tanpa kata sandi (Fase 25B) wajib memverifikasi email
  // sebelum mengaktifkan undangan; draf tetap bisa dipakai selama trial.
  if (!session.emailVerified) {
    return {
      status: 'error',
      message:
        'Verifikasi email Anda dulu: buka tautan masuk yang kami kirim ke email tersebut, lalu ulangi aktivasi.',
    };
  }

  const limit = await rateLimit({ key: `order:${session.id}`, limit: 20, windowSec: 600 });
  if (!limit.success) {
    return { status: 'error', message: 'Terlalu banyak permintaan. Coba lagi beberapa saat.' };
  }

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

  const plan = await repositories.plans.get(parsed.data.tier);
  if (!plan) return { status: 'error', message: 'Paket tidak tersedia.' };

  const currentPlan =
    invitation.status === 'active' ? await repositories.plans.get(invitation.plan) : null;

  const quote = quoteOrder({
    target: plan,
    currentTier: invitation.plan,
    currentPlan,
    isActive: invitation.status === 'active',
  });
  if (!quote.ok) return { status: 'error', message: quote.message };

  try {
    // Order dibuat dengan service role setelah kepemilikan & nomor dihitung server:
    // RLS tidak lagi mengizinkan klien menyisipkan order langsung (cegah nominal palsu).
    const order = await (
      await getAdminRepositories()
    ).orders.create(actor, {
      invitationId: invitation.id,
      ownerId: invitation.ownerId,
      tier: quote.quote.tier,
      kind: quote.quote.kind,
      previousTier: quote.quote.previousTier,
      baseAmount: quote.quote.baseAmount,
      creditAmount: quote.quote.creditAmount,
      adminFee: quote.quote.adminFee,
      amount: quote.quote.amount,
      note: parsed.data.note ?? null,
    });
    revalidatePath(`/configuration/${invitation.id}/activate`);
    revalidatePath(`/configuration/${invitation.id}`);
    return { status: 'ok', orderId: order.id, amount: order.amount };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof RepositoryError
          ? error.message
          : 'Gagal membuat order. Coba lagi sebentar lagi.',
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Unggah bukti transfer                                                      */
/* -------------------------------------------------------------------------- */

const proofOrderSchema = z.object({ orderId: z.string().uuid('Order tidak valid.') });

export type SubmitProofResult = { status: 'ok' } | { status: 'error'; message: string };

/**
 * Terima `FormData` berisi `orderId` + `file`.
 * - Validasi mime/ukuran di server (5 MB, JPG/PNG/PDF).
 * - Gambar diperkecil + di-render ulang (EXIF hilang), PDF disimpan apa adanya.
 * - Hanya pemilik undangan dan hanya saat order masih terbuka.
 */
export async function submitProofAction(formData: FormData): Promise<SubmitProofResult> {
  const session = await requireSession();
  const actor = { id: session.id, role: session.role };

  const parsed = proofOrderSchema.safeParse({ orderId: formData.get('orderId') });
  if (!parsed.success) return { status: 'error', message: 'Order tidak valid.' };

  const file = formData.get('file');
  if (!(file instanceof File)) return { status: 'error', message: 'Pilih berkas bukti transfer.' };

  const limit = await rateLimit({ key: `proof:${session.id}`, limit: 12, windowSec: 600 });
  if (!limit.success) {
    return { status: 'error', message: 'Terlalu banyak unggahan. Coba lagi nanti.' };
  }

  const validation = validateProofFile({ mime: file.type, size: file.size, filename: file.name });
  if (!validation.ok) return { status: 'error', message: validation.message };

  const repositories = await getUserRepositories();
  const order = await repositories.orders.get(actor, parsed.data.orderId);
  if (!order) return { status: 'error', message: 'Order tidak ditemukan.' };

  const buffer = Buffer.from(await file.arrayBuffer());
  const id = crypto.randomUUID();
  let extension: ProofExtension = validation.extension;
  let contentType = file.type;
  let payload = buffer;

  if (validation.isImage) {
    try {
      const image = await sharp(buffer, { failOn: 'none' })
        .rotate()
        .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
        .toFormat(validation.extension === 'png' ? 'png' : 'jpeg', { quality: 86 })
        .toBuffer();
      payload = image;
      contentType = validation.extension === 'png' ? 'image/png' : 'image/jpeg';
    } catch {
      return { status: 'error', message: 'Gambar bukti tidak bisa diproses. Coba JPG/PNG lain.' };
    }
  } else {
    extension = 'pdf';
  }

  try {
    const storage = getPrivateStorage();
    const stored = await storage.put({
      key: buildProofKey(order.invitationId, order.id, id, extension),
      buffer: payload,
      contentType,
    });

    const result = await repositories.orders.submitProof(actor, {
      orderId: order.id,
      fileUrl: stored.url,
      mime: contentType,
      size: stored.size,
    });

    if (!result.ok) {
      return {
        status: 'error',
        message:
          result.code === 'invalid_state'
            ? 'Order ini sudah tidak bisa diunggah bukti lagi.'
            : 'Gagal menyimpan bukti transfer.',
      };
    }

    revalidatePath(`/configuration/${order.invitationId}/activate`);
    revalidatePath('/admin/pesanan');
    return { status: 'ok' };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof RepositoryError ? error.message : 'Gagal menyimpan bukti transfer.',
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Review admin                                                               */
/* -------------------------------------------------------------------------- */

const reviewSchema = z.object({
  orderId: z.string().uuid('Order tidak valid.'),
  note: z.string().trim().max(280).optional(),
});

export type ReviewOrderResult =
  | { status: 'ok'; state: 'approved' | 'rejected'; alreadyApplied: boolean }
  | { status: 'error'; message: string };

async function reviewOrder(
  input: unknown,
  action: 'approve' | 'reject',
): Promise<ReviewOrderResult> {
  const session = await requireRole(['super_admin']);
  const actor = { id: session.id, role: session.role };

  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  }
  if (action === 'reject' && !parsed.data.note) {
    return { status: 'error', message: 'Alasan penolakan wajib diisi.' };
  }

  const repositories = await getUserRepositories();
  try {
    const result = await repositories.orders.review(actor, parsed.data.orderId, {
      action,
      note: parsed.data.note ?? null,
    });
    if (!result.ok) {
      return {
        status: 'error',
        message:
          result.code === 'invalid_state'
            ? 'Order ini tidak sedang menunggu verifikasi.'
            : 'Tidak bisa memproses order ini.',
      };
    }
    // Efek program vendor (poin/level) hanya untuk undangan milik vendor.
    if (!result.alreadyApplied && result.status === 'approved') {
      const approved = await repositories.orders.get(actor, parsed.data.orderId).catch(() => null);
      if (approved) {
        const invitation = await repositories.invitations
          .get(actor, approved.invitationId)
          .catch(() => null);
        if (invitation?.vendorId) {
          await settleVendorActivation({
            vendorId: invitation.vendorId,
            invitationId: approved.invitationId,
            orderId: approved.id,
            basis: approved.amount,
          }).catch(() => undefined);
        }
      }
    }

    // Notifikasi email hanya saat status benar-benar berubah (idempoten).
    if (!result.alreadyApplied) {
      const order = await repositories.orders.get(actor, parsed.data.orderId).catch(() => null);
      const owner = order ? await repositories.profiles.get(order.ownerId).catch(() => null) : null;
      if (order && owner) {
        const email = await sendOrderDecisionEmail({
          to: owner.email,
          name: owner.fullName,
          invitationSlug: order.invitationSlug,
          tier: order.tier,
          amount: order.amount,
          decision: result.status,
          note: parsed.data.note ?? null,
          appUrl: env.NEXT_PUBLIC_APP_URL,
        }).catch(() => null);
        await repositories.adminActions
          .log(actor, {
            action: 'order.review',
            target: order.invitationSlug,
            detail: `${result.status}; email ${email?.provider ?? 'gagal'}`,
          })
          .catch(() => undefined);
      }
    }

    revalidatePath('/admin/pesanan');
    revalidatePath('/configuration');
    return {
      status: 'ok',
      state: result.status,
      alreadyApplied: result.alreadyApplied,
    };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof RepositoryError ? error.message : 'Gagal memproses order.',
    };
  }
}

export async function approveOrderAction(input: unknown): Promise<ReviewOrderResult> {
  return reviewOrder(input, 'approve');
}

export async function rejectOrderAction(input: unknown): Promise<ReviewOrderResult> {
  return reviewOrder(input, 'reject');
}

export type SnapPaymentResult =
  { status: 'ok'; redirectUrl: string } | { status: 'error'; message: string };

/**
 * Mulai pembayaran otomatis Midtrans Snap (Fase 8B).
 *
 * Order tetap dibuat lewat `createOrderAction` (nominal dihitung server); action
 * ini hanya membuat transaksi Snap untuk order yang sudah ada lalu menyimpan
 * `provider_ref`-nya agar notifikasi webhook bisa mencocokkan order.
 * Tanpa `MIDTRANS_SERVER_KEY` action menolak — pembayaran manual tetap tersedia.
 */
export async function startSnapPaymentAction(input: unknown): Promise<SnapPaymentResult> {
  const session = await requireSession();
  const actor = { id: session.id, role: session.role };

  const parsed = z.object({ orderId: z.string().uuid('Order tidak valid.') }).safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  }

  const limit = await rateLimit({ key: `snap:${session.id}`, limit: 10, windowSec: 600 });
  if (!limit.success) {
    return { status: 'error', message: 'Terlalu banyak percobaan. Coba lagi beberapa saat.' };
  }

  const settings = midtransSettings();
  if (!settings.enabled) {
    return {
      status: 'error',
      message: 'Pembayaran otomatis belum aktif. Gunakan transfer manual di halaman ini.',
    };
  }

  const repositories = await getUserRepositories();
  const order = await repositories.orders.get(actor, parsed.data.orderId);
  if (!order) return { status: 'error', message: 'Order tidak ditemukan.' };
  if (!isOpenOrder(order.status)) {
    return { status: 'error', message: 'Order ini sudah tidak bisa dibayar. Buat order baru.' };
  }

  const plan = await repositories.plans.get(order.tier);
  const attempt = (parseAttemptFromProviderRef(order.providerRef ?? '') ?? 0) + 1;
  const body = snapRequestBody({
    order,
    planLabel: plan?.name ?? order.tier,
    attempt,
    customer: { name: session.fullName, email: session.email },
    finishUrl: `${env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, '')}/configuration/${order.invitationId}/activate`,
  });

  const result = await createSnapTransaction({ settings, body });
  if (!result.ok) {
    return { status: 'error', message: result.message };
  }

  const attached = await (
    await getAdminRepositories()
  ).orders.attachProviderRef(actor, order.id, {
    provider: MIDTRANS_PROVIDER,
    providerRef: result.providerRef,
  });
  if (!attached) {
    return { status: 'error', message: 'Order sudah berubah. Muat ulang halaman lalu coba lagi.' };
  }

  return { status: 'ok', redirectUrl: result.redirectUrl };
}
