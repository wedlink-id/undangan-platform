'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireRole } from '@/lib/auth/session';
import { getAdminRepositories, getUserRepositories } from '@/lib/repositories/server';
import { RepositoryError } from '@/lib/repositories/types';
import { rateLimit } from '@/lib/rate-limit';
import {
  discountForLevel,
  levelForActiveCount,
  modalPrice,
  quoteVendorActivation,
} from '@/lib/vendor/config';
import { settleVendorActivation } from '@/features/vendor/settlement';
import type { RepoActor } from '@/types/dto';

export interface VendorActivationQuoteResult {
  status: 'ok' | 'error';
  message?: string;
  quote?: {
    planPrice: number;
    discountPct: number;
    modal: number;
    quotaValue: number;
    pointsUsed: number;
    remainder: number;
    bundleId: string | null;
    pointsBalance: number;
  };
}

const quoteSchema = z.object({
  invitationId: z.string().uuid(),
  pointsToUse: z.coerce.number().int().min(0).optional(),
});

/** Hitung pratinjau tagihan vendor (kuota → poin → sisa). */
export async function quoteVendorActivationAction(
  input: unknown,
): Promise<VendorActivationQuoteResult> {
  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'Data tidak valid.' };

  const session = await requireRole(['reseller', 'super_admin']);
  const actor: RepoActor = { id: session.id, role: session.role };
  const repositories = await getUserRepositories();

  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };
  if (invitation.status === 'active') {
    return { status: 'error', message: 'Undangan ini sudah aktif.' };
  }

  const [plan, levels, bundles, points] = await Promise.all([
    repositories.plans.get(invitation.plan),
    repositories.vendors.getLevels().catch(() => []),
    repositories.vendors.listBundles(actor).catch(() => []),
    repositories.vendors.pointsBalance(actor).catch(() => 0),
  ]);
  if (!plan) return { status: 'error', message: 'Paket undangan tidak dikenali.' };

  const vendor = await repositories.vendors.getOwn(actor);
  const level = levelForActiveCount(vendor?.activeInvitations ?? 0, levels);
  const discountPct = discountForLevel(level.level, levels);
  const quote = quoteVendorActivation({
    planPrice: plan.price,
    discountPct,
    pointsBalance: points,
    bundles,
    plan: invitation.plan,
    pointsToUse: parsed.data.pointsToUse,
  });

  return {
    status: 'ok',
    quote: {
      planPrice: plan.price,
      discountPct,
      modal: modalPrice(plan.price, discountPct),
      quotaValue: quote.quotaValue,
      pointsUsed: quote.pointsUsed,
      remainder: quote.remainder,
      bundleId: quote.bundleId,
      pointsBalance: points,
    },
  };
}

const activateSchema = z.object({
  invitationId: z.string().uuid(),
  pointsToUse: z.coerce.number().int().min(0).optional(),
  paymentMode: z.enum(['manual', 'auto']).default('manual'),
});

export interface VendorActivateResult {
  status: 'ok' | 'error' | 'needs_payment';
  message?: string;
  orderId?: string;
  amount?: number;
  quotaUsed?: boolean;
  pointsUsed?: number;
  pointsBalance?: number;
}

/**
 * Aktivasi oleh vendor (docs/17 §6).
 *
 * Satu fungsi server yang juga menjadi jalur aktivasi biasa: kuota → poin →
 * bayar sisa. Bila kuota + poin menutup penuh, undangan langsung aktif dan
 * efek vendor (level & poin) dicatat idempoten. Bila masih ada sisa, order
 * dibuat dengan nominal sisa dan pembayaran lanjut lewat jalur yang sudah ada
 * (manual atau otomatis) — efek vendor dijalankan setelah pembayaran disetujui.
 */
