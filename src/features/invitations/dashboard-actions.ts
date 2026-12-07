'use server';

import { revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { buildDefaultContent } from '@/lib/content/defaults';
import { getRepositories } from '@/lib/repositories';
import { RepositoryError } from '@/lib/repositories/types';
import { validateSlug } from '@/lib/slug/blocklist';
import { contentSchema } from '@/lib/zod-schemas/content';
import { designSchema } from '@/lib/zod-schemas/design';
import { THEME_SLUGS } from '@/themes/_core/registry';
import type { InvitationDTO, Lang, PlanTier } from '@/types/dto';

/* -------------------------------------------------------------------------- */
/* Autosave konten + desain                                                   */
/* -------------------------------------------------------------------------- */

export type SaveDraftResult =
  | { status: 'saved'; updatedAt: string }
  | { status: 'conflict'; current: InvitationDTO }
  | { status: 'error'; message: string };

const saveDraftSchema = z.object({
  invitationId: z.string().uuid('Undangan tidak valid.'),
  content: contentSchema,
  design: designSchema.optional(),
  expectedUpdatedAt: z.string().trim().max(40).nullable().optional(),
});

export async function saveDraftAction(input: {
  invitationId: string;
  content: unknown;
  design?: unknown;
  expectedUpdatedAt?: string | null;
}): Promise<SaveDraftResult> {
  const session = await requireSession();
  const actor = { id: session.id, role: session.role };

  const parsed = saveDraftSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Data undangan tidak valid.',
    };
  }

  const repositories = getRepositories();
  try {
    // Konten SELALU disimpan; desain hanya bila payload menyertakannya.
    const saved = await repositories.invitations.saveContent(
      actor,
      parsed.data.invitationId,
      parsed.data.content,
      parsed.data.expectedUpdatedAt ?? null,
    );
    if (!saved.ok && saved.code === 'conflict') {
      return { status: 'conflict', current: saved.current };
    }
    if (!saved.ok) {
      return { status: 'error', message: 'Undangan tidak ditemukan atau bukan milik Anda.' };
    }

    let updatedAt = saved.updatedAt;
    if (parsed.data.design && Object.keys(parsed.data.design).length > 0) {
      const designSaved = await repositories.invitations.updateDesign(
        actor,
        parsed.data.invitationId,
        parsed.data.design,
        updatedAt,
      );
      if (!designSaved.ok && designSaved.code === 'conflict') {
        return { status: 'conflict', current: designSaved.current };
      }
      if (!designSaved.ok) {
        return { status: 'error', message: 'Gagal menyimpan desain undangan.' };
      }
      updatedAt = designSaved.updatedAt;
    }

    // Undangan publik memakai cache ber-tag; isi baru harus segera terlihat.
    revalidateTag('public-invitation');
    return { status: 'saved', updatedAt };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Gagal menyimpan undangan.',
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Cek ketersediaan slug                                                      */
/* -------------------------------------------------------------------------- */

export interface SlugCheckResult {
  available: boolean;
  slug: string;
  message: string;
}

export async function checkSlugAction(rawSlug: string): Promise<SlugCheckResult> {
  const slug = rawSlug.trim().toLowerCase();
  const invalid = validateSlug(slug);
  if (invalid) return { available: false, slug, message: invalid };

  const repositories = getRepositories();
  try {
    const available = await repositories.invitations.isSlugAvailable(slug);
    return {
      available,
      slug,
      message: available ? 'Slug tersedia.' : 'Slug sudah dipakai undangan lain.',
    };
  } catch {
    return { available: false, slug, message: 'Gagal memeriksa slug. Coba lagi.' };
  }
}

/* -------------------------------------------------------------------------- */
/* Buat undangan                                                              */
/* -------------------------------------------------------------------------- */

export interface CreateInvitationState {
  status: 'idle' | 'error';
  message?: string;
  fieldErrors?: Record<string, string>;
}

const PLAN_BY_TIER: Record<string, PlanTier> = {
  basic: 'basic',
  premium: 'premium',
  eksklusif: 'eksklusif',
  luxury: 'luxury',
};

const createSchema = z.object({
  themeSlug: z.string().trim().min(1, 'Pilih tema undangan.'),
  brideName: z.string().trim().min(1, 'Nama mempelai wanita wajib diisi.').max(60),
  groomName: z.string().trim().min(1, 'Nama mempelai pria wajib diisi.').max(60),
  slug: z.string().trim().min(1, 'Slug wajib diisi.').max(60),
  date: z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).optional(),
  lang: z.enum(['id', 'en']).optional(),
});

export async function createInvitationAction(
  _prevState: CreateInvitationState,
  formData: FormData,
): Promise<CreateInvitationState> {
  const session = await requireSession();
  const actor = { id: session.id, role: session.role };

  const parsed = createSchema.safeParse({
    themeSlug: formData.get('themeSlug'),
    brideName: formData.get('brideName'),
    groomName: formData.get('groomName'),
    slug: formData.get('slug'),
    date: formData.get('date') ?? '',
    lang: formData.get('lang') ?? 'id',
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      fieldErrors[key] ??= issue.message;
    }
    return { status: 'error', message: 'Periksa kembali isian Anda.', fieldErrors };
  }

  const slug = parsed.data.slug.toLowerCase();
  const slugError = validateSlug(slug);
  if (slugError) {
    return { status: 'error', message: slugError, fieldErrors: { slug: slugError } };
  }

  if (!THEME_SLUGS.includes(parsed.data.themeSlug)) {
    return {
      status: 'error',
      message: 'Tema tidak dikenal.',
      fieldErrors: { themeSlug: 'Tema tidak dikenal.' },
    };
  }

  const repositories = getRepositories();
  let themeTier: PlanTier = 'basic';
  try {
    const theme = await repositories.themes.get(parsed.data.themeSlug);
    themeTier = PLAN_BY_TIER[theme?.tier ?? 'basic'] ?? 'basic';
    if (!(await repositories.invitations.isSlugAvailable(slug))) {
      return {
        status: 'error',
        message: 'Slug sudah dipakai undangan lain.',
        fieldErrors: { slug: 'Slug sudah dipakai undangan lain.' },
      };
    }

    const created = await repositories.invitations.create(actor, {
      slug,
      themeSlug: parsed.data.themeSlug,
      plan: themeTier,
      lang: (parsed.data.lang ?? 'id') as Lang,
      ownerId: session.id,
      content: buildDefaultContent({
        brideName: parsed.data.brideName,
        groomName: parsed.data.groomName,
        date: parsed.data.date ?? '',
      }),
    });

    revalidateTag('public-invitation');
    redirect(`/configuration/${created.id}`);
  } catch (error) {
    if (error instanceof RepositoryError) {
      return { status: 'error', message: error.message };
    }
    throw error;
  }
}

/** Dipakai tombol "Aktifkan" — pembayaran sungguhan menyusul di Fase 9. */
export async function activationInfoAction(invitationId: string): Promise<{ message: string }> {
  const session = await requireSession();
  const invitation = await getRepositories().invitations.get(
    { id: session.id, role: session.role },
    invitationId,
  );
  if (!invitation) return { message: 'Undangan tidak ditemukan.' };
  return {
    message:
      'Pembayaran online (Midtrans) aktif di Fase 9. Sementara ini undangan tetap bisa dipakai selama masa trial.',
  };
}

export type { InvitationDTO };
