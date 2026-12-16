'use server';

import { revalidatePath } from 'next/cache';
import { rateLimit } from '@/lib/rate-limit';
import { z } from 'zod';
import { requireRole } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { RepositoryError } from '@/lib/repositories/types';
import { env, isProduction } from '@/lib/env';
import { sendOrderDecisionEmail } from '@/lib/email';

/**
 * Aksi panel admin (Fase 14). Semua input divalidasi Zod di server, peran
 * diperiksa ulang di sini (bukan hanya di layout), dan setiap perubahan dicatat
 * ke log admin (siapa, apa, kapan). RLS Supabase menjadi lapisan kedua.
 */

export type AdminActionResult =
  { status: 'ok'; message: string } | { status: 'error'; message: string };

const tierSchema = z.enum(['basic', 'premium', 'eksklusif', 'luxury']);

const themePatchSchema = z
  .object({
    slug: z.string().trim().min(2).max(80),
    isPublished: z.boolean().optional(),
    tier: tierSchema.optional(),
    badges: z.array(z.string().trim().min(1).max(24)).max(6).optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
    usageCount30d: z.number().int().min(0).max(1_000_000).optional(),
  })
  .refine(
    (value) =>
      value.isPublished !== undefined ||
      value.tier !== undefined ||
      value.badges !== undefined ||
      value.sortOrder !== undefined ||
      value.usageCount30d !== undefined,
    { message: 'Tidak ada perubahan.' },
  );

const planPatchSchema = z.object({
  tier: tierSchema,
  price: z.number().int().min(0).max(100_000_000).optional(),
  priceBefore: z.number().int().min(0).max(100_000_000).nullable().optional(),
  guestLimit: z.number().int().min(0).max(100_000).nullable().optional(),
  galleryLimit: z.number().int().min(0).max(200).optional(),
  features: z.record(z.string(), z.boolean()).optional(),
  isActive: z.boolean().optional(),
});

const profileActiveSchema = z.object({
  profileId: z.string().uuid(),
  isActive: z.boolean(),
});

const transferSchema = z.object({
  invitationId: z.string().uuid(),
  ownerId: z.string().uuid(),
});