export async function activateInvitationAsVendor(input: unknown): Promise<VendorActivateResult> {
  const parsed = activateSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'Data tidak valid.' };

  const session = await requireRole(['reseller', 'super_admin']);
  const actor: RepoActor = { id: session.id, role: session.role };
  const limit = await rateLimit({
    key: `vendor-activate:${session.id}`,
    limit: 60,
    windowSec: 600,
  });
  if (!limit.success) {
    return { status: 'error', message: 'Terlalu banyak aktivasi. Coba lagi beberapa saat.' };
  }

  // Baca dengan sesi pengguna (RLS membatasi ke undangan milik vendor);
  // penulisan memakai repository service role setelah kepemilikan diperiksa,
  // karena kolom aktivasi undangan dikunci untuk sesi pengguna (RLS guard).
  const repositories = await getUserRepositories();

  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };
  if (invitation.vendorId !== session.id) {
    return { status: 'error', message: 'Undangan ini bukan milik vendor Anda.' };
  }
  if (invitation.status === 'active') {
    return { status: 'error', message: 'Undangan ini sudah aktif.' };
  }

  const adminRepositories = await getAdminRepositories();

  const [plan, levels, bundles, points] = await Promise.all([
    repositories.plans.get(invitation.plan),
    repositories.vendors.getLevels().catch(() => []),
    repositories.vendors.listBundles(actor).catch(() => []),
    repositories.vendors.pointsBalance(actor).catch(() => 0),
  ]);
  if (!plan) return { status: 'error', message: 'Paket undangan tidak dikenali.' };

  const vendor = await repositories.vendors.getOwn(actor);
  if (!vendor) return { status: 'error', message: 'Profil vendor tidak ditemukan.' };

  const level = levelForActiveCount(vendor.activeInvitations, levels);
  const quote = quoteVendorActivation({
    planPrice: plan.price,
    discountPct: discountForLevel(level.level, levels),
    pointsBalance: points,
    bundles,
    plan: invitation.plan,
    pointsToUse: parsed.data.pointsToUse,
  });

  // 1) Kuota lebih dulu.
  let quotaUsed = false;
  if (quote.bundleId) {
    quotaUsed = await adminRepositories.vendors
      .consumeBundle(actor, quote.bundleId)
      .catch(() => false);
    if (!quotaUsed) {
      return { status: 'error', message: 'Kuota gagal dipakai. Coba lagi.' };
    }
  }

  // 2) Poin (tidak boleh negatif; repo menolak saldo kurang).
  let pointsUsed = 0;
  if (!quotaUsed && quote.pointsUsed > 0) {
    const entry = await adminRepositories.vendors
      .addPoints(actor, {
        delta: -quote.pointsUsed,
        reason: 'redeem',
        invitationId: invitation.id,
        note: `Potong tagihan aktivasi ${invitation.slug}`,
      })
      .catch((error: unknown) => {
        if (error instanceof RepositoryError) return null;
        throw error;
      });
    if (entry) {
      pointsUsed = quote.pointsUsed;
    } else {
      // Poin sudah pernah dipakai untuk undangan ini → lanjut tanpa potongan baru.
      pointsUsed = 0;
    }
  }

  const remaining = Math.max(0, quote.modal - quote.quotaValue - pointsUsed);

  // 3a) Lunas oleh kuota + poin → aktif sekarang.
  if (remaining === 0) {
    try {
      const order = await adminRepositories.orders.completeIncluded(actor, {
        invitationId: invitation.id,
        ownerId: invitation.ownerId,
        tier: invitation.plan,
        note: quotaUsed ? 'Aktivasi memakai kuota vendor.' : 'Aktivasi memakai poin vendor.',
      });
      await settleVendorActivation({
        vendorId: session.id,
        invitationId: invitation.id,
        orderId: order.id,
        basis: quote.modal,
      });
      revalidatePath(`/mitra`);
      revalidatePath(`/configuration/${invitation.id}`);
      return {
        status: 'ok',
        orderId: order.id,
        amount: 0,
        quotaUsed,
        pointsUsed,
        pointsBalance: await repositories.vendors.pointsBalance(actor).catch(() => 0),
        message: 'Undangan aktif memakai kuota/poin vendor.',
      };
    } catch (error) {
      return {
        status: 'error',
        message:
          error instanceof RepositoryError
            ? error.message
            : 'Gagal mengaktifkan undangan. Coba lagi.',
      };
    }
  }

  // 3b) Masih ada sisa → buat order di jalur pembayaran yang sudah ada.
  try {
    const order = await adminRepositories.orders.create(actor, {
      invitationId: invitation.id,
      ownerId: invitation.ownerId,
      tier: invitation.plan,
      kind: 'baru',
      previousTier: null,
      baseAmount: remaining,
      creditAmount: 0,
      adminFee: 0,
      amount: remaining,
      note: [
        parsed.data.paymentMode === 'auto' ? 'Bayar otomatis' : 'Bayar manual',
        quotaUsed ? 'kuota dipakai' : null,
        pointsUsed > 0 ? `poin dipakai ${pointsUsed}` : null,
      ]
        .filter(Boolean)
        .join(' · '),
    });
    revalidatePath(`/configuration/${invitation.id}/activate`);
    return {
      status: 'needs_payment',
      orderId: order.id,
      amount: remaining,
      quotaUsed,
      pointsUsed,
      message: `Sisa Rp${remaining.toLocaleString('id-ID')} dibayar lewat jalur pembayaran.`,
    };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof RepositoryError ? error.message : 'Gagal membuat order aktivasi.',
    };
  }
}
