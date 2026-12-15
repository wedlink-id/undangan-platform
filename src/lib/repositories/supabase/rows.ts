import { z } from 'zod';
import type {
  GuestDTO,
  GuestGroupDTO,
  InvitationDTO,
  InvitationSnapshot,
  InvitationVersionDTO,
  OrderDTO,
  PlanRecord,
  ProfileDTO,
  PublicInvitationDTO,
  ThemeRecord,
  WishDTO,
} from '@/types/dto';
import type { ContentOverride, InvitationContent } from '@/types/section-data';
import { contentOverrideSchema, contentSchema } from '@/lib/zod-schemas/content';

/**
 * Mapper baris database → DTO. Dipakai supaya data dari Supabase ikut
 * divalidasi (bukan diasumsikan benar). Skema kolom mengikuti migrasi
 * 20260210090000_init_schema.sql.
 */

const jsonRecord = z.record(z.string(), z.boolean()).catch({});
const designSchema = z
  .object({
    colors: z
      .object({
        primary: z.string().optional(),
        accent: z.string().optional(),
        bg: z.string().optional(),
        surface: z.string().optional(),
        text: z.string().optional(),
        muted: z.string().optional(),
      })
      .partial()
      .optional(),
    fonts: z
      .object({
        display: z.string().optional(),
        body: z.string().optional(),
        script: z.string().optional(),
      })
      .partial()
      .optional(),
    background: z.string().optional(),
    motion: z.enum(['low', 'medium', 'high']).optional(),
    colorwayId: z.string().optional(),
    layouts: z.record(z.string(), z.string()).optional(),
  })
  .catch({});

const musicSchema = z
  .object({
    url: z.string().optional(),
    title: z.string().optional(),
    muted: z.boolean().optional(),
  })
  .catch({});

const optionalText = z
  .string()
  .nullable()
  .transform((value) => value ?? '');

const planTierSchema = z.enum(['basic', 'premium', 'eksklusif', 'luxury']);
const statusSchema = z.enum(['draft', 'trial', 'active', 'expired']);
const langSchema = z.enum(['id', 'en']);
const roleSchema = z.enum(['super_admin', 'reseller', 'client']);
const rsvpStatusSchema = z.enum(['pending', 'hadir', 'tidak', 'ragu']);

export const invitationRowSchema = z.object({
  id: z.string(),
  owner_id: z.string(),
  slug: z.string(),
  theme_slug: z.string(),
  plan: planTierSchema,
  status: statusSchema,
  lang: langSchema,
  content: z.unknown(),
  design: z.unknown(),
  section_order: z.array(z.string()).catch([]),
  section_visible: z.unknown(),
  music: z.unknown(),
  is_indexable: z.boolean().catch(false),
  is_private: z.boolean().catch(false),
  custom_domain: z.string().nullable().catch(null),
  domain_status: z.enum(['none', 'pending', 'verified', 'active', 'failed']).catch('none'),
  domain_checked_at: z.string().nullable().catch(null),
  domain_error: z.string().nullable().catch(null),
  portfolio_consent: z.boolean().catch(false),
  consent_at: z.string().nullable().catch(null),
  vendor_id: z.string().nullable().catch(null).optional(),
  trial_ends_at: z.string().nullable().catch(null),
  activated_at: z.string().nullable().catch(null),
  created_at: z.string(),
  updated_at: z.string(),
});

export type InvitationRow = z.infer<typeof invitationRowSchema>;

