import { RepositoryError, type Repositories } from '@/lib/repositories/types';
import { VERSION_LIMIT } from '@/lib/invitations/versions';
import type {
  AdminActionDTO,
  CheckinEntryDTO,
  GuestDTO,
  GuestGroupDTO,
  InvitationDTO,
  InvitationVersionDTO,
  OrderDTO,
  PlanChangeDTO,
  PointLedgerEntryDTO,
  VendorActivationDTO,
  VendorLevelDTO,
  VendorQuotaBundleDTO,
  VendorRewardTierDTO,
  PlanRecord,
  ProfileDTO,
  PublicInvitationDTO,
  RepoActor,
  ThemeRecord,
  VendorDTO,
  VendorPriceDTO,
  WishDTO,
} from '@/types/dto';
import { approvalEffect, canSubmitProof, decideReview } from '@/lib/payments/orders';
import {
  isValidQrToken,
  makeQrToken,
  nextArrivalNo,
  normalizeQrToken,
  validateCheckin,
} from '@/lib/checkin/logic';
import type { InvitationContent } from '@/types/section-data';
import type { InvitationDesign } from '@/types/dto';
import { withDemoPhotos } from '@/lib/demo/photos';
import { contentSchema } from '@/lib/zod-schemas/content';
import { slugify } from '@/lib/utils';
import { findBlockedWord } from '@/lib/moderation/filter';
import { isEmailVerified } from '@/lib/auth/mock-store';
import {
  MOCK_GROUPS,
  MOCK_GUESTS,
  MOCK_PLANS,
  MOCK_PROFILES,
  MOCK_THEMES,
  MOCK_VENDORS,
  MOCK_VENDOR_PRICES,
  MOCK_WISHES,
  MOCK_RAW_CONTENT_A,
  MOCK_RAW_CONTENT_B,
  MOCK_BLOCKED_WORDS,
  buildInvitationDTOs,
} from '@/lib/repositories/mock/data';

