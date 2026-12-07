import type { SupabaseClient } from '@supabase/supabase-js';
import { RepositoryError, type Repositories } from '@/lib/repositories/types';
import {
  guestByCodeRowSchema,
  guestRowSchema,
  invitationRowSchema,
  planRowSchema,
  profileRowSchema,
  publicInvitationRowSchema,
  themeRowSchema,
  toGuestDTO,
  toInvitationDTO,
  toPlanRecord,
  toProfileDTO,
  toPublicInvitationDTO,
  toThemeRecord,
  toWishDTO,
  wishRowSchema,
} from '@/lib/repositories/supabase/rows';
import { contentSchema } from '@/lib/zod-schemas/content';

function toRepositoryError(error: { message?: string; code?: string } | null): RepositoryError {
  const message = error?.message ?? 'Terjadi kesalahan pada database.';
  if (error?.code === '23505' || error?.code === '23514') {
    return new RepositoryError(message, 'duplicate');
  }
  if (error?.code === '42501' || /row-level security/i.test(message)) {
    return new RepositoryError('Anda tidak punya akses ke data ini.', 'forbidden');
  }
  if (error?.code === 'P0002') {
    return new RepositoryError('Data tidak ditemukan.', 'not_found');
  }
  if (error?.code === '22023') {
    return new RepositoryError(message, 'invalid');
  }
  return new RepositoryError(message, 'unknown');
}

function firstOrNull<T>(rows: T[] | null): T | null {
  return rows && rows.length > 0 ? (rows[0] ?? null) : null;
}

/**
 * Implementasi Supabase — disiapkan, BELUM dipakai (Q11).
 * Aktif otomatis setelah `isSupabaseConfigured` true dan `getRepositories()`
 * memilih implementasi ini. RLS di database adalah penjaga utama batas tenant.
 */