export function toInvitationDTO(row: InvitationRow): InvitationDTO {
  return {
    id: row.id,
    ownerId: row.owner_id,
    slug: row.slug,
    themeSlug: row.theme_slug,
    plan: row.plan,
    status: row.status,
    lang: row.lang,
    content: contentSchema.parse(row.content ?? {}) as InvitationContent,
    design: designSchema.parse(row.design ?? {}),
    sectionOrder: row.section_order,
    sectionVisible: jsonRecord.parse(row.section_visible ?? {}),
    music: musicSchema.parse(row.music ?? {}),
    isIndexable: row.is_indexable,
    isPrivate: row.is_private,
    customDomain: row.custom_domain ?? null,
    domainStatus: row.domain_status,
    domainCheckedAt: row.domain_checked_at ?? null,
    domainError: row.domain_error ?? null,
    vendorId: row.vendor_id ?? null,
    portfolioConsent: row.portfolio_consent,
    consentAt: row.consent_at,
    trialEndsAt: row.trial_ends_at,
    activatedAt: row.activated_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const invitationVersionRowSchema = z.object({
  id: z.string(),
  invitation_id: z.string(),
  label: z.string(),
  kind: z.enum(['activation', 'manual', 'restore']),
  snapshot: z.unknown(),
  created_at: z.string(),
});

export type InvitationVersionRow = z.infer<typeof invitationVersionRowSchema>;

export function toInvitationVersionDTO(row: InvitationVersionRow): InvitationVersionDTO {
  const snapshot = row.snapshot as Partial<InvitationSnapshot> | null;
  return {
    id: row.id,
    invitationId: row.invitation_id,
    label: row.label,
    kind: row.kind,
    snapshot: {
      content: contentSchema.parse(snapshot?.content ?? {}) as InvitationContent,
      design: designSchema.parse(snapshot?.design ?? {}),
      themeSlug: typeof snapshot?.themeSlug === 'string' ? snapshot.themeSlug : '',
      sectionOrder: Array.isArray(snapshot?.sectionOrder)
        ? snapshot.sectionOrder.filter((item): item is string => typeof item === 'string')
        : [],
      sectionVisible:
        snapshot?.sectionVisible && typeof snapshot.sectionVisible === 'object'
          ? (snapshot.sectionVisible as Record<string, boolean>)
          : {},
    },
    createdAt: row.created_at,
  };
}

/** Hasil RPC public_invitation (kolom aman saja, tanpa owner). */ export const publicInvitationRowSchema =
  invitationRowSchema
    .omit({
      owner_id: true,
      trial_ends_at: true,
      activated_at: true,
      created_at: true,
      updated_at: true,
    })
    .extend({
      /** Kolom vendor dari RPC public_invitation (boleh null). */
      vendor_slug: z.string().nullish(),
      vendor_name: z.string().nullish(),
      vendor_logo_url: z.string().nullish(),
      vendor_instagram: z.string().nullish(),
      vendor_whatsapp: z.string().nullish(),
    });

export type PublicInvitationRow = z.infer<typeof publicInvitationRowSchema>;

export function toPublicInvitationDTO(row: PublicInvitationRow): PublicInvitationDTO {
  return {
    id: row.id,
    slug: row.slug,
    themeSlug: row.theme_slug,
    plan: row.plan,
    status: row.status,
    lang: row.lang,
    content: contentSchema.parse(row.content ?? {}) as InvitationContent,
    design: designSchema.parse(row.design ?? {}),
    sectionOrder: row.section_order,
    sectionVisible: jsonRecord.parse(row.section_visible ?? {}),
    music: musicSchema.parse(row.music ?? {}),
    isIndexable: row.is_indexable,
    isPrivate: row.is_private,
    vendor:
      row.vendor_slug && row.vendor_name
        ? {
            slug: row.vendor_slug,
            businessName: row.vendor_name,
            logoUrl: row.vendor_logo_url ?? null,
            instagram: row.vendor_instagram ?? null,
            whatsapp: row.vendor_whatsapp ?? null,
          }
        : null,
  };
}

export const guestRowSchema = z.object({
  id: z.string(),
  invitation_id: z.string(),
  group_id: z.string().nullable().catch(null),
  name: z.string(),
  salutation: z.string().nullable().catch(null),
  phone: z.string().nullable().catch(null),
  email: z.string().nullable().catch(null),
  code: z.string(),
  qr_token: z.string().nullish(),
  wa_status: z.enum(['belum', 'terkirim', 'tidak_terkirim']).nullish(),
  wa_status_at: z.string().nullish(),
  pax_limit: z.number().int().catch(2),
  rsvp_status: rsvpStatusSchema.catch('pending'),
  rsvp_pax: z.number().int().nullable().catch(null),
  content_override: z.unknown().optional(),
  opened_at: z.string().nullable().catch(null),
  open_count: z.number().int().catch(0),
});

export type GuestRow = z.infer<typeof guestRowSchema>;

/** Baris RPC get_guest_by_code tidak menyertakan invitation_id (sudah ditentukan pemanggil). */
export const guestByCodeRowSchema = guestRowSchema.omit({ invitation_id: true });

export type GuestByCodeRow = z.infer<typeof guestByCodeRowSchema>;

export function toGuestDTO(row: GuestRow | GuestByCodeRow, invitationId?: string): GuestDTO {
  // Override divalidasi, tapi yang dipakai adalah nilai MENTAH dari DB supaya
  // field yang tidak di-override tidak tertimpa nilai default.
  const parsed = contentOverrideSchema.safeParse(row.content_override ?? {});
  const override = (parsed.success ? (row.content_override ?? {}) : {}) as ContentOverride;

  const resolvedInvitationId = 'invitation_id' in row ? row.invitation_id : (invitationId ?? '');

  return {
    id: row.id,
    invitationId: resolvedInvitationId,
    groupId: row.group_id,
    name: row.name,
    salutation: row.salutation ?? '',
    phone: row.phone ?? null,
    email: row.email ?? null,
    code: row.code,
    qrToken: row.qr_token ?? '',
    waStatus: row.wa_status ?? 'belum',
    waStatusAt: row.wa_status_at ?? null,
    paxLimit: row.pax_limit,
    rsvpStatus: row.rsvp_status,
    rsvpPax: row.rsvp_pax,
    openedAt: row.opened_at ?? null,
    openCount: row.open_count ?? 0,
    contentOverride: override,
  };
}

export const wishRowSchema = z.object({
  id: z.string(),
  invitation_id: z.string(),
  guest_id: z.string().nullable().catch(null),
  name: z.string(),
  message: z.string(),
  is_approved: z.boolean().catch(true),
  created_at: z.string(),
});

export function toWishDTO(row: z.infer<typeof wishRowSchema>): WishDTO {
  return {
    id: row.id,
    invitationId: row.invitation_id,
    guestId: row.guest_id,
    name: row.name,
    message: row.message,
    isApproved: row.is_approved,
    createdAt: row.created_at,
  };
}

export const planRowSchema = z.object({
  id: z.string(),
  tier: planTierSchema,
  name: z.string(),
  price: z.coerce.number(),
  price_before: z.coerce.number().nullable().catch(null),
  gallery_limit: z.number().int().catch(2),
  guest_limit: z.number().int().nullable().catch(null),
  features: z.record(z.string(), z.unknown()).catch({}),
  is_active: z.boolean().catch(true),
  sort_order: z.number().int().catch(0),
});

export function toPlanRecord(row: z.infer<typeof planRowSchema>): PlanRecord {
  return {
    id: row.id,
    tier: row.tier,
    name: row.name,
    price: row.price,
    priceBefore: row.price_before,
    galleryLimit: row.gallery_limit,
    guestLimit: row.guest_limit,
    features: row.features as PlanRecord['features'],
    isActive: row.is_active,
    sortOrder: row.sort_order,
  };
}

export const profileRowSchema = z.object({
  id: z.string(),
  full_name: z.string().nullable().catch(null),
  phone: z.string().nullable().catch(null),
  role: roleSchema.catch('client'),
  reseller_id: z.string().nullable().catch(null),
  email: z.string().optional(),
});

export function toProfileDTO(
  row: z.infer<typeof profileRowSchema>,
  email: string | null = null,
): ProfileDTO {
  return {
    id: row.id,
    fullName: row.full_name ?? '',
    email: row.email ?? email ?? '',
    phone: row.phone,
    role: row.role,
    resellerId: row.reseller_id,
  };
}

export const themeRowSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string().catch(''),
  category: z.array(z.string()).catch([]),
  tier: planTierSchema,
  badges: z.array(z.string()).catch([]),
  palette: z.array(z.string()).catch([]),
  preview_image: z.string().nullable().catch(null),
  is_published: z.boolean().catch(false),
  sort_order: z.number().int().catch(0),
  family: z.string().catch('legacy'),
  tags: z.array(z.string()).catch([]),
  released_at: z.string().nullable().optional(),
  flexible: z.boolean().catch(false),
  event_types: z.array(z.string()).catch(['pernikahan']),
  usage_count_30d: z.number().int().catch(0),
});

