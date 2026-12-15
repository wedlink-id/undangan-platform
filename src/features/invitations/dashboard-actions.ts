'use server';

import { DESIGN_LOCK_MESSAGE, resolveDesignLock } from '@/features/invitations/design-lock';
import { revalidatePath, revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { buildDefaultContent } from '@/lib/content/defaults';
import { getUserRepositories } from '@/lib/repositories/server';
import { RepositoryError } from '@/lib/repositories/types';
import { validateSlug } from '@/lib/slug/blocklist';
import { contentSchema } from '@/lib/zod-schemas/content';
import { designSchema } from '@/lib/zod-schemas/design';
import { ALL_THEME_SLUGS, getThemeManifest, hasTheme } from '@/themes/_core/registry';
import {
  sanitizeContentForPlan,
  sanitizeSectionVisibility,
  themeAllowedForPlan,
} from '@/lib/plans/gating';
import { isAllowedFontStack } from '@/lib/theme-options';
import { completeSectionOrder } from '@/lib/sections/editor';
import { sanitizeLayouts } from '@/themes/_core/layouts';
import { SECTION_KEYS } from '@/types/section-data';
import type { SectionKey } from '@/types/section-data';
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

  const repositories = await getUserRepositories();
  try {
    const current = await repositories.invitations.get(actor, parsed.data.invitationId);
    if (!current) {
      return { status: 'error', message: 'Undangan tidak ditemukan atau bukan milik Anda.' };
    }
    const plan = await repositories.plans.get(current.plan);
    if (!plan) return { status: 'error', message: 'Paket undangan tidak dikenali.' };

    // Gating di server: data fitur yang tidak ada di paket dibuang, bukan hanya
    // disembunyikan di UI.
    const gated = sanitizeContentForPlan(parsed.data.content, plan.features);
    if (gated.stripped.length > 0) {
      return {
        status: 'error',
        message: 'Fitur terkunci pada paket ini tidak bisa disimpan.',
      };
    }
    if (gated.content.gallery.length > plan.galleryLimit) {
      return {
        status: 'error',
        message: `Galeri paket ${plan.name} maksimal ${plan.galleryLimit} foto.`,
      };
    }
    for (const stack of Object.values(parsed.data.design?.fonts ?? {})) {
      if (stack && !isAllowedFontStack(stack)) {
        return { status: 'error', message: 'Font yang dipilih tidak tersedia.' };
      }
    }

    // Varian & preset tata letak divalidasi terhadap manifest tema di SERVER:
    // id asing dibuang, varian tak dikenal ditolak.
    const themeManifest = getThemeManifest(current.themeSlug);
    if (
      parsed.data.design?.colorwayId &&
      !(themeManifest.colorways ?? []).some(
        (colorway) => colorway.id === parsed.data.design?.colorwayId,
      )
    ) {
      return { status: 'error', message: 'Varian warna tidak tersedia untuk tema ini.' };
    }
    const safeLayouts = parsed.data.design?.layouts
      ? sanitizeLayouts(themeManifest, parsed.data.design.layouts)
      : undefined;

    // Kunci desain vendor (docs/17 §2): konten masih boleh diubah klien,
    // tetapi desain/tema tidak — ditolak di server, bukan hanya di UI.
    if (parsed.data.design && Object.keys(parsed.data.design).length > 0) {
      const designLock = await resolveDesignLock(actor, current, (vendorId) =>
        repositories.vendors.getById(vendorId),
      );
      if (designLock.locked) {
        return { status: 'error', message: DESIGN_LOCK_MESSAGE };
      }
    }

    // Konten SELALU disimpan; desain hanya bila payload menyertakannya.
    const saved = await repositories.invitations.saveContent(
      actor,
      parsed.data.invitationId,
      gated.content,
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
        safeLayouts ? { ...parsed.data.design, layouts: safeLayouts } : parsed.data.design,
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

  const repositories = await getUserRepositories();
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
  /** Vendor membuat undangan untuk kliennya. */
  ownerId: z.string().uuid().optional(),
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
    ownerId: formData.get('ownerId')?.toString() || undefined,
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

  if (!ALL_THEME_SLUGS.includes(parsed.data.themeSlug)) {
    return {
      status: 'error',
      message: 'Tema tidak dikenal.',
      fieldErrors: { themeSlug: 'Tema tidak dikenal.' },
    };
  }

  const repositories = await getUserRepositories();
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
      ownerId: parsed.data.ownerId ?? session.id,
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

export type { InvitationDTO };

/* -------------------------------------------------------------------------- */
/* Urutan & visibilitas section                                               */
/* -------------------------------------------------------------------------- */

export type SectionsSaveResult =
  | { status: 'saved'; sectionOrder: SectionKey[]; sectionVisible: Record<string, boolean> }
  | { status: 'error'; message: string };

const sectionsSchema = z.object({
  invitationId: z.string().uuid('Undangan tidak valid.'),
  sectionOrder: z.array(z.string().trim().max(40)).max(40),
  sectionVisible: z.record(z.string().trim().max(40), z.boolean()),
});

export async function saveSectionsAction(input: unknown): Promise<SectionsSaveResult> {
  const session = await requireSession();
  const actor = { id: session.id, role: session.role };
  const parsed = sectionsSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: 'Data urutan section tidak valid.' };
  }

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };
  const plan = await repositories.plans.get(invitation.plan);
  if (!plan) return { status: 'error', message: 'Paket undangan tidak dikenali.' };

  const lock = await resolveDesignLock(actor, invitation, (vendorId) =>
    repositories.vendors.getById(vendorId),
  );
  if (lock.locked) return { status: 'error', message: DESIGN_LOCK_MESSAGE };

  const sectionOrder = completeSectionOrder(parsed.data.sectionOrder);
  const gated = sanitizeSectionVisibility(parsed.data.sectionVisible, plan.features);
  const sectionVisible: Record<string, boolean> = {};
  for (const key of SECTION_KEYS) sectionVisible[key] = gated[key] === true;

  try {
    await repositories.invitations.updateSections(actor, invitation.id, {
      sectionOrder,
      sectionVisible,
    });
    revalidateTag('public-invitation');
    return { status: 'saved', sectionOrder, sectionVisible };
  } catch {
    return { status: 'error', message: 'Gagal menyimpan urutan section.' };
  }
}