export function createSupabaseRepositories(client: SupabaseClient): Repositories {
  async function getGuestByCode(invitationId: string, code: string) {
    const { data, error } = await client.rpc('get_guest_by_code', {
      p_invitation: invitationId,
      p_code: code,
    });
    if (error) throw toRepositoryError(error);
    const row = firstOrNull(guestByCodeRowSchema.array().parse(data ?? []));
    return row ? toGuestDTO(row) : null;
  }

  return {
    plans: {
      async listActive() {
        const { data, error } = await client
          .from('plans')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true });
        if (error) throw toRepositoryError(error);
        return planRowSchema
          .array()
          .parse(data ?? [])
          .map(toPlanRecord);
      },
      async get(tier) {
        const { data, error } = await client
          .from('plans')
          .select('*')
          .eq('tier', tier)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) return null;
        return toPlanRecord(planRowSchema.parse(data));
      },
    },

    profiles: {
      async get(id) {
        const { data, error } = await client
          .from('profiles')
          .select('*')
          .eq('id', id)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) return null;
        return toProfileDTO(profileRowSchema.parse(data));
      },
      async listByReseller(resellerId) {
        const { data, error } = await client
          .from('profiles')
          .select('*')
          .eq('reseller_id', resellerId);
        if (error) throw toRepositoryError(error);
        return profileRowSchema
          .array()
          .parse(data ?? [])
          .map((row) => toProfileDTO(row));
      },
    },

    themes: {
      async listPublished() {
        const { data, error } = await client
          .from('themes')
          .select('*')
          .eq('is_published', true)
          .order('sort_order', { ascending: true });
        if (error) throw toRepositoryError(error);
        return themeRowSchema
          .array()
          .parse(data ?? [])
          .map(toThemeRecord);
      },
      async get(slug) {
        const { data, error } = await client
          .from('themes')
          .select('*')
          .eq('slug', slug)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        return data ? toThemeRecord(themeRowSchema.parse(data)) : null;
      },
    },

    invitations: {
      async list() {
        const { data, error } = await client
          .from('invitations')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw toRepositoryError(error);
        return invitationRowSchema
          .array()
          .parse(data ?? [])
          .map(toInvitationDTO);
      },
      async get(_actor, id) {
        const { data, error } = await client
          .from('invitations')
          .select('*')
          .eq('id', id)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        return data ? toInvitationDTO(invitationRowSchema.parse(data)) : null;
      },
      async getBySlug(_actor, slug) {
        const { data, error } = await client
          .from('invitations')
          .select('*')
          .eq('slug', slug)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        return data ? toInvitationDTO(invitationRowSchema.parse(data)) : null;
      },
      async create(_actor, input) {
        const { data, error } = await client
          .from('invitations')
          .insert({
            owner_id: input.ownerId,
            slug: input.slug,
            theme_slug: input.themeSlug,
            plan: input.plan,
            lang: input.lang,
            content: input.content,
            status: 'draft',
          })
          .select('*')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) throw new RepositoryError('Gagal membuat undangan.', 'unknown');
        return toInvitationDTO(invitationRowSchema.parse(data));
      },
      async updateTheme(_actor, id, themeSlug) {
        const { data, error } = await client
          .from('invitations')
          .update({ theme_slug: themeSlug })
          .eq('id', id)
          .select('id');
        if (error) throw toRepositoryError(error);
        return (data ?? []).length > 0;
      },
      async updateContent(_actor, id, content) {
        const parsed = contentSchema.parse(content);
        const { data, error } = await client
          .from('invitations')
          .update({ content: parsed })
          .eq('id', id)
          .select('id');
        if (error) throw toRepositoryError(error);
        return (data ?? []).length > 0;
      },
      async updateSections(_actor, id, sections) {
        const { data, error } = await client
          .from('invitations')
          .update({
            section_order: sections.sectionOrder,
            section_visible: sections.sectionVisible,
          })
          .eq('id', id)
          .select('id');
        if (error) throw toRepositoryError(error);
        return (data ?? []).length > 0;
      },
      async remove(_actor, id) {
        const { data, error } = await client.from('invitations').delete().eq('id', id).select('id');
        if (error) throw toRepositoryError(error);
        return (data ?? []).length > 0;
      },
      async getPublic(slug) {
        const { data, error } = await client.rpc('public_invitation', { p_slug: slug });
        if (error) throw toRepositoryError(error);
        const row = firstOrNull(publicInvitationRowSchema.array().parse(data ?? []));
        return row ? toPublicInvitationDTO(row) : null;
      },
    },

    guests: {
      async list(_actor, invitationId) {
        const { data, error } = await client
          .from('guests')
          .select('*')
          .eq('invitation_id', invitationId)
          .order('name', { ascending: true });
        if (error) throw toRepositoryError(error);
        return guestRowSchema
          .array()
          .parse(data ?? [])
          .map(toGuestDTO);
      },
      async count(invitationId) {
        const { count, error } = await client
          .from('guests')
          .select('id', { count: 'exact', head: true })
          .eq('invitation_id', invitationId);
        if (error) throw toRepositoryError(error);
        return count ?? 0;
      },
      async add(_actor, input) {
        const { data, error } = await client
          .from('guests')
          .insert({
            invitation_id: input.invitationId,
            name: input.name,
            salutation: input.salutation ?? '',
            phone: input.phone ?? null,
            email: input.email ?? null,
            group_id: input.groupId ?? null,
            pax_limit: input.paxLimit ?? 2,
            code: input.code ?? crypto.randomUUID().slice(0, 8),
          })
          .select('*')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) throw new RepositoryError('Gagal menambah tamu.', 'unknown');
        return toGuestDTO(guestRowSchema.parse(data));
      },
      async remove(_actor, guestId) {
        const { data, error } = await client.from('guests').delete().eq('id', guestId).select('id');
        if (error) throw toRepositoryError(error);
        return (data ?? []).length > 0;
      },
      async getByCode(invitationId, code) {
        return getGuestByCode(invitationId, code);
      },
      async submitRsvp(input) {
        const { error } = await client.rpc('submit_rsvp', {
          p_invitation: input.invitationId,
          p_code: input.code,
          p_status: input.status,
          p_pax: input.pax,
          p_note: input.note ?? null,
        });
        if (error) throw toRepositoryError(error);
        return getGuestByCode(input.invitationId, input.code);
      },
      async trackOpen(slug, code) {
        await client.rpc('track_open', {
          p_slug: slug,
          p_code: code ?? null,
          p_ua: null,
        });
      },
    },

    wishes: {
      async listApproved(invitationId, limit = 50) {
        const { data, error } = await client
          .from('wishes')
          .select('*')
          .eq('invitation_id', invitationId)
          .eq('is_approved', true)
          .order('created_at', { ascending: false })
          .limit(limit);
        if (error) throw toRepositoryError(error);
        return wishRowSchema
          .array()
          .parse(data ?? [])
          .map(toWishDTO);
      },
      async listAll(_actor, invitationId) {
        const { data, error } = await client
          .from('wishes')
          .select('*')
          .eq('invitation_id', invitationId)
          .order('created_at', { ascending: false });
        if (error) throw toRepositoryError(error);
        return wishRowSchema
          .array()
          .parse(data ?? [])
          .map(toWishDTO);
      },
      async create(input) {
        const { data, error } = await client.rpc('submit_wish', {
          p_invitation: input.invitationId,
          p_code: input.guestCode ?? null,
          p_name: input.name,
          p_message: input.message,
        });
        if (error) throw toRepositoryError(error);
        return {
          id: typeof data === 'string' ? data : crypto.randomUUID(),
          invitationId: input.invitationId,
          guestId: null,
          name: input.name.trim(),
          message: input.message.trim(),
          isApproved: true,
          createdAt: new Date().toISOString(),
        };
      },
      async moderate(_actor, wishId, isApproved) {
        const { data, error } = await client
          .from('wishes')
          .update({ is_approved: isApproved })
          .eq('id', wishId)
          .select('id');
        if (error) throw toRepositoryError(error);
        return (data ?? []).length > 0;
      },
    },
  };
}