export function toThemeRecord(row: z.infer<typeof themeRowSchema>): ThemeRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    category: row.category,
    tier: row.tier,
    badges: row.badges,
    palette: row.palette,
    previewImage: row.preview_image,
    family: row.family,
    tags: row.tags,
    releasedAt: row.released_at ?? null,
    flexible: row.flexible,
    eventTypes: row.event_types,
    usageCount30d: row.usage_count_30d,
    isPublished: row.is_published,
    sortOrder: row.sort_order,
  };
}

export const optionalSalutation = optionalText;

/* -------------------------------------------------------------------------- */
/* Grup tamu                                                                  */
/* -------------------------------------------------------------------------- */

export const guestGroupRowSchema = z.object({
  id: z.string(),
  invitation_id: z.string(),
  name: z.string(),
  content_override: z.unknown().optional(),
});

export type GuestGroupRow = z.infer<typeof guestGroupRowSchema>;

export function toGuestGroupDTO(row: GuestGroupRow): GuestGroupDTO {
  const parsed = contentOverrideSchema.safeParse(row.content_override ?? {});
  return {
    id: row.id,
    invitationId: row.invitation_id,
    name: row.name,
    contentOverride: parsed.success
      ? ((row.content_override ?? {}) as ContentOverride)
      : ({} as ContentOverride),
  };
}