/* -------------------------------------------------------------------------- */
/* Ganti tema                                                                 */
/* -------------------------------------------------------------------------- */

export type ThemeApplyResult =
  | { status: 'saved'; themeSlug: string }
  | { status: 'locked'; message: string }
  | { status: 'error'; message: string };

export async function applyThemeAction(input: {
  invitationId: string;
  themeSlug: string;
}): Promise<ThemeApplyResult> {
  const session = await requireSession();
  const actor = { id: session.id, role: session.role };

  const parsed = z
    .object({ invitationId: z.string().uuid(), themeSlug: z.string().trim().max(60) })
    .safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'Data tema tidak valid.' };
  if (!hasTheme(parsed.data.themeSlug)) return { status: 'error', message: 'Tema tidak dikenal.' };

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

  const lock = await resolveDesignLock(actor, invitation, (vendorId) =>
    repositories.vendors.getById(vendorId),
  );
  if (lock.locked) return { status: 'locked', message: DESIGN_LOCK_MESSAGE };

  const manifest = getThemeManifest(parsed.data.themeSlug);
  if (!themeAllowedForPlan(manifest.tier, invitation.plan)) {
    return {
      status: 'locked',
      message: `Tema ${manifest.name} tersedia mulai paket ${manifest.tier}. Upgrade paket untuk memakainya.`,
    };
  }

  try {
    await repositories.invitations.updateTheme(actor, invitation.id, manifest.slug);
    revalidateTag('public-invitation');
    return { status: 'saved', themeSlug: manifest.slug };
  } catch {
    return { status: 'error', message: 'Gagal mengganti tema.' };
  }
}

/* -------------------------------------------------------------------------- */
/* Pengaturan undangan (slug, bahasa, privasi, zona waktu)                    */
/* -------------------------------------------------------------------------- */

export type SettingsActionResult =
  | { status: 'saved'; slug?: string; message?: string }
  | { status: 'error'; message: string; field?: string };

const timezoneSchema = z.enum(['WIB', 'WITA', 'WIT']);