const duplicateSchema = z.object({
  invitationId: z.string().uuid(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug hanya huruf kecil, angka, dan tanda hubung.'),
});

const deleteSchema = z.object({
  invitationId: z.string().uuid(),
  confirmSlug: z.string().trim().min(1),
});

const wordSchema = z.object({
  word: z.string().trim().min(2, 'Minimal 2 karakter.').max(40, 'Maksimal 40 karakter.'),
});

const wordsSchema = z.object({
  words: z.array(z.string()).min(1, 'Tidak ada kata untuk diimpor.').max(500),
});

function fail(message: string): AdminActionResult {
  return { status: 'error', message };
}

function errorMessage(error: unknown): string {
  return error instanceof RepositoryError ? error.message : 'Aksi gagal diproses.';
}

function revalidateAdmin(): void {
  revalidatePath('/admin');
  revalidatePath('/admin/tema');
  revalidatePath('/admin/paket');
  revalidatePath('/admin/pengguna');
  revalidatePath('/admin/log');
  revalidatePath('/design');
  revalidatePath('/pricelist');
}

async function adminAllowed(sessionId: string): Promise<boolean> {
  const limit = await rateLimit({ key: `admin:${sessionId}`, limit: 120, windowSec: 600 });
  return limit.success;
}

export async function updateThemeAction(input: unknown): Promise<AdminActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await adminAllowed(session.id))) return fail('Terlalu banyak aksi admin. Coba lagi nanti.');
  const parsed = themePatchSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Data tema tidak valid.');

  const { slug, ...patch } = parsed.data;
  try {
    const repositories = await getUserRepositories();
    const updated = await repositories.themes.update(
      { id: session.id, role: session.role },
      slug,
      patch,
    );
    if (!updated) return fail('Tema tidak ditemukan.');

    const perubahan = [
      patch.isPublished !== undefined ? (patch.isPublished ? 'terbitkan' : 'sembunyikan') : null,
      patch.tier ? `tier ${patch.tier}` : null,
      patch.badges ? `badge ${patch.badges.join(',') || 'kosong'}` : null,
      patch.sortOrder !== undefined ? `urutan ${patch.sortOrder}` : null,
      patch.usageCount30d !== undefined ? `pemakaian ${patch.usageCount30d}` : null,
    ]
      .filter(Boolean)
      .join(', ');

    await repositories.adminActions.log(
      { id: session.id, role: session.role },
      { action: 'theme.update', target: slug, detail: perubahan },
    );
    revalidateAdmin();
    return { status: 'ok', message: `Tema ${slug} diperbarui: ${perubahan}.` };
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function updatePlanAction(input: unknown): Promise<AdminActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await adminAllowed(session.id))) return fail('Terlalu banyak aksi admin. Coba lagi nanti.');
  const parsed = planPatchSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Data paket tidak valid.');

  const { tier, ...patch } = parsed.data;
  if (patch.priceBefore !== undefined && patch.price !== undefined) {
    if (patch.priceBefore !== null && patch.priceBefore < patch.price) {
      return fail('Harga coret harus lebih besar atau sama dengan harga.');
    }
  }

  try {
    const repositories = await getUserRepositories();
    const updated = await repositories.plans.update(
      { id: session.id, role: session.role },
      tier,
      patch,
    );
    if (!updated) return fail('Paket tidak ditemukan.');

    await repositories.adminActions.log(
      { id: session.id, role: session.role },
      {
        action: 'plan.update',
        target: tier,
        detail: Object.entries(patch)
          .map(([key, value]) => `${key}=${JSON.stringify(value)}`)
          .join(', '),
      },
    );
    revalidateAdmin();
    return { status: 'ok', message: `Paket ${tier} diperbarui dan dicatat di riwayat.` };
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function setProfileActiveAction(input: unknown): Promise<AdminActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await adminAllowed(session.id))) return fail('Terlalu banyak aksi admin. Coba lagi nanti.');
  const parsed = profileActiveSchema.safeParse(input);
  if (!parsed.success) return fail('Data akun tidak valid.');

  try {
    const repositories = await getUserRepositories();
    const done = await repositories.profiles.setActive(
      { id: session.id, role: session.role },
      parsed.data.profileId,
      parsed.data.isActive,
    );
    if (!done) return fail('Akun tidak ditemukan.');

    await repositories.adminActions.log(
      { id: session.id, role: session.role },
      {
        action: parsed.data.isActive ? 'profile.activate' : 'profile.deactivate',
        target: parsed.data.profileId,
      },
    );
    revalidateAdmin();
    return {
      status: 'ok',
      message: parsed.data.isActive ? 'Akun diaktifkan.' : 'Akun dinonaktifkan.',
    };
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function transferInvitationAction(input: unknown): Promise<AdminActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await adminAllowed(session.id))) return fail('Terlalu banyak aksi admin. Coba lagi nanti.');
  const parsed = transferSchema.safeParse(input);
  if (!parsed.success) return fail('Data pemindahan tidak valid.');

  try {
    const repositories = await getUserRepositories();
    const done = await repositories.invitations.transferOwner(
      { id: session.id, role: session.role },
      parsed.data.invitationId,
      parsed.data.ownerId,
    );
    if (!done) return fail('Undangan tidak ditemukan.');

    await repositories.adminActions.log(
      { id: session.id, role: session.role },
      {
        action: 'invitation.transfer',
        target: parsed.data.invitationId,
        detail: `pemilik baru ${parsed.data.ownerId}`,
      },
    );
    revalidateAdmin();
    return { status: 'ok', message: 'Kepemilikan undangan dipindahkan.' };
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function duplicateInvitationAdminAction(input: unknown): Promise<AdminActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await adminAllowed(session.id))) return fail('Terlalu banyak aksi admin. Coba lagi nanti.');
  const parsed = duplicateSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Data duplikat tidak valid.');

  try {
    const repositories = await getUserRepositories();
    const source = await repositories.invitations.get(
      { id: session.id, role: session.role },
      parsed.data.invitationId,
    );
    if (!source) return fail('Undangan tidak ditemukan.');
    if (!(await repositories.invitations.isSlugAvailable(parsed.data.slug))) {
      return fail('Slug sudah dipakai undangan lain.');
    }

    const copy = await repositories.invitations.duplicate(
      { id: session.id, role: session.role },
      parsed.data.invitationId,
      parsed.data.slug,
    );
    await repositories.adminActions.log(
      { id: session.id, role: session.role },
      { action: 'invitation.duplicate', target: source.slug, detail: `salinan /${copy.slug}` },
    );
    revalidateAdmin();
    return { status: 'ok', message: `Undangan diduplikasi menjadi /${copy.slug}.` };
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function deleteInvitationAdminAction(input: unknown): Promise<AdminActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await adminAllowed(session.id))) return fail('Terlalu banyak aksi admin. Coba lagi nanti.');
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return fail('Data penghapusan tidak valid.');

  try {
    const repositories = await getUserRepositories();
    const source = await repositories.invitations.get(
      { id: session.id, role: session.role },
      parsed.data.invitationId,
    );
    if (!source) return fail('Undangan tidak ditemukan.');
    if (source.slug !== parsed.data.confirmSlug.trim().toLowerCase()) {
      return fail('Slug konfirmasi tidak cocok. Undangan tidak dihapus.');
    }

    await repositories.invitations.remove(
      { id: session.id, role: session.role },
      parsed.data.invitationId,
    );
    await repositories.adminActions.log(
      { id: session.id, role: session.role },
      { action: 'invitation.delete', target: source.slug },
    );
    revalidateAdmin();
    return { status: 'ok', message: `Undangan /${source.slug} dihapus.` };
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function addBlockedWordAction(input: unknown): Promise<AdminActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await adminAllowed(session.id))) return fail('Terlalu banyak aksi admin. Coba lagi nanti.');
  const parsed = wordSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Kata tidak valid.');

  try {
    const repositories = await getUserRepositories();
    await repositories.moderation.addWord({ id: session.id, role: session.role }, parsed.data.word);
    await repositories.adminActions.log(
      { id: session.id, role: session.role },
      { action: 'word.add', target: parsed.data.word },
    );
    revalidatePath('/admin/kata-terlarang');
    return { status: 'ok', message: `Kata "${parsed.data.word}" ditambahkan.` };
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function removeBlockedWordAction(input: unknown): Promise<AdminActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await adminAllowed(session.id))) return fail('Terlalu banyak aksi admin. Coba lagi nanti.');
  const parsed = wordSchema.safeParse(input);
  if (!parsed.success) return fail('Kata tidak valid.');

  try {
    const repositories = await getUserRepositories();
    const done = await repositories.moderation.removeWord(
      { id: session.id, role: session.role },
      parsed.data.word,
    );
    if (!done) return fail('Kata tidak ada di daftar.');
    await repositories.adminActions.log(
      { id: session.id, role: session.role },
      { action: 'word.remove', target: parsed.data.word },
    );
    revalidatePath('/admin/kata-terlarang');
    return { status: 'ok', message: `Kata "${parsed.data.word}" dihapus.` };
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function importBlockedWordsAction(input: unknown): Promise<AdminActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await adminAllowed(session.id))) return fail('Terlalu banyak aksi admin. Coba lagi nanti.');
  const parsed = wordsSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Daftar kata tidak valid.');

  try {
    const repositories = await getUserRepositories();
    const added = await repositories.moderation.addWords(
      { id: session.id, role: session.role },
      parsed.data.words,
    );
    await repositories.adminActions.log(
      { id: session.id, role: session.role },
      {
        action: 'word.import',
        target: `${parsed.data.words.length} baris`,
        detail: `${added} baru`,
      },
    );
    revalidatePath('/admin/kata-terlarang');
    return { status: 'ok', message: `${added} kata baru diimpor.` };
  } catch (error) {
    return fail(errorMessage(error));
  }
}

