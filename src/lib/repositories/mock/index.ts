import { RepositoryError, type Repositories } from '@/lib/repositories/types';
import type {
  GuestDTO,
  InvitationDTO,
  PlanRecord,
  ProfileDTO,
  PublicInvitationDTO,
  RepoActor,
  ThemeRecord,
  WishDTO,
} from '@/types/dto';
import type { InvitationContent } from '@/types/section-data';
import { contentSchema } from '@/lib/zod-schemas/content';
import { slugify } from '@/lib/utils';
import {
  MOCK_GUESTS,
  MOCK_PLANS,
  MOCK_PROFILES,
  MOCK_THEMES,
  MOCK_WISHES,
  MOCK_RAW_CONTENT_A,
  MOCK_RAW_CONTENT_B,
  buildInvitationDTOs,
} from '@/lib/repositories/mock/data';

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
    contentSchema.parse(MOCK_RAW_CONTENT_A),
    contentSchema.parse(MOCK_RAW_CONTENT_B),
  );
  const guests: GuestDTO[] = clone(MOCK_GUESTS as GuestDTO[]);
  const wishes: WishDTO[] = clone(MOCK_WISHES as WishDTO[]);
  const views: Array<{ invitationId: string; guestId: string | null; ua: string | null }> = [];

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
    plans: {
      async listActive() {
        return clone(plans.filter((p) => p.isActive).sort((a, b) => a.sortOrder - b.sortOrder));
      },
      async get(tier) {
        const plan = plans.find((p) => p.tier === tier);
        return plan ? clone(plan) : null;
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
    },

    themes: {
      async listPublished() {
        return clone(themes.filter((t) => t.isPublished).sort((a, b) => a.sortOrder - b.sortOrder));
      },
      async get(slug) {
        const theme = themes.find((t) => t.slug === slug);
        return theme ? clone(theme) : null;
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
        if (invitations.some((i) => i.slug === input.slug)) {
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
          trialEndsAt: null,
          activatedAt: null,
          createdAt: now,
          updatedAt: now,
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
      async updateSections(actor, id, sections) {
        const invitation = assertInvitationAccess(actor, id);
        invitation.sectionOrder = sections.sectionOrder;
        invitation.sectionVisible = sections.sectionVisible;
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
      async getPublic(slug) {
        const invitation = invitations.find(
          (i) => i.slug === slug && (i.status === 'trial' || i.status === 'active'),
        );
        return invitation ? clone(toPublic(invitation)) : null;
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
          code,
          paxLimit: input.paxLimit ?? 2,
          rsvpStatus: 'pending',
          rsvpPax: null,
          contentOverride: {},
        };
        guests.push(guest);
        return clone(guest);
      },
      async remove(actor, guestId) {
        const guest = guests.find((g) => g.id === guestId);
        if (!guest) return false;
        assertInvitationAccess(actor, guest.invitationId);
        guests.splice(guests.indexOf(guest), 1);
        return true;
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
      async trackOpen(slug, code) {
        const invitation = invitations.find((i) => i.slug === slug);
        if (!invitation) return;
        const guest = code
          ? guests.find(
              (g) => g.invitationId === invitation.id && g.code === code.trim().toLowerCase(),
            )
          : undefined;
        views.push({ invitationId: invitation.id, guestId: guest?.id ?? null, ua: null });
      },
    },

    wishes: {
      async listApproved(invitationId, limit = 50) {
        return clone(
          wishes
            .filter((w) => w.invitationId === invitationId && w.isApproved)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .slice(0, limit),
        );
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