const musicSchema = z.object({
  url: z.string().trim().max(500).optional(),
  title: z.string().trim().max(120).optional(),
  muted: z.boolean().optional(),
});

const settingsSchema = z.object({
  invitationId: z.string().uuid('Undangan tidak valid.'),
  slug: z.string().trim().max(60).optional(),
  lang: z.enum(['id', 'en']).optional(),
  isIndexable: z.boolean().optional(),
  timezone: timezoneSchema.optional(),
  music: musicSchema.optional(),
});

export async function updateSettingsAction(input: unknown): Promise<SettingsActionResult> {
  const session = await requireSession();
  const actor = { id: session.id, role: session.role };
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  }

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };
  const plan = await repositories.plans.get(invitation.plan);

  const patch: {
    slug?: string;
    lang?: 'id' | 'en';
    isIndexable?: boolean;
    music?: { url?: string; title?: string; muted?: boolean };
  } = {};
  if (parsed.data.music) patch.music = parsed.data.music;

  if (parsed.data.slug !== undefined) {
    const slug = parsed.data.slug.trim().toLowerCase();
    if (slug !== invitation.slug) {
      const invalid = validateSlug(slug);
      if (invalid) return { status: 'error', message: invalid, field: 'slug' };
      if (!(await repositories.invitations.isSlugAvailable(slug))) {
        return { status: 'error', message: 'Slug sudah dipakai undangan lain.', field: 'slug' };
      }
      patch.slug = slug;
    }
  }

  if (parsed.data.lang !== undefined && parsed.data.lang !== invitation.lang) {
    if (parsed.data.lang === 'en' && plan?.features.bilingual !== true) {
      return {
        status: 'error',
        message: 'Bahasa Inggris tersedia mulai paket Eksklusif.',
        field: 'lang',
      };
    }
    patch.lang = parsed.data.lang;
  }

  if (parsed.data.isIndexable !== undefined) patch.isIndexable = parsed.data.isIndexable;

  try {
    if (Object.keys(patch).length > 0) {
      const result = await repositories.invitations.updateSettings(actor, invitation.id, patch);
      if (!result.ok) {
        if (result.code === 'duplicate_slug') {
          return { status: 'error', message: 'Slug sudah dipakai undangan lain.', field: 'slug' };
        }
        return { status: 'error', message: 'Gagal menyimpan pengaturan.' };
      }
    }

    if (parsed.data.timezone) {
      const content = structuredClone(invitation.content);
      content.countdown.timezone = parsed.data.timezone;
      content.events = content.events.map((event) => ({
        ...event,
        tz: parsed.data.timezone ?? event.tz,
      }));
      await repositories.invitations.saveContent(actor, invitation.id, content);
    }

    revalidateTag('public-invitation');
    return {
      status: 'saved',
      slug: patch.slug,
      message: patch.slug
        ? 'Slug diperbarui. Link lama tidak berlaku lagi.'
        : 'Pengaturan disimpan.',
    };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Gagal menyimpan pengaturan.',
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Duplikat & hapus undangan                                                  */
/* -------------------------------------------------------------------------- */

async function uniqueSlug(base: string): Promise<string> {
  const repositories = await getUserRepositories();
  const trimmed = base.slice(0, 50);
  let candidate = `${trimmed}-copy`;
  let index = 2;
  while (!(await repositories.invitations.isSlugAvailable(candidate))) {
    candidate = `${trimmed}-copy-${index}`;
    index += 1;
    if (index > 40) break;
  }
  return candidate;
}

export async function duplicateInvitationAction(
  invitationId: string,
): Promise<{ status: 'error'; message: string }> {
  const session = await requireSession();
  const actor = { id: session.id, role: session.role };
  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

  const slug = await uniqueSlug(invitation.slug);
  const copy = await repositories.invitations.duplicate(actor, invitation.id, slug);
  revalidateTag('public-invitation');
  redirect(`/configuration/${copy.id}`);
}

const deleteSchema = z.object({
  invitationId: z.string().uuid('Undangan tidak valid.'),
  confirm: z.string().trim().min(1, 'Ketik nama undangan untuk konfirmasi.'),
});

export type DeleteInvitationState = { status: 'error'; message: string } | { status: 'idle' };

export async function deleteInvitationAction(
  _prevState: DeleteInvitationState,
  formData: FormData,
): Promise<DeleteInvitationState> {
  const session = await requireSession();
  const actor = { id: session.id, role: session.role };
  const parsed = deleteSchema.safeParse({
    invitationId: formData.get('invitationId'),
    confirm: formData.get('confirm'),
  });
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  }

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

  const expected = invitation.slug;
  if (parsed.data.confirm.toLowerCase() !== expected.toLowerCase()) {
    return {
      status: 'error',
      message: `Konfirmasi tidak cocok. Ketik "${expected}" untuk menghapus.`,
    };
  }

  await repositories.invitations.remove(actor, invitation.id);
  revalidateTag('public-invitation');
  redirect('/configuration');
}

