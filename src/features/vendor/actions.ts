'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireRole } from '@/lib/auth/session';
import { getAdminRepositories, getUserRepositories } from '@/lib/repositories/server';
import { RepositoryError } from '@/lib/repositories/types';
import { createMockUser } from '@/lib/auth/mock-store';
import { sendEmail } from '@/lib/email';
import { env } from '@/lib/env';
import { rateLimit } from '@/lib/rate-limit';

/**
 * Aksi area vendor (/mitra, docs/17). Peran `reseller` = vendor.
 * Semua input divalidasi Zod di server dan kepemilikan data diperiksa di
 * repository (mock: pengecekan aktor; Supabase: RLS).
 */

export type VendorActionResult =
  { status: 'ok'; message: string } | { status: 'error'; message: string };

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null));

const profileSchema = z.object({
  businessName: z.string().trim().min(3, 'Nama usaha minimal 3 karakter.').max(80),
  logoUrl: optionalUrl,
  instagram: optionalUrl,
  whatsapp: z
    .string()
    .trim()
    .max(24)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  welcomeText: z.string().trim().max(280).optional(),
  accentColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-f]{6}$/i, 'Warna harus format #rrggbb.')
    .optional()
    .or(z.literal('')),
  allowClientDesign: z.boolean().optional(),
});

const priceSchema = z.object({
  plan: z.enum(['basic', 'premium', 'eksklusif', 'luxury']),
  sellPrice: z.coerce.number().int().min(0).max(100_000_000),
});

const clientSchema = z.object({
  fullName: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80),
  email: z.string().trim().toLowerCase().email('Email tidak valid.'),
});

function fail(message: string): VendorActionResult {
  return { status: 'error', message };
}

function errorMessage(error: unknown): string {
  return error instanceof RepositoryError ? error.message : 'Aksi gagal diproses.';
}

function normalizeUrl(value: string | null, kind: 'logo' | 'instagram'): string | null {
  if (!value) return null;
  if (kind === 'logo') return value;
  if (value.startsWith('http://') || value.startsWith('https://')) return value;
  const handle = value.replace(/^@/, '');
  return `https://instagram.com/${handle}`;
}

function normalizeWhatsapp(value: string | null): string | null {
  if (!value) return null;
  const digits = value.replace(/[^\d]/g, '');
  return digits.length >= 8 ? digits : null;
}

