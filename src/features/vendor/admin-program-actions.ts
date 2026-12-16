'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireRole } from '@/lib/auth/session';
import { rateLimit } from '@/lib/rate-limit';
import { getUserRepositories } from '@/lib/repositories/server';
import { RepositoryError } from '@/lib/repositories/types';

export interface ProgramActionResult {
  status: 'ok' | 'error';
  message: string;
}

const levelSchema = z.object({
  rows: z
    .array(
      z.object({
        level: z.string().trim().min(1).max(24),
        label: z.string().trim().max(40).default(''),
        minActive: z.coerce.number().int().min(0).max(1_000_000),
        discountPct: z.coerce.number().min(0).max(100),
      }),
    )
    .min(1)
    .max(20),
});

const tierSchema = z.object({
  rows: z
    .array(
      z.object({
        tier: z.string().trim().min(1).max(24),
        label: z.string().trim().max(40).default(''),
        minMonths: z.coerce.number().int().min(0).max(120),
        rewardPct: z.coerce.number().min(0).max(100),
      }),
    )
    .min(1)
    .max(20),
});

const pointsSchema = z.object({
  vendorId: z.string().uuid(),
  delta: z.coerce
    .number()
    .int()
    .refine((value) => value !== 0, 'Perubahan poin tidak boleh nol.'),
  note: z.string().trim().min(3, 'Tulis alasan koreksi (minimal 3 karakter).').max(200),
});

/** Admin mengubah level & diskon (angka dari docs hanya contoh). */
async function programAllowed(sessionId: string): Promise<boolean> {
  const limit = await rateLimit({ key: `admin-program:${sessionId}`, limit: 120, windowSec: 600 });
  return limit.success;
}

export async function adminSaveLevelsAction(input: unknown): Promise<ProgramActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await programAllowed(session.id))) {
    return {
      status: 'error',
      message: 'Terlalu banyak perubahan program vendor. Coba lagi nanti.',
    };
  }
  const parsed = levelSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  }

  const repositories = await getUserRepositories();
  try {
    await repositories.vendors.setLevels({ id: session.id, role: session.role }, parsed.data.rows);
    await repositories.adminActions
      .log(
        { id: session.id, role: session.role },
        {
          action: 'vendor.levels',
          target: 'vendor_levels',
          detail: parsed.data.rows
            .map((row) => `${row.level}:${row.minActive}+/${row.discountPct}%`)
            .join(', '),
        },
      )
      .catch(() => undefined);
    revalidatePath('/admin/program-vendor');
    revalidatePath('/vendor');
    revalidatePath('/mitra');
    return { status: 'ok', message: 'Level & diskon disimpan.' };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof RepositoryError ? error.message : 'Gagal menyimpan konfigurasi level.',
    };
  }
}

/** Admin mengubah tier reward poin. */
export async function adminSaveRewardTiersAction(input: unknown): Promise<ProgramActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await programAllowed(session.id))) {
    return {
      status: 'error',
      message: 'Terlalu banyak perubahan program vendor. Coba lagi nanti.',
    };
  }
  const parsed = tierSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  }

  const repositories = await getUserRepositories();
  try {
    await repositories.vendors.setRewardTiers(
      { id: session.id, role: session.role },
      parsed.data.rows,
    );
    await repositories.adminActions
      .log(
        { id: session.id, role: session.role },
        {
          action: 'vendor.reward-tiers',
          target: 'vendor_reward_tiers',
          detail: parsed.data.rows
            .map((row) => `${row.tier}:${row.minMonths}bln/${row.rewardPct}%`)
            .join(', '),
        },
      )
      .catch(() => undefined);
    revalidatePath('/admin/program-vendor');
    revalidatePath('/vendor');
    return { status: 'ok', message: 'Tier reward disimpan.' };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof RepositoryError ? error.message : 'Gagal menyimpan tier reward.',
    };
  }
}

/**
 * Koreksi poin manual oleh admin. Setiap koreksi masuk `point_ledger` (dengan
 * alasan) dan `admin_actions` — tidak ada perubahan saldo tanpa jejak.
 */