/* -------------------------------------------------------------------------- */
/* Izin portofolio (keputusan docs/ROADMAP §5.4 no. 4)                         */
/* -------------------------------------------------------------------------- */

export interface PortfolioConsentResult {
  status: 'saved' | 'error';
  message?: string;
}

/**
 * Pemilik menyalakan/mematikan izin menampilkan undangannya di halaman tema.
 * Opt-in: tidak pernah dinyalakan otomatis, dan bisa dicabut kapan saja.
 */
export async function setPortfolioConsentAction(input: unknown): Promise<PortfolioConsentResult> {
  const session = await requireSession();
  const actor = { id: session.id, role: session.role };

  const parsed = z
    .object({ invitationId: z.string().uuid(), consent: z.boolean() })
    .safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'Data izin tidak valid.' };

  const ok = await (
    await getUserRepositories()
  ).invitations
    .setPortfolioConsent(actor, parsed.data.invitationId, parsed.data.consent)
    .catch(() => false);

  if (!ok) return { status: 'error', message: 'Izin gagal disimpan.' };

  revalidateTag('public-invitation');
  // Halaman detail tema di-prerender per slug; izin berubah → segarkan semuanya.
  revalidatePath('/design/[slug]', 'page');
  revalidatePath('/design', 'page');
  revalidatePath(`/configuration/${parsed.data.invitationId}`);
  return {
    status: 'saved',
    message: parsed.data.consent
      ? 'Izin disimpan. Undangan Anda bisa tampil sebagai contoh.'
      : 'Izin dicabut. Undangan Anda tidak lagi tampil sebagai contoh.',
  };
}

/* -------------------------------------------------------------------------- */
/* Tamu private (Fase 16)                                                     */
/* -------------------------------------------------------------------------- */

export interface PrivateToggleResult {
  status: 'saved' | 'error';
  message: string;
}

/**
 * Pemilik menyalakan/mematikan undangan privat (hanya tamu terdaftar dengan
 * kode valid). Ditegakkan lagi di RPC `public_invitation`; action ini hanya
 * memvalidasi hak (pemilik/vendor induk) dan fitur paket.
 */
export async function setInvitationPrivateAction(input: unknown): Promise<PrivateToggleResult> {
  const session = await requireSession();
  const actor = { id: session.id, role: session.role };

  const parsed = z
    .object({ invitationId: z.string().uuid(), isPrivate: z.boolean() })
    .safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'Data privasi tidak valid.' };

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

  const plan = await repositories.plans.get(invitation.plan);
  if (!plan) return { status: 'error', message: 'Paket undangan tidak dikenali.' };

  if (parsed.data.isPrivate && plan.features.privateGuests !== true) {
    return {
      status: 'error',
      message: 'Tamu private tersedia mulai paket Premium.',
    };
  }

  const ok = await repositories.invitations
    .setPrivate(actor, parsed.data.invitationId, parsed.data.isPrivate)
    .catch(() => false);
  if (!ok) return { status: 'error', message: 'Privasi gagal disimpan.' };

  revalidateTag('public-invitation');
  revalidatePath(`/configuration/${parsed.data.invitationId}`);
  revalidatePath(`/${invitation.slug}`, 'page');
  return {
    status: 'saved',
    message: parsed.data.isPrivate
      ? 'Undangan kini privat. Hanya tamu terdaftar dengan kode valid yang bisa membuka.'
      : 'Undangan kembali publik. Siapa pun dengan tautan bisa membuka.',
  };
}