export async function updateVendorProfileAction(input: unknown): Promise<VendorActionResult> {
  const session = await requireRole(['reseller', 'super_admin']);
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Data profil tidak valid.');

  try {
    const repositories = await getUserRepositories();
    const vendor = await repositories.vendors.getOwn({ id: session.id, role: session.role });
    if (!vendor) return fail('Profil vendor belum ada.');

    await repositories.vendors.update(
      { id: session.id, role: session.role },
      {
        businessName: parsed.data.businessName,
        logoUrl: normalizeUrl(parsed.data.logoUrl, 'logo'),
        instagram: normalizeUrl(parsed.data.instagram, 'instagram'),
        whatsapp: normalizeWhatsapp(parsed.data.whatsapp),
        welcomeText: parsed.data.welcomeText ?? '',
        accentColor: parsed.data.accentColor ? parsed.data.accentColor.toLowerCase() : null,
        allowClientDesign: parsed.data.allowClientDesign ?? true,
      },
    );
    revalidatePath('/mitra');
    revalidatePath('/mitra/profil');
    return { status: 'ok', message: 'Profil usaha tersimpan.' };
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function setVendorPriceAction(input: unknown): Promise<VendorActionResult> {
  const session = await requireRole(['reseller', 'super_admin']);
  const parsed = priceSchema.safeParse(input);
  if (!parsed.success) return fail('Harga jual tidak valid.');

  try {
    const repositories = await getUserRepositories();
    const plans = await repositories.plans.listActive();
    const plan = plans.find((item) => item.tier === parsed.data.plan);
    if (!plan) return fail('Paket tidak ditemukan.');
    if (parsed.data.sellPrice < plan.price) {
      return fail(
        `Harga jual di bawah modal platform (${new Intl.NumberFormat('id-ID', {
          style: 'currency',
          currency: 'IDR',
          maximumFractionDigits: 0,
        }).format(plan.price)}). Naikkan harga jual.`,
      );
    }

    await repositories.vendors.setPrice(
      { id: session.id, role: session.role },
      parsed.data.plan,
      parsed.data.sellPrice,
    );
    revalidatePath('/mitra/harga');
    revalidatePath('/mitra');
    return { status: 'ok', message: 'Harga jual diperbarui.' };
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export interface CreateClientResult {
  status: 'ok' | 'error';
  message: string;
  /** Kata sandi sementara — hanya ditampilkan sekali ke vendor. */
  temporaryPassword?: string;
  clientId?: string;
}

/**
 * Vendor membuat akun klien. Kata sandi sementara dibuat di server, ditampilkan
 * sekali ke vendor, dan dikirim lewat email (Resend bila aktif, selain itu
 * outbox lokal). Klien bisa menggantinya lewat halaman masuk.
 */
export async function createClientAccountAction(input: unknown): Promise<CreateClientResult> {
  const session = await requireRole(['reseller', 'super_admin']);
  const limit = await rateLimit({
    key: `vendor-client:${session.id}`,
    limit: 20,
    windowSec: 600,
  });
  if (!limit.success) {
    return { status: 'error', message: 'Terlalu banyak pembuatan akun klien. Coba lagi nanti.' };
  }
  const parsed = clientSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Data klien tidak valid.',
    };
  }

  const temporaryPassword = `Mitra${Math.random().toString(36).slice(2, 8)}${Math.floor(Math.random() * 90 + 10)}`;
  const created = createMockUser({
    email: parsed.data.email,
    password: temporaryPassword,
    fullName: parsed.data.fullName,
    role: 'client',
  });
  if (!created.ok) return { status: 'error', message: created.message };

  try {
    // Service role setelah requireRole: penetapan role/afiliasi vendor termasuk kolom terjaga.
    const repositories = await getAdminRepositories();
    await repositories.profiles.ensureProfile({
      id: created.user.id,
      fullName: created.user.fullName,
      email: created.user.email,
      role: 'client',
      resellerId: session.id,
    });
    await sendEmail({
      to: created.user.email,
      subject: 'Akun undangan Anda sudah dibuat',
      text: [
        `Halo ${created.user.fullName},`,
        '',
        `Akun undangan digital Anda sudah dibuat oleh vendor kami.`,
        `Masuk di ${env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')}/login`,
        `Email: ${created.user.email}`,
        `Kata sandi sementara: ${temporaryPassword}`,
        '',
        'Silakan ganti kata sandi setelah masuk.',
      ].join('\n'),
    });
    revalidatePath('/mitra');
    return {
      status: 'ok',
      message: `Akun klien ${created.user.email} dibuat. Kata sandi sementara juga dikirim lewat email.`,
      temporaryPassword,
      clientId: created.user.id,
    };
  } catch (error) {
    return { status: 'error', message: errorMessage(error) };
  }
}

const vendorCreateSchema = z.object({
  businessName: z.string().trim().min(3, 'Nama usaha minimal 3 karakter.').max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Slug minimal 3 karakter.')
    .max(60)
    .regex(/^[a-z0-9][a-z0-9-]*$/, 'Slug: huruf kecil, angka, tanda hubung.'),
});

/** Reseller yang belum punya profil usaha melengkapi profilnya di sini. */
export async function createVendorProfileAction(input: unknown): Promise<VendorActionResult> {
  const session = await requireRole(['reseller', 'super_admin']);
  const parsed = vendorCreateSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Data usaha tidak valid.');

  try {
    const repositories = await getUserRepositories();
    const existing = await repositories.vendors.getOwn({ id: session.id, role: session.role });
    if (existing) return fail('Profil usaha sudah ada.');
    if (!(await repositories.vendors.isSlugAvailable(parsed.data.slug))) {
      return fail('Slug usaha sudah dipakai vendor lain.');
    }
    await repositories.vendors.create(
      { id: session.id, role: session.role },
      { businessName: parsed.data.businessName, slug: parsed.data.slug },
    );
    revalidatePath('/mitra');
    return { status: 'ok', message: 'Profil usaha dibuat.' };
  } catch (error) {
    return fail(errorMessage(error));
  }
}