/** Vendor efektif dari aktor (super admin tidak punya vendor sendiri). */
function vendorIdFor(actor: RepoActor): string {
  return actor.id;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function randomCode(name: string): string {
  const base = slugify(name).slice(0, 6) || 'tamu';
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base}-${suffix}`;
}

function toPublic(invitation: InvitationDTO): PublicInvitationDTO {
  return {
    id: invitation.id,
    slug: invitation.slug,
    themeSlug: invitation.themeSlug,
    plan: invitation.plan,
    status: invitation.status,
    lang: invitation.lang,
    content: invitation.content,
    design: invitation.design,
    sectionOrder: invitation.sectionOrder,
    sectionVisible: invitation.sectionVisible,
    music: invitation.music,
    isIndexable: invitation.isIndexable,
    isPrivate: invitation.isPrivate,
    customDomain: invitation.customDomain,
  };
}

/**
 * Repository in-memory yang meniru perilaku RLS:
 * - client hanya melihat undangan miliknya,
 * - reseller melihat undangan client di bawahnya,
 * - super_admin melihat semua.
 */
export function createMockRepositories(): Repositories {
  const profiles: ProfileDTO[] = clone(MOCK_PROFILES as ProfileDTO[]);
  const plans: PlanRecord[] = clone(MOCK_PLANS as PlanRecord[]);
  const themes: ThemeRecord[] = clone(MOCK_THEMES as ThemeRecord[]);
  const invitations: InvitationDTO[] = buildInvitationDTOs(
    withDemoPhotos(contentSchema.parse(MOCK_RAW_CONTENT_A)),
    withDemoPhotos(contentSchema.parse(MOCK_RAW_CONTENT_B)),
  );
  // Token QR hari H selalu acak dan tidak pernah dipakai ulang antar sesi uji.
  const guests: GuestDTO[] = clone(MOCK_GUESTS as GuestDTO[]).map((guest) => ({
    ...guest,
    qrToken: makeQrToken(),
    waStatus: guest.waStatus ?? 'belum',
    waStatusAt: guest.waStatusAt ?? null,
  }));
  const checkinEvents: CheckinEntryDTO[] = [];
  // Hash PIN usher per undangan (kolom `invitations.usher_pin_hash`).
  const usherPins = new Map<string, string>();
  const guestGroups: GuestGroupDTO[] = clone(MOCK_GROUPS as GuestGroupDTO[]);
  const wishes: WishDTO[] = clone(MOCK_WISHES as WishDTO[]);
  const views: Array<{
    invitationId: string;
    guestId: string | null;
    ua: string | null;
    createdAt: string;
  }> = [];
  const blockedWords = new Set<string>(MOCK_BLOCKED_WORDS);
  const vendors: VendorDTO[] = clone(MOCK_VENDORS as VendorDTO[]);
  const vendorPrices: VendorPriceDTO[] = clone(MOCK_VENDOR_PRICES as VendorPriceDTO[]);
  const planChanges: PlanChangeDTO[] = [];
  // Program vendor (Fase 19): konfigurasi yang diubah super admin + ledger.
  const vendorLevels: VendorLevelDTO[] = [
    { level: 'bronze', label: 'Bronze', minActive: 0, discountPct: 2 },
    { level: 'silver', label: 'Silver', minActive: 16, discountPct: 5 },
    { level: 'gold', label: 'Gold', minActive: 50, discountPct: 10 },
    { level: 'platinum', label: 'Platinum', minActive: 100, discountPct: 20 },
  ];
  const vendorRewardTiers: VendorRewardTierDTO[] = [
    { tier: 'mitra', label: 'Mitra', minMonths: 0, rewardPct: 2 },
    { tier: 'setia', label: 'Setia', minMonths: 2, rewardPct: 4 },
    { tier: 'andalan', label: 'Andalan', minMonths: 4, rewardPct: 7 },
    { tier: 'utama', label: 'Utama', minMonths: 5, rewardPct: 15 },
  ];
  const quotaBundles: VendorQuotaBundleDTO[] = [];
  const pointEntries: PointLedgerEntryDTO[] = [];
  const vendorActivations: VendorActivationDTO[] = [];
  const adminLog: AdminActionDTO[] = [];
  const orders: OrderDTO[] = [];
  const versions: InvitationVersionDTO[] = [];

  /** Jaga maksimal VERSION_LIMIT versi per undangan (mirror trigger DB). */
  function pruneVersions(invitationId: string): void {
    const own = versions.filter((version) => version.invitationId === invitationId);
    if (own.length <= VERSION_LIMIT) return;
    const keep = new Set(
      [...own]
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
        .slice(0, VERSION_LIMIT)
        .map((version) => version.id),
    );
    for (let index = versions.length - 1; index >= 0; index -= 1) {
      const version = versions[index]!;
      if (version.invitationId === invitationId && !keep.has(version.id)) {
        versions.splice(index, 1);
      }
    }
  }

  function vendorOf(actor: RepoActor): VendorDTO | null {
    return vendors.find((vendor) => vendor.id === actor.id) ?? null;
  }

  function assertSuperAdmin(actor: RepoActor): void {
    if (actor.role !== 'super_admin') {
      throw new RepositoryError('Hanya super admin yang boleh melakukan aksi ini.', 'forbidden');
    }
  }

  function profileOf(actor: RepoActor): ProfileDTO | null {
    return profiles.find((p) => p.id === actor.id) ?? null;
  }

  function canAccessOwner(actor: RepoActor, ownerId: string): boolean {
    if (actor.role === 'super_admin') return true;
    if (actor.id === ownerId) return true;
    const owner = profileOf({ id: ownerId, role: 'client' });
    return owner?.resellerId === actor.id && actor.role === 'reseller';
  }

  function assertInvitationAccess(actor: RepoActor, invitationId: string): InvitationDTO {
    const invitation = invitations.find((i) => i.id === invitationId);
    if (!invitation) throw new RepositoryError('Undangan tidak ditemukan.', 'not_found');
    if (!canAccessOwner(actor, invitation.ownerId)) {
      throw new RepositoryError('Anda tidak punya akses ke undangan ini.', 'forbidden');
    }
    return invitation;
  }

  function assertActor(actor: RepoActor): void {
    if (!actor?.id) throw new RepositoryError('Silakan masuk terlebih dahulu.', 'unauthenticated');
  }

  const repositories: Repositories = {
    versions: {
      async list(actor, invitationId) {
        assertInvitationAccess(actor, invitationId);
        return clone(
          versions
            .filter((version) => version.invitationId === invitationId)
            .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
            .slice(0, 50),
        );
      },

      async create(actor, invitationId, input) {
        const invitation = assertInvitationAccess(actor, invitationId);
        const version: InvitationVersionDTO = {
          id: crypto.randomUUID(),
          invitationId,
          label: input.label?.trim() || 'Simpan manual',
          kind: input.kind ?? 'manual',
          snapshot: {
            content: clone(invitation.content),
            design: clone(invitation.design),
            themeSlug: invitation.themeSlug,
            sectionOrder: [...invitation.sectionOrder],
            sectionVisible: { ...invitation.sectionVisible },
          },
          createdAt: new Date().toISOString(),
        };
        versions.push(version);
        pruneVersions(invitationId);
        return clone(version);
      },

      async ensureActivationVersion(actor, invitationId) {
        const invitation = assertInvitationAccess(actor, invitationId);
        if (invitation.status !== 'active') return;
        if (versions.some((v) => v.invitationId === invitationId && v.kind === 'activation')) {
          return;
        }
        await this.create(actor, invitationId, {
          label: 'Saat undangan aktif',
          kind: 'activation',
        });
      },

      async restore(actor, versionId) {
        const version = versions.find((item) => item.id === versionId);
        if (!version) throw new RepositoryError('Versi tidak ditemukan.', 'not_found');
        const invitation = assertInvitationAccess(actor, version.invitationId);
        // Simpan keadaan sekarang agar pemulihan bisa dibatalkan.
        versions.push({
          id: crypto.randomUUID(),
          invitationId: invitation.id,
          label: 'Sebelum dipulihkan',
          kind: 'restore',
          snapshot: {
            content: clone(invitation.content),
            design: clone(invitation.design),
            themeSlug: invitation.themeSlug,
            sectionOrder: [...invitation.sectionOrder],
            sectionVisible: { ...invitation.sectionVisible },
          },
          createdAt: new Date().toISOString(),
        });
        pruneVersions(invitation.id);
        invitation.content = clone(version.snapshot.content);
        invitation.design = clone(version.snapshot.design);
        if (version.snapshot.themeSlug) invitation.themeSlug = version.snapshot.themeSlug;
        invitation.sectionOrder = [...version.snapshot.sectionOrder];
        invitation.sectionVisible = { ...version.snapshot.sectionVisible };
        invitation.updatedAt = new Date().toISOString();
        return clone(invitation);
      },
    },

    moderation: {
      async listWords() {
        return [...blockedWords].sort();
      },
      async addWord(actor, word) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh mengubah daftar kata.', 'forbidden');
        }
        const normalized = word.trim().toLowerCase();
        if (normalized.length < 2 || normalized.length > 40) {
          throw new RepositoryError('Kata harus 2–40 karakter.', 'invalid');
        }
        blockedWords.add(normalized);
        return true;
      },
      async addWords(actor, words) {
        assertSuperAdmin(actor);
        let added = 0;
        for (const raw of words) {
          const normalized = raw.trim().toLowerCase();
          if (normalized.length < 2 || normalized.length > 40) continue;
          if (blockedWords.has(normalized)) continue;
          blockedWords.add(normalized);
          added += 1;
        }
        return added;
      },
      async removeWord(actor, word) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh mengubah daftar kata.', 'forbidden');
        }
        return blockedWords.delete(word.trim().toLowerCase());
      },
    },

    plans: {
      async listActive() {
        return clone(plans.filter((p) => p.isActive).sort((a, b) => a.sortOrder - b.sortOrder));
      },
      async get(tier) {
        const plan = plans.find((p) => p.tier === tier);
        return plan ? clone(plan) : null;
      },
      async listAll(actor) {
        assertSuperAdmin(actor);
        return clone([...plans].sort((a, b) => a.sortOrder - b.sortOrder));
      },
      async update(actor, tier, patch) {
        assertSuperAdmin(actor);
        const plan = plans.find((p) => p.tier === tier);
        if (!plan) return null;
        const before: Record<string, unknown> = {};
        const after: Record<string, unknown> = {};
        const record = (key: keyof PlanRecord, value: unknown): void => {
          if (value === undefined) return;
          before[key] = plan[key as keyof PlanRecord];
          if (before[key] === value) return;
          (plan as unknown as Record<string, unknown>)[key as string] = value;
          after[key] = value;
        };
        record('price', patch.price);
        record('priceBefore', patch.priceBefore);
        record('guestLimit', patch.guestLimit);
        record('galleryLimit', patch.galleryLimit);
        record('isActive', patch.isActive);
        if (patch.features) {
          before.features = { ...plan.features };
          plan.features = { ...plan.features, ...patch.features };
          after.features = { ...plan.features };
        }
        if (Object.keys(after).length > 0) {
          const actorProfile = profiles.find((item) => item.id === actor.id);
          planChanges.unshift({
            id: `pc_${planChanges.length + 1}_${Date.now().toString(36)}`,
            planTier: plan.tier,
            actorId: actor.id,
            actorName: actorProfile?.fullName ?? actor.id,
            before,
            after,
            createdAt: new Date().toISOString(),
          });
        }
        return clone(plan);
      },
      async listChanges(actor, limit = 50) {
        assertSuperAdmin(actor);
        return clone(planChanges.slice(0, limit));
      },
    },

    profiles: {
      async get(id) {
        const profile = profiles.find((p) => p.id === id);
        return profile ? clone(profile) : null;
      },
      async listByReseller(resellerId) {
        return clone(profiles.filter((p) => p.resellerId === resellerId));
      },
      async ensureProfile(record) {
        const existing = profiles.find((profile) => profile.id === record.id);
        if (existing) {
          // Paritas Supabase: pendaftaran vendor menaikkan peran client → reseller.
          if (record.role === 'reseller' && existing.role === 'client') existing.role = 'reseller';
          return;
        }
        profiles.push({
          id: record.id,
          fullName: record.fullName,
          email: record.email,
          phone: null,
          role: record.role,
          resellerId: record.resellerId ?? null,
          isActive: true,
        });
      },
      async listAll(actor) {
        assertSuperAdmin(actor);
        return clone(profiles);
      },
      async setActive(actor, profileId, isActive) {
        assertSuperAdmin(actor);
        const profile = profiles.find((p) => p.id === profileId);
        if (!profile) return false;
        if (profile.role === 'super_admin' && !isActive) {
          throw new RepositoryError('Akun super admin tidak bisa dinonaktifkan.', 'forbidden');
        }
        profile.isActive = isActive;
        return true;
      },
    },

    orders: {
      async listForInvitation(actor, invitationId) {
        assertInvitationAccess(actor, invitationId);
        return clone(
          orders
            .filter((order) => order.invitationId === invitationId)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        );
      },
      async listForReview(actor) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh meninjau pembayaran.', 'forbidden');
        }
        return clone([...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      },
      async get(actor, orderId) {
        const order = orders.find((item) => item.id === orderId);
        if (!order) return null;
        return canAccessOwner(actor, order.ownerId) ? clone(order) : null;
      },
      async create(actor, input) {
        const invitation = assertInvitationAccess(actor, input.invitationId);
        const now = new Date().toISOString();

        // Order terbuka sebelumnya dibatalkan supaya tidak ada tagihan ganda.
        for (const order of orders) {
          if (
            order.invitationId === invitation.id &&
            (order.status === 'pending' || order.status === 'pending_review')
          ) {
            order.status = 'cancelled';
            order.updatedAt = now;
          }
        }

        const created: OrderDTO = {
          id: crypto.randomUUID(),
          invitationId: invitation.id,
          invitationSlug: invitation.slug,
          ownerId: invitation.ownerId,
          kind: input.kind,
          tier: input.tier,
          previousTier: input.previousTier,
          baseAmount: input.baseAmount,
          creditAmount: input.creditAmount,
          adminFee: input.adminFee,
          amount: input.amount,
          status: 'pending',
          provider: null,
          providerRef: null,
          paidAt: null,
          note: input.note?.trim() ? input.note.trim() : null,
          reviewNote: null,
          reviewedAt: null,
          createdAt: now,
          updatedAt: now,
          proofs: [],
        };
        orders.push(created);
        return clone(created);
      },
      async completeIncluded(actor, input) {
        const invitation = assertInvitationAccess(actor, input.invitationId);
        const now = new Date().toISOString();
        const created: OrderDTO = {
          id: crypto.randomUUID(),
          invitationId: invitation.id,
          invitationSlug: invitation.slug,
          ownerId: invitation.ownerId,
          kind: 'vendor',
          tier: input.tier,
          previousTier: null,
          baseAmount: 0,
          creditAmount: 0,
          adminFee: 0,
          amount: 0,
          status: 'approved',
          provider: null,
          providerRef: null,
          paidAt: now,
          note: input.note?.trim() ? input.note.trim() : null,
          reviewNote: 'Ditutup kuota/poin vendor.',
          reviewedAt: now,
          createdAt: now,
          updatedAt: now,
          proofs: [],
        };
        orders.push(created);
        const effect = approvalEffect(created);
        invitation.plan = effect.plan;
        invitation.status = effect.status;
        invitation.activatedAt = effect.activatedAt;
        invitation.trialEndsAt = effect.trialEndsAt;
        invitation.activationPaidBy = 'vendor';
        invitation.updatedAt = now;
        return clone(created);
      },
      async submitProof(actor, input) {
        const order = orders.find((item) => item.id === input.orderId);
        if (!order) return { ok: false, code: 'not_found' };
        if (!canAccessOwner(actor, order.ownerId)) return { ok: false, code: 'forbidden' };
        if (!canSubmitProof(order)) return { ok: false, code: 'invalid_state' };

        const now = new Date().toISOString();
        order.proofs.unshift({
          id: crypto.randomUUID(),
          orderId: order.id,
          fileUrl: input.fileUrl,
          mime: input.mime,
          size: input.size,
          uploadedAt: now,
        });
        order.status = 'pending_review';
        order.updatedAt = now;
        return { ok: true, order: clone(order) };
      },
      async review(actor, orderId, decision) {
        if (actor.role !== 'super_admin') return { ok: false, code: 'forbidden' };
        const order = orders.find((item) => item.id === orderId);
        if (!order) return { ok: false, code: 'not_found' };

        const decided = decideReview(order, decision.action);
        if (!decided.ok) return { ok: false, code: 'invalid_state' };
        if (decided.alreadyApplied) {
          return { ok: true, status: decided.nextStatus, alreadyApplied: true };
        }

        const now = new Date().toISOString();
        order.status = decided.nextStatus;
        order.reviewNote = decision.note?.trim() ? decision.note.trim() : null;
        order.reviewedAt = now;
        order.updatedAt = now;

        if (decided.nextStatus === 'approved') {
          const invitation = invitations.find((item) => item.id === order.invitationId);
          if (invitation) {
            const effect = approvalEffect(order);
            invitation.plan = effect.plan;
            invitation.status = effect.status;
            invitation.activatedAt = effect.activatedAt;
            invitation.trialEndsAt = effect.trialEndsAt;
            invitation.updatedAt = effect.activatedAt;
          }
        }

        return { ok: true, status: decided.nextStatus, alreadyApplied: false };
      },
      async findByProviderRef(providerRef) {
        const order = orders.find((item) => item.providerRef === providerRef);
        return order ? clone(order) : null;
      },
      async attachProviderRef(actor, orderId, ref) {
        const order = orders.find((item) => item.id === orderId);
        if (!order || !canAccessOwner(actor, order.ownerId)) return false;
        if (order.status !== 'pending' && order.status !== 'pending_review') return false;
        order.provider = ref.provider;
        order.providerRef = ref.providerRef;
        order.updatedAt = new Date().toISOString();
        return true;
      },
      async settleFromProvider(input) {
        const order = orders.find((item) => item.providerRef === input.providerRef);
        if (!order) return { ok: false, code: 'not_found' };

        const target = input.outcome === 'approved' ? 'approved' : 'rejected';
        if (order.status === target) {
          return {
            ok: true,
            orderId: order.id,
            invitationId: order.invitationId,
            alreadyApplied: true,
          };
        }
        if (order.status !== 'pending' && order.status !== 'pending_review') {
          return { ok: false, code: 'invalid_state' };
        }

        const now = new Date().toISOString();
        order.status = target;
        order.reviewNote =
          input.outcome === 'approved'
            ? 'Lunas otomatis lewat Midtrans.'
            : `Pembayaran gagal/kedaluwarsa (${input.providerStatus}).`;
        order.reviewedAt = now;
        order.updatedAt = now;
        if (input.outcome === 'approved') order.paidAt = input.paidAt ?? now;

        if (target === 'approved') {
          const invitation = invitations.find((item) => item.id === order.invitationId);
          if (invitation) {
            const effect = approvalEffect(order);
            invitation.plan = effect.plan;
            invitation.status = effect.status;
            invitation.activatedAt = effect.activatedAt;
            invitation.trialEndsAt = effect.trialEndsAt;
            invitation.updatedAt = effect.activatedAt;
          }
        }

        return {
          ok: true,
          orderId: order.id,
          invitationId: order.invitationId,
          alreadyApplied: false,
        };
      },
    },

    checkin: {
      async list(actor, invitationId) {
        assertInvitationAccess(actor, invitationId);
        return clone(
          checkinEvents
            .filter((entry) => entry.invitationId === invitationId)
            .sort((a, b) => a.arrivalNo - b.arrivalNo),
        );
      },
      async findByQrToken(actor, invitationId, token) {
        assertInvitationAccess(actor, invitationId);
        const normalized = normalizeQrToken(token);
        if (!isValidQrToken(normalized)) return null;
        const guest = guests.find(
          (item) => item.invitationId === invitationId && item.qrToken === normalized,
        );
        return guest ? clone(guest) : null;
      },
      async record(actor, input) {
        const invitation = assertInvitationAccess(actor, input.invitationId);
        const normalized = normalizeQrToken(input.qrToken ?? '');
        const guest = input.guestId
          ? guests.find((item) => item.id === input.guestId && item.invitationId === invitation.id)
          : guests.find(
              (item) => item.invitationId === invitation.id && item.qrToken === normalized,
            );
        if (!guest) {
          return { ok: false, code: 'not_found', message: 'Tamu tidak ditemukan di undangan ini.' };
        }

        const exists = checkinEvents.some((entry) => entry.guestId === guest.id);
        const validation = validateCheckin({
          guest,
          alreadyCheckedIn: exists,
          pax: input.pax ?? null,
        });
        if (!validation.ok) {
          return { ok: false, code: validation.code, message: validation.message };
        }

        const entry: CheckinEntryDTO = {
          id: crypto.randomUUID(),
          invitationId: invitation.id,
          guestId: guest.id,
          guestName: guest.name,
          guestCode: guest.code,
          method: input.method,
          pax: validation.pax,
          arrivalNo: nextArrivalNo(checkinEvents),
          usherName: input.usherName?.trim() ? input.usherName.trim() : null,
          createdAt: new Date().toISOString(),
        };
        checkinEvents.push(entry);
        return { ok: true, entry: clone(entry), alreadyCheckedIn: false };
      },
      async summary(actor, invitationId) {
        assertInvitationAccess(actor, invitationId);
        const list = checkinEvents.filter((entry) => entry.invitationId === invitationId);
        return {
          guests: guests.filter((item) => item.invitationId === invitationId).length,
          checkedIn: list.length,
          totalPax: list.reduce((total, entry) => total + entry.pax, 0),
        };
      },
    },

    themes: {
      async listPublished() {
        return clone(themes.filter((t) => t.isPublished).sort((a, b) => a.sortOrder - b.sortOrder));
      },
      async get(slug) {
        const theme = themes.find((t) => t.slug === slug);
        return theme ? clone(theme) : null;
      },
      async listAll(actor) {
        assertSuperAdmin(actor);
        return clone([...themes].sort((a, b) => a.sortOrder - b.sortOrder));
      },
      async update(actor, slug, patch) {
        assertSuperAdmin(actor);
        const theme = themes.find((t) => t.slug === slug);
        if (!theme) return null;
        if (typeof patch.isPublished === 'boolean') theme.isPublished = patch.isPublished;
        if (patch.tier) theme.tier = patch.tier;
        if (typeof patch.sortOrder === 'number') theme.sortOrder = patch.sortOrder;
        if (Array.isArray(patch.badges)) theme.badges = [...patch.badges];
        if (typeof patch.usageCount30d === 'number') theme.usageCount30d = patch.usageCount30d;
        return clone(theme);
      },
    },

    invitations: {
      async list(actor) {
        assertActor(actor);
        return clone(invitations.filter((i) => canAccessOwner(actor, i.ownerId)));
      },
      async get(actor, id) {
        assertActor(actor);
        const invitation = invitations.find((i) => i.id === id);
        if (!invitation) return null;
        return canAccessOwner(actor, invitation.ownerId) ? clone(invitation) : null;
      },
      async getBySlug(actor, slug) {
        assertActor(actor);
        const invitation = invitations.find((i) => i.slug === slug);
        if (!invitation) return null;
        return canAccessOwner(actor, invitation.ownerId) ? clone(invitation) : null;
      },
      async create(actor, input) {
        assertActor(actor);
        if (!canAccessOwner(actor, input.ownerId)) {
          throw new RepositoryError('Tidak boleh membuat undangan untuk user lain.', 'forbidden');
        }
        if (invitations.some((i) => i.slug === input.slug.toLowerCase())) {
          throw new RepositoryError('Slug sudah dipakai undangan lain.', 'duplicate');
        }
        const now = new Date().toISOString();
        const created: InvitationDTO = {
          id: crypto.randomUUID(),
          ownerId: input.ownerId,
          slug: input.slug,
          themeSlug: input.themeSlug,
          plan: input.plan,
          status: 'draft',
          lang: input.lang,
          content: input.content,
          design: {},
          sectionOrder: [
            'cover',
            'hero',
            'quote',
            'couple',
            'countdown',
            'events',
            'location',
            'rsvp',
            'wishes',
            'closing',
          ],
          sectionVisible: {},
          music: {},
          isIndexable: false,
          isPrivate: false,
          customDomain: null,
          domainStatus: 'none',
          domainCheckedAt: null,
          domainError: null,
          trialEndsAt: null,
          activatedAt: null,
          createdAt: now,
          updatedAt: now,
          vendorId: actor.role === 'reseller' ? actor.id : null,
        };
        invitations.push(created);
        return clone(created);
      },
      async updateTheme(actor, id, themeSlug) {
        const invitation = assertInvitationAccess(actor, id);
        invitation.themeSlug = themeSlug;
        invitation.updatedAt = new Date().toISOString();
        return true;
      },
      async updateContent(actor, id, content: InvitationContent) {
        const invitation = assertInvitationAccess(actor, id);
        invitation.content = contentSchema.parse(content);
        invitation.updatedAt = new Date().toISOString();
        return true;
      },
      async saveContent(actor, id, content: InvitationContent, expectedUpdatedAt) {
        assertActor(actor);
        const invitation = invitations.find((i) => i.id === id);
        if (!invitation || !canAccessOwner(actor, invitation.ownerId)) {
          return { ok: false, code: 'not_found' };
        }
        // Konflik versi: tab lain (atau perangkat lain) sudah menyimpan lebih dulu.
        if (expectedUpdatedAt && invitation.updatedAt !== expectedUpdatedAt) {
          return { ok: false, code: 'conflict', current: clone(invitation) };
        }
        invitation.content = contentSchema.parse(content);
        invitation.updatedAt = new Date().toISOString();
        return { ok: true, updatedAt: invitation.updatedAt };
      },
      async updateDesign(actor, id, design: InvitationDesign, expectedUpdatedAt) {
        assertActor(actor);
        const invitation = invitations.find((i) => i.id === id);
        if (!invitation || !canAccessOwner(actor, invitation.ownerId)) {
          return { ok: false, code: 'not_found' };
        }
        if (expectedUpdatedAt && invitation.updatedAt !== expectedUpdatedAt) {
          return { ok: false, code: 'conflict', current: clone(invitation) };
        }
        invitation.design = design;
        invitation.updatedAt = new Date().toISOString();
        return { ok: true, updatedAt: invitation.updatedAt };
      },
      async isSlugAvailable(slug) {
        return !invitations.some((i) => i.slug === slug.toLowerCase());
      },
      async updateSettings(actor, id, patch) {
        assertActor(actor);
        const invitation = invitations.find((i) => i.id === id);
        if (!invitation || !canAccessOwner(actor, invitation.ownerId)) {
          return { ok: false, code: 'not_found' };
        }
        if (patch.slug && patch.slug !== invitation.slug) {
          if (invitations.some((i) => i.slug === patch.slug && i.id !== id)) {
            return { ok: false, code: 'duplicate_slug' };
          }
          invitation.slug = patch.slug;
        }
        if (patch.lang) invitation.lang = patch.lang;
        if (typeof patch.isIndexable === 'boolean') invitation.isIndexable = patch.isIndexable;
        if (patch.music) invitation.music = patch.music;
        invitation.updatedAt = new Date().toISOString();
        return { ok: true, updatedAt: invitation.updatedAt };
      },
      async duplicate(actor, id, slug) {
        const invitation = assertInvitationAccess(actor, id);
        if (invitations.some((i) => i.slug === slug)) {
          throw new RepositoryError('Slug sudah dipakai undangan lain.', 'duplicate');
        }
        const now = new Date().toISOString();
        const copy: InvitationDTO = {
          ...clone(invitation),
          id: crypto.randomUUID(),
          slug,
          status: 'draft',
          isIndexable: false,
          isPrivate: false,
          trialEndsAt: null,
          activatedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        invitations.push(copy);
        return clone(copy);
      },
      async updateSections(actor, id, sections) {
        const invitation = assertInvitationAccess(actor, id);
        invitation.sectionOrder = sections.sectionOrder;
        invitation.sectionVisible = sections.sectionVisible;
        invitation.updatedAt = new Date().toISOString();
        return true;
      },
      async transferOwner(actor, id, ownerId) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh memindahkan kepemilikan.', 'forbidden');
        }
        const invitation = invitations.find((item) => item.id === id);
        if (!invitation) return false;
        if (!profiles.some((profile) => profile.id === ownerId)) {
          throw new RepositoryError('Akun tujuan tidak ditemukan.', 'not_found');
        }
        invitation.ownerId = ownerId;
        invitation.updatedAt = new Date().toISOString();
        return true;
      },
      async getUsherPinHash(invitationId) {
        return usherPins.get(invitationId) ?? null;
      },
      async setUsherPin(actor, id, hash) {
        const invitation = assertInvitationAccess(actor, id);
        if (hash) usherPins.set(invitation.id, hash);
        else usherPins.delete(invitation.id);
        invitation.updatedAt = new Date().toISOString();
        return true;
      },
      async remove(actor, id) {
        const invitation = assertInvitationAccess(actor, id);
        const index = invitations.findIndex((i) => i.id === invitation.id);
        invitations.splice(index, 1);
        for (let i = guests.length - 1; i >= 0; i -= 1) {
          if (guests[i]?.invitationId === id) guests.splice(i, 1);
        }
        return true;
      },
      /** Portofolio publik satu tema: wajib aktif DAN berizin eksplisit. */
      async listPortfolioByTheme(themeSlug, limit = 8) {
        return invitations
          .filter(
            (i) =>
              i.themeSlug === themeSlug && i.status === 'active' && i.portfolioConsent === true,
          )
          .sort((a, b) => (b.consentAt ?? '').localeCompare(a.consentAt ?? ''))
          .slice(0, Math.min(Math.max(limit, 1), 24))
          .map((i) => ({
            slug: i.slug,
            brideName: i.content.couple.bride.name,
            groomName: i.content.couple.groom.name,
            eventDate: i.content.events[0]?.date ?? '',
          }));
      },
      async setPortfolioConsent(actor, id, consent) {
        assertActor(actor);
        const invitation = invitations.find((i) => i.id === id);
        if (!invitation) return false;
        if (!canAccessOwner(actor, invitation.ownerId)) return false;
        invitation.portfolioConsent = consent;
        invitation.consentAt = new Date().toISOString();
        return true;
      },
      /** Cron: hapus draf milik akun belum-terverifikasi yang lewat 7 hari. */
      async purgeStaleDrafts(before) {
        const cutoff = before.getTime();
        const removed: string[] = [];
        for (let index = invitations.length - 1; index >= 0; index -= 1) {
          const invitation = invitations[index];
          if (!invitation) continue;
          if (invitation.status !== 'draft') continue;
          if (isEmailVerified(invitation.ownerId)) continue;
          if (new Date(invitation.createdAt).getTime() >= cutoff) continue;
          removed.push(invitation.slug);
          invitations.splice(index, 1);
          for (let guestIndex = guests.length - 1; guestIndex >= 0; guestIndex -= 1) {
            if (guests[guestIndex]?.invitationId === invitation.id) guests.splice(guestIndex, 1);
          }
        }
        return { deleted: removed.length, slugs: removed };
      },
      async getPublic(slug, code) {
        const invitation = invitations.find(
          (i) => i.slug === slug && (i.status === 'trial' || i.status === 'active'),
        );
        if (!invitation) return null;
        // Undangan privat: kode tamu wajib cocok (meniru RPC, bukan UI).
        if (invitation.isPrivate) {
          const normalized = (code ?? '').trim().toLowerCase();
          if (!normalized) return null;
          const guest = guests.find(
            (item) => item.invitationId === invitation.id && item.code === normalized,
          );
          if (!guest) return null;
        }
        const publicInvitation = toPublic(invitation);
        const vendor = invitation.vendorId
          ? vendors.find((item) => item.id === invitation.vendorId)
          : undefined;
        return clone({
          ...publicInvitation,
          vendor: vendor
            ? {
                slug: vendor.slug,
                businessName: vendor.businessName,
                logoUrl: vendor.logoUrl,
                instagram: vendor.instagram,
                whatsapp: vendor.whatsapp,
              }
            : null,
        });
      },

      async getPublicState(slug) {
        const invitation = invitations.find(
          (i) => i.slug === slug && (i.status === 'trial' || i.status === 'active'),
        );
        return { found: Boolean(invitation), isPrivate: Boolean(invitation?.isPrivate) };
      },

      async setPrivate(actor, id, isPrivate) {
        const invitation = assertInvitationAccess(actor, id);
        invitation.isPrivate = isPrivate;
        return true;
      },

      async getSlugByDomain(host) {
        const normalized = host.trim().toLowerCase();
        if (!normalized) return null;
        const invitation = invitations.find(
          (i) =>
            i.customDomain?.toLowerCase() === normalized &&
            (i.domainStatus === 'verified' || i.domainStatus === 'active') &&
            (i.status === 'trial' || i.status === 'active'),
        );
        return invitation?.slug ?? null;
      },

      async getPublicDomain(slug) {
        const invitation = invitations.find(
          (i) =>
            i.slug === slug &&
            i.customDomain &&
            (i.domainStatus === 'verified' || i.domainStatus === 'active') &&
            (i.status === 'trial' || i.status === 'active'),
        );
        return invitation?.customDomain ?? null;
      },

      async setDomain(actor, id, input) {
        const invitation = assertInvitationAccess(actor, id);
        const host = input.host ? input.host.trim().toLowerCase() : null;
        if (host) {
          const taken = invitations.some(
            (i) => i.id !== id && i.customDomain !== null && i.customDomain?.toLowerCase() === host,
          );
          if (taken) throw new RepositoryError('Domain sudah dipakai undangan lain.', 'duplicate');
        }
        invitation.customDomain = host;
        invitation.domainStatus = host ? input.status : 'none';
        invitation.domainCheckedAt = host ? new Date().toISOString() : null;
        invitation.domainError = input.error ?? null;
        invitation.updatedAt = new Date().toISOString();
        return true;
      },
    },

    guests: {
      async list(actor, invitationId) {
        assertInvitationAccess(actor, invitationId);
        return clone(guests.filter((g) => g.invitationId === invitationId));
      },
      async count(invitationId) {
        return guests.filter((g) => g.invitationId === invitationId).length;
      },
      async add(actor, input) {
        assertInvitationAccess(actor, input.invitationId);
        const exists = guests.some(
          (g) =>
            g.invitationId === input.invitationId &&
            g.name.toLowerCase() === input.name.trim().toLowerCase(),
        );
        if (exists) {
          throw new RepositoryError('Tamu dengan nama tersebut sudah ada.', 'duplicate');
        }
        const code = input.code ?? randomCode(input.name);
        if (guests.some((g) => g.invitationId === input.invitationId && g.code === code)) {
          throw new RepositoryError('Kode tamu sudah dipakai.', 'duplicate');
        }
        const guest: GuestDTO = {
          id: crypto.randomUUID(),
          invitationId: input.invitationId,
          groupId: input.groupId ?? null,
          name: input.name.trim(),
          salutation: input.salutation ?? '',
          phone: input.phone ?? null,
          email: input.email ?? null,
          code,
          qrToken: makeQrToken(),
          waStatus: 'belum',
          waStatusAt: null,
          paxLimit: input.paxLimit ?? 2,
          rsvpStatus: 'pending',
          rsvpPax: null,
          contentOverride: {},
          openedAt: null,
          openCount: 0,
        };
        guests.push(guest);
        return clone(guest);
      },
      async addMany(actor, inputs) {
        if (inputs.length === 0) return [];
        assertInvitationAccess(actor, inputs[0]!.invitationId);
        const invitationId = inputs[0]!.invitationId;
        const created: GuestDTO[] = [];
        const seenNames = new Set(
          guests
            .filter((g) => g.invitationId === invitationId)
            .map((g) => g.name.trim().toLowerCase()),
        );
        const seenCodes = new Set(
          guests.filter((g) => g.invitationId === invitationId).map((g) => g.code),
        );
        for (const input of inputs) {
          const name = input.name.trim();
          const key = name.toLowerCase();
          if (seenNames.has(key)) {
            throw new RepositoryError(`Tamu "${name}" sudah ada.`, 'duplicate');
          }
          let code = input.code ?? randomCode(name);
          while (seenCodes.has(code)) code = randomCode(name);
          seenNames.add(key);
          seenCodes.add(code);
          const guest: GuestDTO = {
            id: crypto.randomUUID(),
            invitationId,
            groupId: input.groupId ?? null,
            name,
            salutation: input.salutation ?? '',
            phone: input.phone ?? null,
            email: input.email ?? null,
            code,
            qrToken: makeQrToken(),
            waStatus: 'belum',
            waStatusAt: null,
            paxLimit: input.paxLimit ?? 2,
            rsvpStatus: 'pending',
            rsvpPax: null,
            contentOverride: {},
            openedAt: null,
            openCount: 0,
          };
          guests.push(guest);
          created.push(clone(guest));
        }
        return created;
      },
      async update(actor, guestId, patch) {
        const guest = guests.find((g) => g.id === guestId);
        if (!guest) throw new RepositoryError('Tamu tidak ditemukan.', 'not_found');
        assertInvitationAccess(actor, guest.invitationId);
        if (patch.name !== undefined) guest.name = patch.name.trim();
        if (patch.salutation !== undefined) guest.salutation = patch.salutation;
        if (patch.phone !== undefined) guest.phone = patch.phone;
        if (patch.email !== undefined) guest.email = patch.email;
        if (patch.groupId !== undefined) guest.groupId = patch.groupId;
        if (patch.paxLimit !== undefined) guest.paxLimit = patch.paxLimit;
        return clone(guest);
      },
      async regenerateCodes(actor, invitationId, opts) {
        assertInvitationAccess(actor, invitationId);
        const targets = guests.filter(
          (g) =>
            g.invitationId === invitationId &&
            (!opts.guestIds || opts.guestIds.length === 0 || opts.guestIds.includes(g.id)),
        );
        const used = new Set(
          guests.filter((g) => g.invitationId === invitationId).map((g) => g.code),
        );
        let changed = 0;
        for (const guest of targets) {
          used.delete(guest.code);
          let code = opts.useNameSlug
            ? slugify(guest.name).slice(0, 40) || randomCode(guest.name)
            : randomCode(guest.name);
          let attempt = 2;
          while (used.has(code)) {
            code = opts.useNameSlug
              ? `${slugify(guest.name).slice(0, 34)}-${attempt}`
              : randomCode(guest.name);
            attempt += 1;
          }
          guest.code = code;
          used.add(code);
          changed += 1;
        }
        return changed;
      },
      async remove(actor, guestId) {
        const guest = guests.find((g) => g.id === guestId);
        if (!guest) return false;
        assertInvitationAccess(actor, guest.invitationId);
        guests.splice(guests.indexOf(guest), 1);
        return true;
      },
      async setWaStatus(actor, guestId, status) {
        const guest = guests.find((g) => g.id === guestId);
        if (!guest) throw new RepositoryError('Tamu tidak ditemukan.', 'not_found');
        assertInvitationAccess(actor, guest.invitationId);
        if (status === 'terkirim' && guest.waStatus === 'terkirim') {
          throw new RepositoryError('Tamu ini sudah ditandai terkirim.', 'invalid');
        }
        guest.waStatus = status;
        guest.waStatusAt = new Date().toISOString();
        return clone(guest);
      },
      async getByCode(invitationId, code) {
        const guest = guests.find(
          (g) => g.invitationId === invitationId && g.code === code.trim().toLowerCase(),
        );
        return guest ? clone(guest) : null;
      },
      async submitRsvp(input) {
        const guest = guests.find(
          (g) =>
            g.invitationId === input.invitationId && g.code === input.code.trim().toLowerCase(),
        );
        if (!guest) return null;
        const pax = input.status === 'hadir' ? input.pax : 0;
        if (pax > guest.paxLimit) {
          throw new RepositoryError(
            `Jumlah tamu melebihi batas (${guest.paxLimit} orang).`,
            'invalid',
          );
        }
        guest.rsvpStatus = input.status;
        guest.rsvpPax = pax;
        return clone(guest);
      },
      async listViews(actor, invitationId, days) {
        assertInvitationAccess(actor, invitationId);
        const since = Date.now() - Math.max(1, days) * 24 * 60 * 60 * 1000;
        return views
          .filter((view) => view.invitationId === invitationId)
          .filter((view) => new Date(view.createdAt).getTime() >= since)
          .map((view) => ({ createdAt: view.createdAt }));
      },
      async trackOpen(slug, code) {
        const invitation = invitations.find((i) => i.slug === slug);
        if (!invitation) return;
        const guest = code
          ? guests.find(
              (g) => g.invitationId === invitation.id && g.code === code.trim().toLowerCase(),
            )
          : undefined;
        views.push({
          invitationId: invitation.id,
          guestId: guest?.id ?? null,
          ua: null,
          createdAt: new Date().toISOString(),
        });
        if (guest) {
          guest.openCount += 1;
          guest.openedAt ??= new Date().toISOString();
        }
      },
    },

    vendors: {
      async getOwn(actor) {
        return clone(vendors.find((vendor) => vendor.id === actor.id) ?? null);
      },
      async getById(id) {
        return clone(vendors.find((vendor) => vendor.id === id) ?? null);
      },
      async getBySlug(slug) {
        return clone(vendors.find((vendor) => vendor.slug === slug) ?? null);
      },
      async getPublicByInvitation(invitationId) {
        const invitation = invitations.find((item) => item.id === invitationId);
        const vendorId = invitation?.vendorId ?? null;
        if (!vendorId) return null;
        const vendor = vendors.find((item) => item.id === vendorId);
        if (!vendor) return null;
        return {
          slug: vendor.slug,
          businessName: vendor.businessName,
          logoUrl: vendor.logoUrl,
          instagram: vendor.instagram,
          whatsapp: vendor.whatsapp,
        };
      },
      async create(actor, input) {
        if (actor.role !== 'reseller' && actor.role !== 'super_admin') {
          throw new RepositoryError(
            'Hanya akun vendor yang boleh membuat profil usaha.',
            'forbidden',
          );
        }
        if (vendors.some((vendor) => vendor.id === actor.id)) {
          throw new RepositoryError('Profil vendor untuk akun ini sudah ada.', 'duplicate');
        }
        const slug = input.slug.trim().toLowerCase();
        if (vendors.some((vendor) => vendor.slug === slug)) {
          throw new RepositoryError('Slug usaha sudah dipakai.', 'duplicate');
        }
        const now = new Date().toISOString();
        const vendor: VendorDTO = {
          id: actor.id,
          businessName: input.businessName.trim(),
          slug,
          logoUrl: input.logoUrl ?? null,
          instagram: input.instagram ?? null,
          whatsapp: input.whatsapp ?? null,
          welcomeText: input.welcomeText ?? '',
          accentColor: input.accentColor ?? null,
          allowClientDesign: input.allowClientDesign ?? true,
          level: 'bronze',
          activeInvitations: 0,
          rewardPoints: 0,
          createdAt: now,
          updatedAt: now,
        };
        vendors.push(vendor);
        return clone(vendor);
      },
      async update(actor, patch) {
        const vendor =
          vendorOf(actor) ??
          vendors.find((item) => actor.role === 'super_admin' && item.id === actor.id);
        const target = vendor ?? null;
        if (!target) return null;
        if (patch.businessName !== undefined) target.businessName = patch.businessName.trim();
        if (patch.logoUrl !== undefined) target.logoUrl = patch.logoUrl;
        if (patch.instagram !== undefined) target.instagram = patch.instagram;
        if (patch.whatsapp !== undefined) target.whatsapp = patch.whatsapp;
        if (patch.welcomeText !== undefined) target.welcomeText = patch.welcomeText;
        if (patch.accentColor !== undefined) target.accentColor = patch.accentColor;
        if (patch.allowClientDesign !== undefined)
          target.allowClientDesign = patch.allowClientDesign;
        target.updatedAt = new Date().toISOString();
        return clone(target);
      },
      async listPrices(actor) {
        const vendor = vendorOf(actor);
        if (!vendor) return [];
        return clone(vendorPrices.filter((price) => price.vendorId === vendor.id));
      },
      async setPrice(actor, plan, sellPrice) {
        const vendor = vendorOf(actor);
        if (!vendor) throw new RepositoryError('Profil vendor tidak ditemukan.', 'not_found');
        const existing = vendorPrices.find(
          (price) => price.vendorId === vendor.id && price.plan === plan,
        );
        const now = new Date().toISOString();
        if (existing) {
          existing.sellPrice = sellPrice;
          existing.updatedAt = now;
          return clone(existing);
        }
        const created: VendorPriceDTO = {
          vendorId: vendor.id,
          plan,
          sellPrice,
          updatedAt: now,
        };
        vendorPrices.push(created);
        return clone(created);
      },
      async isSlugAvailable(slug) {
        return !vendors.some((vendor) => vendor.slug === slug.trim().toLowerCase());
      },

      /* --- program vendor (Fase 19) ------------------------------------- */

      async getLevels() {
        return clone([...vendorLevels].sort((a, b) => a.minActive - b.minActive));
      },

      async setLevels(actor, rows) {
        assertSuperAdmin(actor);
        if (rows.length === 0) {
          throw new RepositoryError('Minimal satu level harus ada.', 'invalid');
        }
        vendorLevels.length = 0;
        vendorLevels.push(
          ...rows
            .map((row) => ({
              level: row.level.trim().toLowerCase(),
              label: row.label.trim() || row.level,
              minActive: Math.max(0, Math.floor(row.minActive)),
              discountPct: Math.min(100, Math.max(0, row.discountPct)),
            }))
            .sort((a, b) => a.minActive - b.minActive),
        );
        return clone(vendorLevels);
      },

      async getRewardTiers() {
        return clone([...vendorRewardTiers].sort((a, b) => a.minMonths - b.minMonths));
      },

      async setRewardTiers(actor, rows) {
        assertSuperAdmin(actor);
        if (rows.length === 0) {
          throw new RepositoryError('Minimal satu tier reward harus ada.', 'invalid');
        }
        vendorRewardTiers.length = 0;
        vendorRewardTiers.push(
          ...rows
            .map((row) => ({
              tier: row.tier.trim().toLowerCase(),
              label: row.label.trim() || row.tier,
              minMonths: Math.max(0, Math.floor(row.minMonths)),
              rewardPct: Math.min(100, Math.max(0, row.rewardPct)),
            }))
            .sort((a, b) => a.minMonths - b.minMonths),
        );
        return clone(vendorRewardTiers);
      },

      async listBundles(actor) {
        const vendorId = vendorIdFor(actor);
        return clone(
          quotaBundles
            .filter((bundle) => bundle.vendorId === vendorId)
            .sort((a, b) => ((a.expiresAt ?? '9999') < (b.expiresAt ?? '9999') ? -1 : 1)),
        );
      },

      async buyBundle(actor, input) {
        // Pembelian dikonfirmasi admin/platform (paritas RLS: insert admin saja).
        assertSuperAdmin(actor);
        const vendorId = input.vendorId ?? actor.id;
        if (!vendors.some((item) => item.id === vendorId)) {
          throw new RepositoryError('Profil vendor tidak ditemukan.', 'not_found');
        }
        if (input.qty < 1) {
          throw new RepositoryError('Jumlah kuota minimal 1.', 'invalid');
        }
        const bundle: VendorQuotaBundleDTO = {
          id: crypto.randomUUID(),
          vendorId,
          plan: input.plan,
          qty: input.qty,
          remaining: input.qty,
          amountPaid: Math.max(0, input.amountPaid),
          expiresAt: input.expiresAt,
          createdAt: new Date().toISOString(),
        };
        quotaBundles.push(bundle);
        return clone(bundle);
      },

      async consumeBundle(actor, bundleId, qty = 1) {
        const vendorId = vendorIdFor(actor);
        const bundle = quotaBundles.find(
          (item) => item.id === bundleId && item.vendorId === vendorId,
        );
        if (!bundle) return false;
        if (bundle.remaining < qty) return false;
        if (bundle.expiresAt && new Date(bundle.expiresAt).getTime() <= Date.now()) return false;
        bundle.remaining -= qty;
        return true;
      },

      async listPoints(actor, limit = 50) {
        const vendorId = vendorIdFor(actor);
        return clone(
          pointEntries
            .filter((entry) => entry.vendorId === vendorId)
            .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
            .slice(0, limit),
        );
      },

      async pointsBalance(actor) {
        const vendorId = vendorIdFor(actor);
        return pointEntries
          .filter((entry) => entry.vendorId === vendorId)
          .reduce((sum, entry) => sum + entry.delta, 0);
      },

      async addPoints(actor, input) {
        const vendorId = vendorIdFor(actor);
        if (input.delta === 0 || !Number.isFinite(input.delta)) {
          throw new RepositoryError('Perubahan poin tidak boleh nol.', 'invalid');
        }
        // Idempoten: alasan yang sama untuk undangan/order yang sama tidak dobel.
        const duplicate = pointEntries.some(
          (entry) =>
            entry.vendorId === vendorId &&
            entry.reason === input.reason &&
            ((input.invitationId && entry.invitationId === input.invitationId) ||
              (input.orderId && entry.orderId === input.orderId)),
        );
        if (duplicate) return null;

        const balance = pointEntries
          .filter((entry) => entry.vendorId === vendorId)
          .reduce((sum, entry) => sum + entry.delta, 0);
        if (balance + input.delta < 0) {
          throw new RepositoryError('Saldo poin tidak cukup.', 'invalid');
        }

        const entry: PointLedgerEntryDTO = {
          id: `pt_${pointEntries.length + 1}_${Date.now().toString(36)}`,
          vendorId,
          delta: input.delta,
          reason: input.reason,
          orderId: input.orderId ?? null,
          invitationId: input.invitationId ?? null,
          note: input.note ?? '',
          actorId: actor.id,
          createdAt: new Date().toISOString(),
        };
        pointEntries.push(entry);
        const vendor = vendors.find((item) => item.id === vendorId);
        if (vendor) vendor.rewardPoints = balance + entry.delta;
        return clone(entry);
      },

      async recordActivation(actor, input) {
        const vendorId = vendorIdFor(actor);
        const existing = vendorActivations.find((item) => item.invitationId === input.invitationId);
        if (existing) return { alreadyApplied: true, activation: clone(existing) };

        const invitation = invitations.find((item) => item.id === input.invitationId);
        if (!invitation) {
          throw new RepositoryError('Undangan tidak ditemukan.', 'not_found');
        }
        if (invitation.vendorId !== vendorId) {
          throw new RepositoryError('Undangan ini bukan milik vendor Anda.', 'forbidden');
        }

        const activation: VendorActivationDTO = {
          id: crypto.randomUUID(),
          vendorId,
          invitationId: input.invitationId,
          orderId: input.orderId ?? null,
          plan: input.plan,
          basis: input.basis,
          discountPct: input.discountPct,
          quotaBundleId: input.quotaBundleId ?? null,
          pointsUsed: input.pointsUsed,
          awardPoints: input.awardPoints,
          levelBefore: input.levelBefore ?? null,
          levelAfter: input.levelAfter ?? null,
          createdAt: new Date().toISOString(),
        };
        vendorActivations.push(activation);
        invitation.activationPaidBy = 'vendor';

        // Naik level otomatis: hitung ulang dari jumlah undangan aktif vendor.
        const vendor = vendors.find((item) => item.id === vendorId);
        if (vendor) {
          vendor.activeInvitations += 1;
          const level = [...vendorLevels]
            .sort((a, b) => a.minActive - b.minActive)
            .reduce(
              (current, item) =>
                vendor.activeInvitations >= item.minActive ? item.level : current,
              vendorLevels[0]?.level ?? 'bronze',
            );
          activation.levelAfter = level;
          vendor.level = level;
        }

        return { alreadyApplied: false, activation: clone(activation) };
      },

      async getActivation(actor, invitationId) {
        const vendorId = vendorIdFor(actor);
        const found = vendorActivations.find(
          (item) => item.invitationId === invitationId && item.vendorId === vendorId,
        );
        return found ? clone(found) : null;
      },
    },

    adminActions: {
      async log(actor, input) {
        assertSuperAdmin(actor);
        const profile = profiles.find((item) => item.id === actor.id);
        adminLog.unshift({
          id: `log_${adminLog.length + 1}_${Date.now().toString(36)}`,
          actorId: actor.id,
          actorName: profile?.fullName ?? actor.id,
          action: input.action,
          target: input.target,
          detail: input.detail ?? '',
          createdAt: new Date().toISOString(),
        });
        if (adminLog.length > 500) adminLog.length = 500;
      },
      async list(actor, limit = 100) {
        assertSuperAdmin(actor);
        return clone(adminLog.slice(0, limit));
      },
    },

    guestGroups: {
      async listGroups(actor, invitationId) {
        assertInvitationAccess(actor, invitationId);
        return clone(guestGroups.filter((group) => group.invitationId === invitationId));
      },
      async createGroup(actor, input) {
        assertInvitationAccess(actor, input.invitationId);
        const name = input.name.trim();
        if (name.length < 1 || name.length > 60) {
          throw new RepositoryError('Nama grup harus 1–60 karakter.', 'invalid');
        }
        if (
          guestGroups.some(
            (group) =>
              group.invitationId === input.invitationId &&
              group.name.toLowerCase() === name.toLowerCase(),
          )
        ) {
          throw new RepositoryError('Nama grup sudah dipakai.', 'duplicate');
        }
        const group: GuestGroupDTO = {
          id: crypto.randomUUID(),
          invitationId: input.invitationId,
          name,
          contentOverride: input.contentOverride ?? {},
        };
        guestGroups.push(group);
        return clone(group);
      },
      async updateGroup(actor, groupId, patch) {
        const group = guestGroups.find((item) => item.id === groupId);
        if (!group) return false;
        assertInvitationAccess(actor, group.invitationId);
        if (patch.name !== undefined) group.name = patch.name.trim();
        if (patch.contentOverride !== undefined) group.contentOverride = patch.contentOverride;
        return true;
      },
      async removeGroup(actor, groupId) {
        const group = guestGroups.find((item) => item.id === groupId);
        if (!group) return false;
        assertInvitationAccess(actor, group.invitationId);
        guestGroups.splice(guestGroups.indexOf(group), 1);
        for (const guest of guests) {
          if (guest.groupId === groupId) guest.groupId = null;
        }
        return true;
      },
    },

    wishes: {
      async listApprovedPage(invitationId, opts) {
        const limit = Math.min(Math.max(opts?.limit ?? 10, 1), 50);
        const cursor = opts?.cursor ?? null;
        const sorted = wishes
          .filter((w) => w.invitationId === invitationId && w.isApproved)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        const start = cursor ? sorted.findIndex((w) => w.createdAt < cursor) : 0;
        const slice = start < 0 ? [] : sorted.slice(start, start + limit + 1);
        const items = slice.slice(0, limit);
        return clone({
          items,
          nextCursor: slice.length > limit ? (items.at(-1)?.createdAt ?? null) : null,
        });
      },
      async listAll(actor, invitationId) {
        assertInvitationAccess(actor, invitationId);
        return clone(
          wishes
            .filter((w) => w.invitationId === invitationId)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        );
      },
      async create(input) {
        const name = input.name.trim();
        const message = input.message.trim();
        if (name.length < 1 || name.length > 100) {
          throw new RepositoryError('Nama harus 1–100 karakter.', 'invalid');
        }
        if (message.length < 1 || message.length > 500) {
          throw new RepositoryError('Ucapan harus 1–500 karakter.', 'invalid');
        }
        const invitation = invitations.find((i) => i.id === input.invitationId);
        if (!invitation) throw new RepositoryError('Undangan tidak ditemukan.', 'not_found');

        const blocked = findBlockedWord(name + ' ' + message, [...blockedWords]);
        if (blocked) {
          throw new RepositoryError(
            'Ucapan mengandung kata yang tidak diperbolehkan.',
            'blocked_word',
          );
        }

        const guest = input.guestCode
          ? guests.find(
              (g) =>
                g.invitationId === input.invitationId &&
                g.code === input.guestCode?.trim().toLowerCase(),
            )
          : undefined;

        const wish: WishDTO = {
          id: crypto.randomUUID(),
          invitationId: input.invitationId,
          guestId: guest?.id ?? null,
          name,
          message,
          isApproved: true,
          createdAt: new Date().toISOString(),
        };
        wishes.push(wish);
        return clone(wish);
      },
      async moderate(actor, wishId, isApproved) {
        const wish = wishes.find((w) => w.id === wishId);
        if (!wish) return false;
        assertInvitationAccess(actor, wish.invitationId);
        wish.isApproved = isApproved;
        return true;
      },
    },
  };

  return repositories;
}