export async function adminAdjustPointsAction(input: unknown): Promise<ProgramActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await programAllowed(session.id))) {
    return {
      status: 'error',
      message: 'Terlalu banyak perubahan program vendor. Coba lagi nanti.',
    };
  }
  const parsed = pointsSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  }

  const repositories = await getUserRepositories();
  const admin = { id: session.id, role: session.role } as const;
  try {
    const entry = await repositories.vendors.addPoints(
      { ...admin, id: parsed.data.vendorId },
      {
        delta: parsed.data.delta,
        reason: 'admin',
        note: parsed.data.note,
        orderId: null,
        invitationId: null,
      },
    );
    if (!entry) {
      return { status: 'error', message: 'Koreksi poin ini sudah pernah dicatat.' };
    }
    await repositories.adminActions
      .log(admin, {
        action: 'vendor.points',
        target: parsed.data.vendorId,
        detail: `${parsed.data.delta > 0 ? '+' : ''}${parsed.data.delta} poin — ${parsed.data.note}`,
      })
      .catch(() => undefined);
    revalidatePath('/admin/program-vendor');
    revalidatePath('/mitra');
    return { status: 'ok', message: 'Poin dikoreksi dan tercatat di log aksi.' };
  } catch (error) {
    return {
      status: 'error',
      message:
        error instanceof RepositoryError
          ? error.message
          : 'Gagal mengoreksi poin. Periksa saldo vendor.',
    };
  }
}

const bundleSchema = z.object({
  vendorId: z.string().uuid(),
  plan: z.enum(['basic', 'premium', 'eksklusif', 'luxury']),
  qty: z.coerce.number().int().min(1).max(100),
  amountPaid: z.coerce.number().min(0).max(1_000_000_000),
  expiresAt: z.string().trim().optional().or(z.literal('')),
});

/**
 * Admin menerbitkan kuota bundel untuk vendor setelah pembelian dikonfirmasi
 * (docs/17 §5–6). Vendor tidak bisa mencetak kuota sendiri (RLS insert admin);
 * masa berlaku disimpan apa adanya dan dipakai saat aktivasi.
 */
export async function adminIssueBundleAction(input: unknown): Promise<ProgramActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await programAllowed(session.id))) {
    return {
      status: 'error',
      message: 'Terlalu banyak perubahan program vendor. Coba lagi nanti.',
    };
  }
  const parsed = bundleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Data kuota tidak valid.',
    };
  }

  const rawExpiry = (parsed.data.expiresAt ?? '').trim();
  const expiresAt = rawExpiry ? new Date(`${rawExpiry}T23:59:59.999Z`) : null;
  if (expiresAt && Number.isNaN(expiresAt.getTime())) {
    return { status: 'error', message: 'Tanggal kedaluwarsa tidak valid.' };
  }
  if (expiresAt && expiresAt.getTime() <= Date.now()) {
    return { status: 'error', message: 'Tanggal kedaluwarsa harus di masa depan.' };
  }

  const repositories = await getUserRepositories();
  const admin = { id: session.id, role: session.role } as const;
  try {
    const vendor = await repositories.vendors.getById(parsed.data.vendorId);
    if (!vendor) return { status: 'error', message: 'Vendor tidak ditemukan.' };

    await repositories.vendors.buyBundle(admin, {
      vendorId: vendor.id,
      plan: parsed.data.plan,
      qty: parsed.data.qty,
      amountPaid: parsed.data.amountPaid,
      expiresAt: expiresAt ? expiresAt.toISOString() : null,
    });
    await repositories.adminActions
      .log(admin, {
        action: 'vendor.bundle',
        target: vendor.slug,
        detail: `${parsed.data.qty} kuota ${parsed.data.plan} · Rp${parsed.data.amountPaid}${
          expiresAt ? ` · berlaku s.d. ${rawExpiry}` : ''
        }`,
      })
      .catch(() => undefined);
    revalidatePath('/admin/program-vendor');
    revalidatePath('/mitra');
    return {
      status: 'ok',
      message: `${parsed.data.qty} kuota ${parsed.data.plan} diterbitkan untuk ${vendor.businessName}.`,
    };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof RepositoryError ? error.message : 'Gagal menerbitkan kuota bundel.',
    };
  }
}