/* -------------------------------------------------------------------------- */
/* Order pembayaran manual (Fase 8A)                                          */
/* -------------------------------------------------------------------------- */

export const paymentProofRowSchema = z.object({
  id: z.string(),
  order_id: z.string(),
  file_url: z.string(),
  mime: z.string(),
  size: z.coerce.number(),
  uploaded_at: z.string(),
});

const orderStatusRowSchema = z.enum([
  'pending',
  'pending_review',
  'approved',
  'rejected',
  'cancelled',
  'paid',
  'failed',
  'expired',
  'refunded',
]);

export const orderRowSchema = z.object({
  id: z.string(),
  invitation_id: z.string().nullable(),
  user_id: z.string().nullable(),
  plan: planTierSchema,
  previous_plan: planTierSchema.nullable().optional(),
  kind: z.enum(['baru', 'upgrade']).catch('baru'),
  base_amount: z.coerce.number().catch(0),
  credit_amount: z.coerce.number().catch(0),
  admin_fee: z.coerce.number().catch(0),
  amount: z.coerce.number().catch(0),
  status: orderStatusRowSchema,
  provider: z.string().nullable().optional(),
  provider_ref: z.string().nullable().optional(),
  paid_at: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
  review_note: z.string().nullable().optional(),
  reviewed_at: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
  invitations: z.object({ slug: z.string() }).nullable().optional(),
  payment_proofs: paymentProofRowSchema.array().optional(),
});

export type OrderRow = z.infer<typeof orderRowSchema>;

/** Status provider otomatis (Fase 8B) dipetakan ke status order manual. */
export function toOrderStatus(status: z.infer<typeof orderStatusRowSchema>): OrderDTO['status'] {
  switch (status) {
    case 'paid':
      return 'approved';
    case 'failed':
    case 'expired':
    case 'refunded':
      return 'cancelled';
    default:
      return status;
  }
}

export function toOrderDTO(row: OrderRow): OrderDTO {
  const proofs = row.payment_proofs ?? [];
  return {
    id: row.id,
    invitationId: row.invitation_id ?? '',
    invitationSlug: row.invitations?.slug ?? '',
    ownerId: row.user_id ?? '',
    kind: row.kind,
    tier: row.plan,
    previousTier: row.previous_plan ?? null,
    baseAmount: row.base_amount,
    creditAmount: row.credit_amount,
    adminFee: row.admin_fee,
    amount: row.amount,
    status: toOrderStatus(row.status),
    provider: row.provider ?? null,
    providerRef: row.provider_ref ?? null,
    paidAt: row.paid_at ?? null,
    note: row.note ?? null,
    reviewNote: row.review_note ?? null,
    reviewedAt: row.reviewed_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    proofs: proofs
      .map((proof) => ({
        id: proof.id,
        orderId: proof.order_id,
        fileUrl: proof.file_url,
        mime: proof.mime,
        size: proof.size,
        uploadedAt: proof.uploaded_at,
      }))
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)),
  };
}