/**
 * Kirim ulang email keputusan order (Fase 14). Dipakai tombol admin saat
 * email gagal atau saat notifikasi perlu dikirim ulang secara manual.
 */
export async function resendOrderEmailAction(input: unknown): Promise<AdminActionResult> {
  const session = await requireRole(['super_admin']);
  if (!(await adminAllowed(session.id))) return fail('Terlalu banyak aksi admin. Coba lagi nanti.');
  const parsed = z
    .object({ orderId: z.string().uuid(), decision: z.enum(['approved', 'rejected']) })
    .safeParse(input);
  if (!parsed.success) return fail('Data email tidak valid.');

  try {
    const repositories = await getUserRepositories();
    const orders = await repositories.orders.listForReview({
      id: session.id,
      role: session.role,
    });
    const order = orders.find((item) => item.id === parsed.data.orderId);
    if (!order) return fail('Pesanan tidak ditemukan.');

    const owner = await repositories.profiles.get(order.ownerId);
    if (!owner) return fail('Pemilik pesanan tidak ditemukan.');

    const result = await sendOrderDecisionEmail({
      to: owner.email,
      name: owner.fullName,
      invitationSlug: order.invitationSlug,
      tier: order.tier,
      amount: order.amount,
      decision: parsed.data.decision,
      appUrl: env.NEXT_PUBLIC_APP_URL,
    });

    await repositories.adminActions.log(
      { id: session.id, role: session.role },
      {
        action: 'order.email',
        target: order.invitationSlug,
        detail: `${parsed.data.decision} → ${result.provider}${isProduction ? '' : ' (mode lokal)'}`,
      },
    );
    return {
      status: 'ok',
      message:
        result.provider === 'resend'
          ? 'Email dikirim lewat Resend.'
          : 'RESEND_API_KEY belum diisi, jadi email hanya dicatat di outbox lokal.',
    };
  } catch (error) {
    return fail(errorMessage(error));
  }
}
