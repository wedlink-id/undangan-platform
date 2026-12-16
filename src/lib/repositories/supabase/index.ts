import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type {
  CheckinEntryDTO,
  PlanChangeDTO,
  PlanTier,
  VendorActivationDTO,
  VendorDTO,
  VendorPriceDTO,
} from '@/types/dto';
import { RepositoryError, type Repositories } from '@/lib/repositories/types';
import { VERSION_LIMIT } from '@/lib/invitations/versions';
import {
  guestByCodeRowSchema,
  guestRowSchema,
  invitationRowSchema,
  invitationVersionRowSchema,
  orderRowSchema,
  planRowSchema,
  profileRowSchema,
  publicInvitationRowSchema,
  themeRowSchema,
  toGuestDTO,
  toInvitationDTO,
  toInvitationVersionDTO,
  toOrderDTO,
  toOrderStatus,
  toPlanRecord,
  toProfileDTO,
  toPublicInvitationDTO,
  toThemeRecord,
  toWishDTO,
  wishRowSchema,
} from '@/lib/repositories/supabase/rows';
import { contentSchema } from '@/lib/zod-schemas/content';
import { guestGroupRowSchema, toGuestGroupDTO } from '@/lib/repositories/supabase/rows';
import { slugify } from '@/lib/utils';
import { isValidQrToken, normalizeQrToken, validateCheckin } from '@/lib/checkin/logic';
import { findBlockedWord } from '@/lib/moderation/filter';
import { approvalEffect, canSubmitProof, decideReview } from '@/lib/payments/orders';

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

function mapActivation(row: Record<string, unknown>): VendorActivationDTO {
  return {
    id: String(row.id),
    vendorId: String(row.vendor_id),
    invitationId: String(row.invitation_id),
    orderId: (row.order_id as string | null) ?? null,
    plan: row.plan as VendorActivationDTO['plan'],
    basis: Number(row.basis ?? 0),
    discountPct: Number(row.discount_pct ?? 0),
    quotaBundleId: (row.quota_bundle_id as string | null) ?? null,
    pointsUsed: Number(row.points_used ?? 0),
    awardPoints: Number(row.award_points ?? 0),
    levelBefore: (row.level_before as string | null) ?? null,
    levelAfter: (row.level_after as string | null) ?? null,
    createdAt: String(row.created_at),
  };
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
    return row ? toGuestDTO(row, invitationId) : null;
  }

  async function listBlockedWords(): Promise<string[]> {
    const { data, error } = await client.from('blocked_words').select('word').order('word');
    if (error) throw toRepositoryError(error);
    return (data ?? [])
      .map((row) => (typeof row.word === 'string' ? row.word : ''))
      .filter((word) => word.length > 0);
  }

  function toVendorDTO(row: unknown): VendorDTO {
    const item = row as {
      id: string;
      business_name: string;
      slug: string;
      logo_url: string | null;
      instagram: string | null;
      whatsapp: string | null;
      welcome_text: string | null;
      accent_color: string | null;
      allow_client_design: boolean | null;
      level: string | null;
      active_invitations: number | null;
      reward_points: number | string | null;
      created_at: string;
      updated_at: string;
    };
    return {
      id: item.id,
      businessName: item.business_name,
      slug: item.slug,
      logoUrl: item.logo_url,
      instagram: item.instagram,
      whatsapp: item.whatsapp,
      welcomeText: item.welcome_text ?? '',
      accentColor: item.accent_color,
      allowClientDesign: item.allow_client_design !== false,
      level: item.level ?? 'bronze',
      activeInvitations: Number(item.active_invitations ?? 0),
      rewardPoints: Number(item.reward_points ?? 0),
      createdAt: item.created_at,
      updatedAt: item.updated_at,
    };
  }

  return {
    moderation: {
      async listWords() {
        return listBlockedWords();
      },
      async addWord(actor, word) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh mengubah daftar kata.', 'forbidden');
        }
        const { error } = await client
          .from('blocked_words')
          .insert({ word: word.trim().toLowerCase() });
        if (error) throw toRepositoryError(error);
        return true;
      },
      async addWords(actor, words) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh mengubah daftar kata.', 'forbidden');
        }
        const unique = [...new Set(words.map((word) => word.trim().toLowerCase()))].filter(
          (word) => word.length >= 2 && word.length <= 40,
        );
        if (unique.length === 0) return 0;
        const { error } = await client.from('blocked_words').upsert(
          unique.map((word) => ({ word })),
          { onConflict: 'word', ignoreDuplicates: true },
        );
        if (error) throw toRepositoryError(error);
        return unique.length;
      },
      async removeWord(actor, word) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh mengubah daftar kata.', 'forbidden');
        }
        const { data, error } = await client
          .from('blocked_words')
          .delete()
          .eq('word', word.trim().toLowerCase())
          .select('word');
        if (error) throw toRepositoryError(error);
        return (data ?? []).length > 0;
      },
    },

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
      async listAll(actor) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh melihat semua paket.', 'forbidden');
        }
        const { data, error } = await client
          .from('plans')
          .select('*')
          .order('sort_order', { ascending: true });
        if (error) throw toRepositoryError(error);
        return planRowSchema
          .array()
          .parse(data ?? [])
          .map(toPlanRecord);
      },
      async update(actor, tier, patch) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh mengubah paket.', 'forbidden');
        }
        const current = await client.from('plans').select('*').eq('tier', tier).maybeSingle();
        if (current.error) throw toRepositoryError(current.error);
        if (!current.data) return null;
        const before = planRowSchema.parse(current.data);

        const update: Record<string, unknown> = {};
        if (patch.price !== undefined) update.price = patch.price;
        if (patch.priceBefore !== undefined) update.price_before = patch.priceBefore;
        if (patch.guestLimit !== undefined) update.guest_limit = patch.guestLimit;
        if (patch.galleryLimit !== undefined) update.gallery_limit = patch.galleryLimit;
        if (patch.isActive !== undefined) update.is_active = patch.isActive;
        if (patch.features !== undefined) {
          update.features = { ...(before.features as Record<string, boolean>), ...patch.features };
        }

        const { data, error } = await client
          .from('plans')
          .update(update)
          .eq('tier', tier)
          .select('*')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) return null;
        const after = planRowSchema.parse(data);

        await client
          .from('plan_changes')
          .insert({ plan_tier: tier, actor_id: actor.id, before: current.data, after: data });
        return toPlanRecord(after);
      },
      async listChanges(actor, limit = 50) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh melihat riwayat paket.', 'forbidden');
        }
        const { data, error } = await client
          .from('plan_changes')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limit);
        if (error) throw toRepositoryError(error);
        return (data ?? []).map((row) => {
          const item = row as {
            id: string;
            plan_tier: string;
            actor_id: string;
            before: Record<string, unknown> | null;
            after: Record<string, unknown> | null;
            created_at: string;
          };
          return {
            id: String(item.id),
            planTier: item.plan_tier as PlanChangeDTO['planTier'],
            actorId: String(item.actor_id),
            actorName: '',
            before: item.before ?? {},
            after: item.after ?? {},
            createdAt: String(item.created_at),
          };
        });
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
      async ensureProfile(record) {
        const { error } = await client.from('profiles').upsert(
          {
            id: record.id,
            full_name: record.fullName,
            role: record.role,
            reseller_id: record.resellerId ?? null,
          },
          { onConflict: 'id', ignoreDuplicates: true },
        );
        if (error) throw toRepositoryError(error);
        // Trigger pendaftaran selalu membuat profil berperan 'client';
        // pendaftaran vendor menaikkan perannya sendiri (dipanggil service role).
        if (record.role === 'reseller') {
          const { error: roleError } = await client
            .from('profiles')
            .update({ role: 'reseller' })
            .eq('id', record.id)
            .eq('role', 'client');
          if (roleError) throw toRepositoryError(roleError);
        }
      },
      async listAll(actor) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh melihat semua akun.', 'forbidden');
        }
        const { data, error } = await client
          .from('profiles')
          .select('*')
          .order('full_name', { ascending: true });
        if (error) throw toRepositoryError(error);
        return profileRowSchema
          .array()
          .parse(data ?? [])
          .map((row) => toProfileDTO(row));
      },
      async setActive(actor, profileId, isActive) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh menonaktifkan akun.', 'forbidden');
        }
        if (!isActive) {
          const target = await client
            .from('profiles')
            .select('role')
            .eq('id', profileId)
            .maybeSingle();
          if (target.error) throw toRepositoryError(target.error);
          if ((target.data as { role?: string } | null)?.role === 'super_admin') {
            throw new RepositoryError('Akun super admin tidak bisa dinonaktifkan.', 'forbidden');
          }
        }
        const { error } = await client
          .from('profiles')
          .update({ is_active: isActive })
          .eq('id', profileId);
        if (error) throw toRepositoryError(error);
        return true;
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
      async listAll(actor) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh melihat semua tema.', 'forbidden');
        }
        const { data, error } = await client
          .from('themes')
          .select('*')
          .order('sort_order', { ascending: true });
        if (error) throw toRepositoryError(error);
        return themeRowSchema
          .array()
          .parse(data ?? [])
          .map(toThemeRecord);
      },
      async update(actor, slug, patch) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh mengubah tema.', 'forbidden');
        }
        const update: Record<string, unknown> = {};
        if (patch.isPublished !== undefined) update.is_published = patch.isPublished;
        if (patch.tier !== undefined) update.tier = patch.tier;
        if (patch.sortOrder !== undefined) update.sort_order = patch.sortOrder;
        if (patch.badges !== undefined) update.badges = patch.badges;
        if (patch.usageCount30d !== undefined) update.usage_count_30d = patch.usageCount30d;
        if (Object.keys(update).length === 0) {
          const existing = await client.from('themes').select('*').eq('slug', slug).maybeSingle();
          if (existing.error) throw toRepositoryError(existing.error);
          return existing.data ? toThemeRecord(themeRowSchema.parse(existing.data)) : null;
        }
        const { data, error } = await client
          .from('themes')
          .update(update)
          .eq('slug', slug)
          .select('*')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        return data ? toThemeRecord(themeRowSchema.parse(data)) : null;
      },
    },

    orders: {
      async listForInvitation(_actor, invitationId) {
        const { data, error } = await client
          .from('orders')
          .select('*, invitations(slug), payment_proofs(*)')
          .eq('invitation_id', invitationId)
          .order('created_at', { ascending: false });
        if (error) throw toRepositoryError(error);
        return orderRowSchema
          .array()
          .parse(data ?? [])
          .map(toOrderDTO);
      },
      async listForReview(actor) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh meninjau pembayaran.', 'forbidden');
        }
        const { data, error } = await client
          .from('orders')
          .select('*, invitations(slug), payment_proofs(*)')
          .order('created_at', { ascending: false });
        if (error) throw toRepositoryError(error);
        return orderRowSchema
          .array()
          .parse(data ?? [])
          .map(toOrderDTO);
      },
      async get(_actor, orderId) {
        const { data, error } = await client
          .from('orders')
          .select('*, invitations(slug), payment_proofs(*)')
          .eq('id', orderId)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        return data ? toOrderDTO(orderRowSchema.parse(data)) : null;
      },
      async create(_actor, input) {
        // Batalkan order terbuka sebelumnya (satu tagihan aktif per undangan).
        const { error: cancelError } = await client
          .from('orders')
          .update({ status: 'cancelled' })
          .eq('invitation_id', input.invitationId)
          .in('status', ['pending', 'pending_review']);
        if (cancelError) throw toRepositoryError(cancelError);

        const { data, error } = await client
          .from('orders')
          .insert({
            invitation_id: input.invitationId,
            user_id: input.ownerId,
            plan: input.tier,
            previous_plan: input.previousTier,
            kind: input.kind,
            base_amount: input.baseAmount,
            credit_amount: input.creditAmount,
            admin_fee: input.adminFee,
            amount: input.amount,
            note: input.note ?? null,
            status: 'pending',
          })
          .select('*, invitations(slug), payment_proofs(*)')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) throw new RepositoryError('Gagal membuat order.', 'unknown');
        return toOrderDTO(orderRowSchema.parse(data));
      },
      async submitProof(actor, input) {
        const current = await client
          .from('orders')
          .select('*, invitations(slug), payment_proofs(*)')
          .eq('id', input.orderId)
          .maybeSingle();
        if (current.error) throw toRepositoryError(current.error);
        if (!current.data) return { ok: false, code: 'not_found' };

        const order = toOrderDTO(orderRowSchema.parse(current.data));
        if (!canSubmitProof(order)) return { ok: false, code: 'invalid_state' };

        const { error: proofError } = await client.from('payment_proofs').insert({
          order_id: order.id,
          file_url: input.fileUrl,
          mime: input.mime,
          size: input.size,
          uploaded_by: actor.id,
        });
        if (proofError) throw toRepositoryError(proofError);

        const { data, error } = await client
          .from('orders')
          .update({ status: 'pending_review' })
          .eq('id', order.id)
          .in('status', ['pending', 'pending_review'])
          .select('*, invitations(slug), payment_proofs(*)')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) return { ok: false, code: 'invalid_state' };
        return { ok: true, order: toOrderDTO(orderRowSchema.parse(data)) };
      },
      async review(actor, orderId, decision) {
        if (actor.role !== 'super_admin') return { ok: false, code: 'forbidden' };

        const current = await client
          .from('orders')
          .select('*, invitations(slug), payment_proofs(*)')
          .eq('id', orderId)
          .maybeSingle();
        if (current.error) throw toRepositoryError(current.error);
        if (!current.data) return { ok: false, code: 'not_found' };

        const order = toOrderDTO(orderRowSchema.parse(current.data));
        const decided = decideReview(order, decision.action);
        if (!decided.ok) return { ok: false, code: 'invalid_state' };
        if (decided.alreadyApplied) {
          return { ok: true, status: decided.nextStatus, alreadyApplied: true };
        }

        const now = new Date().toISOString();
        const { data, error } = await client
          .from('orders')
          .update({
            status: decided.nextStatus,
            review_note: decision.note?.trim() ? decision.note.trim() : null,
            reviewed_by: actor.id,
            reviewed_at: now,
          })
          .eq('id', order.id)
          .eq('status', 'pending_review')
          .select('id');
        if (error) throw toRepositoryError(error);

        if ((data ?? []).length === 0) {
          // Balapan dengan admin lain: baca ulang dan laporkan idempoten.
          const reread = await client
            .from('orders')
            .select('status')
            .eq('id', order.id)
            .maybeSingle();
          if (reread.error) throw toRepositoryError(reread.error);
          const status = reread.data?.status as string | undefined;
          if (status === decided.nextStatus) {
            return { ok: true, status: decided.nextStatus, alreadyApplied: true };
          }
          return { ok: false, code: 'invalid_state' };
        }

        if (decided.nextStatus === 'approved') {
          const effect = approvalEffect(order);
          const { error: activationError } = await client
            .from('invitations')
            .update({
              plan: effect.plan,
              status: effect.status,
              activated_at: effect.activatedAt,
              trial_ends_at: null,
            })
            .eq('id', order.invitationId);
          if (activationError) throw toRepositoryError(activationError);
        }

        return { ok: true, status: decided.nextStatus, alreadyApplied: false };
      },
      async findByProviderRef(providerRef) {
        const { data, error } = await client
          .from('orders')
          .select('*, invitations(slug), payment_proofs(*)')
          .eq('provider_ref', providerRef)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        return data ? toOrderDTO(orderRowSchema.parse(data)) : null;
      },
      async attachProviderRef(_actor, orderId, ref) {
        const { data, error } = await client
          .from('orders')
          .update({ provider: ref.provider, provider_ref: ref.providerRef })
          .eq('id', orderId)
          .in('status', ['pending', 'pending_review'])
          .select('id');
        if (error) throw toRepositoryError(error);
        return (data ?? []).length > 0;
      },
      async completeIncluded(actor, input) {
        const current = await this.get(actor, input.invitationId).catch(() => null);
        if (!current) throw new RepositoryError('Undangan tidak ditemukan.', 'not_found');
        const now = new Date().toISOString();
        const { data, error } = await client
          .from('orders')
          .insert({
            invitation_id: input.invitationId,
            user_id: input.ownerId,
            plan: input.tier,
            amount: 0,
            admin_fee: 0,
            status: 'approved',
            kind: 'vendor',
            note: input.note ?? null,
            paid_at: now,
          })
          .select('*')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        const { error: invitationError } = await client
          .from('invitations')
          .update({
            status: 'active',
            plan: input.tier,
            activated_at: now,
            trial_ends_at: null,
            activation_paid_by: 'vendor',
          })
          .eq('id', input.invitationId);
        if (invitationError) throw toRepositoryError(invitationError);
        if (!data) throw new RepositoryError('Gagal menyimpan order.', 'unknown');
        return toOrderDTO(orderRowSchema.parse(data));
      },

      async settleFromProvider(input) {
        const found = await this.findByProviderRef(input.providerRef);
        if (!found) return { ok: false, code: 'not_found' };

        const target = input.outcome === 'approved' ? 'approved' : 'rejected';
        if (found.status === target) {
          return {
            ok: true,
            orderId: found.id,
            invitationId: found.invitationId,
            alreadyApplied: true,
          };
        }
        if (found.status !== 'pending' && found.status !== 'pending_review') {
          return { ok: false, code: 'invalid_state' };
        }

        const now = new Date().toISOString();
        const { data, error } = await client
          .from('orders')
          .update({
            status: target,
            review_note:
              input.outcome === 'approved'
                ? 'Lunas otomatis lewat Midtrans.'
                : `Pembayaran gagal/kedaluwarsa (${input.providerStatus}).`,
            reviewed_at: now,
            ...(input.outcome === 'approved' ? { paid_at: input.paidAt ?? now } : {}),
          })
          .eq('id', found.id)
          .in('status', ['pending', 'pending_review'])
          .select('id');
        if (error) throw toRepositoryError(error);

        if ((data ?? []).length === 0) {
          // Balapan dengan webhook lain: sudah berubah, laporkan idempoten.
          const reread = await client
            .from('orders')
            .select('status')
            .eq('id', found.id)
            .maybeSingle();
          if (reread.error) throw toRepositoryError(reread.error);
          const status = toOrderStatus(reread.data?.status as Parameters<typeof toOrderStatus>[0]);
          if (status === target) {
            return {
              ok: true,
              orderId: found.id,
              invitationId: found.invitationId,
              alreadyApplied: true,
            };
          }
          return { ok: false, code: 'invalid_state' };
        }

        if (target === 'approved') {
          const effect = approvalEffect(found);
          const { error: activationError } = await client
            .from('invitations')
            .update({
              plan: effect.plan,
              status: effect.status,
              activated_at: effect.activatedAt,
              trial_ends_at: null,
            })
            .eq('id', found.invitationId);
          if (activationError) throw toRepositoryError(activationError);
        }

        return {
          ok: true,
          orderId: found.id,
          invitationId: found.invitationId,
          alreadyApplied: false,
        };
      },
    },

    checkin: {
      async list(_actor, invitationId) {
        const { data, error } = await client
          .from('checkin_events')
          .select('*, guests(name, code)')
          .eq('invitation_id', invitationId)
          .order('arrival_no', { ascending: true });
        if (error) throw toRepositoryError(error);
        return (data ?? []).map((row) => {
          const record = row as Record<string, unknown> & {
            guests?: { name?: string; code?: string } | null;
          };
          return {
            id: String(record.id),
            invitationId: String(record.invitation_id),
            guestId: String(record.guest_id),
            guestName: record.guests?.name ?? '',
            guestCode: record.guests?.code ?? '',
            method: record.method === 'qr' || record.method === 'cari' ? record.method : 'manual',
            pax: Number(record.pax ?? 1),
            arrivalNo: Number(record.arrival_no ?? 0),
            usherName: (record.usher_name as string | null) ?? null,
            createdAt: String(record.created_at),
          } satisfies CheckinEntryDTO;
        });
      },
      async findByQrToken(_actor, invitationId, token) {
        const normalized = normalizeQrToken(token);
        if (!isValidQrToken(normalized)) return null;
        const { data, error } = await client
          .from('guests')
          .select('*')
          .eq('invitation_id', invitationId)
          .eq('qr_token', normalized)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        return data ? toGuestDTO(guestRowSchema.parse(data)) : null;
      },
      async record(_actor, input) {
        const normalized = normalizeQrToken(input.qrToken ?? '');
        const guestQuery = client
          .from('guests')
          .select('*')
          .eq('invitation_id', input.invitationId);
        const { data: guestRow, error: guestError } = input.guestId
          ? await guestQuery.eq('id', input.guestId).maybeSingle()
          : await guestQuery.eq('qr_token', normalized).maybeSingle();
        if (guestError) throw toRepositoryError(guestError);
        if (!guestRow) {
          return { ok: false, code: 'not_found', message: 'Tamu tidak ditemukan di undangan ini.' };
        }

        const guest = toGuestDTO(guestRowSchema.parse(guestRow));
        const { data: existing, error: existingError } = await client
          .from('checkin_events')
          .select('arrival_no, pax')
          .eq('invitation_id', input.invitationId);
        if (existingError) throw toRepositoryError(existingError);

        const rows = (existing ?? []) as { arrival_no: number; pax: number }[];
        const { data: existingGuest, error: existingGuestError } = await client
          .from('checkin_events')
          .select('id')
          .eq('guest_id', guest.id)
          .maybeSingle();
        if (existingGuestError) throw toRepositoryError(existingGuestError);
        const alreadyCheckedIn = Boolean(existingGuest);

        const validation = validateCheckin({
          guest,
          alreadyCheckedIn,
          pax: input.pax ?? null,
        });
        if (!validation.ok) {
          return { ok: false, code: validation.code, message: validation.message };
        }

        const arrivalNo =
          rows.reduce((max, row) => Math.max(max, Number(row.arrival_no ?? 0)), 0) + 1;
        const { data: inserted, error: insertError } = await client
          .from('checkin_events')
          .insert({
            invitation_id: input.invitationId,
            guest_id: guest.id,
            method: input.method,
            pax: validation.pax,
            arrival_no: arrivalNo,
            usher_name: input.usherName?.trim() ? input.usherName.trim() : null,
          })
          .select('*, guests(name, code)')
          .maybeSingle();

        if (insertError) {
          // 23505 = tamu ini sudah check-in (mis. antrean offline yang terlambat).
          if (insertError.code === '23505') {
            return { ok: false, code: 'sudah-checkin', message: 'Tamu ini sudah tercatat hadir.' };
          }
          throw toRepositoryError(insertError);
        }
        if (!inserted) {
          return { ok: false, code: 'not_found', message: 'Gagal mencatat kehadiran.' };
        }

        const record = inserted as Record<string, unknown> & {
          guests?: { name?: string; code?: string } | null;
        };
        const entry: CheckinEntryDTO = {
          id: String(record.id),
          invitationId: String(record.invitation_id),
          guestId: String(record.guest_id),
          guestName: record.guests?.name ?? guest.name,
          guestCode: record.guests?.code ?? guest.code,
          method: input.method,
          pax: validation.pax,
          arrivalNo: Number(record.arrival_no ?? arrivalNo),
          usherName: (record.usher_name as string | null) ?? null,
          createdAt: String(record.created_at),
        };
        return { ok: true, entry, alreadyCheckedIn: false };
      },
      async summary(_actor, invitationId) {
        const [guestCount, events] = await Promise.all([
          client
            .from('guests')
            .select('id', { count: 'exact', head: true })
            .eq('invitation_id', invitationId),
          client.from('checkin_events').select('pax').eq('invitation_id', invitationId),
        ]);
        if (guestCount.error) throw toRepositoryError(guestCount.error);
        if (events.error) throw toRepositoryError(events.error);
        const rows = (events.data ?? []) as { pax: number }[];
        return {
          guests: guestCount.count ?? 0,
          checkedIn: rows.length,
          totalPax: rows.reduce((total, row) => total + Number(row.pax ?? 0), 0),
        };
      },
    },

    versions: {
      async list(_actor, invitationId) {
        const { data, error } = await client
          .from('invitation_versions')
          .select('*')
          .eq('invitation_id', invitationId)
          .order('created_at', { ascending: false })
          .limit(VERSION_LIMIT);
        if (error) throw toRepositoryError(error);
        return invitationVersionRowSchema
          .array()
          .parse(data ?? [])
          .map(toInvitationVersionDTO);
      },

      async create(actor, invitationId, input) {
        const { data: current, error: currentError } = await client
          .from('invitations')
          .select('*')
          .eq('id', invitationId)
          .maybeSingle();
        if (currentError) throw toRepositoryError(currentError);
        if (!current) throw new RepositoryError('Undangan tidak ditemukan.', 'not_found');
        const row = invitationRowSchema.parse(current);
        const { data, error } = await client
          .from('invitation_versions')
          .insert({
            invitation_id: invitationId,
            label: input.label?.trim() || 'Simpan manual',
            kind: input.kind ?? 'manual',
            snapshot: {
              content: row.content ?? {},
              design: row.design ?? {},
              themeSlug: row.theme_slug,
              sectionOrder: row.section_order,
              sectionVisible: row.section_visible ?? {},
            },
            created_by: actor.id,
          })
          .select('*')
          .single();
        if (error) throw toRepositoryError(error);
        return toInvitationVersionDTO(invitationVersionRowSchema.parse(data));
      },

      async ensureActivationVersion(actor, invitationId) {
        const { count, error: countError } = await client
          .from('invitation_versions')
          .select('id', { count: 'exact', head: true })
          .eq('invitation_id', invitationId)
          .eq('kind', 'activation');
        if (countError) throw toRepositoryError(countError);
        if ((count ?? 0) > 0) return;

        const { data, error } = await client
          .from('invitations')
          .select('id, status, content, design, theme_slug, section_order, section_visible')
          .eq('id', invitationId)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data || data.status !== 'active') return;

        const { error: insertError } = await client.from('invitation_versions').insert({
          invitation_id: invitationId,
          label: 'Saat undangan aktif',
          kind: 'activation',
          snapshot: {
            content: data.content ?? {},
            design: data.design ?? {},
            themeSlug: data.theme_slug,
            sectionOrder: data.section_order ?? [],
            sectionVisible: data.section_visible ?? {},
          },
          created_by: actor.id,
        });
        // Bentrok unik bukan masalah: versi aktivasi sudah dibuat tab lain.
        if (insertError && insertError.code !== '23505') throw toRepositoryError(insertError);
      },

      async restore(actor, versionId) {
        const { data: versionRow, error: versionError } = await client
          .from('invitation_versions')
          .select('*')
          .eq('id', versionId)
          .maybeSingle();
        if (versionError) throw toRepositoryError(versionError);
        if (!versionRow) throw new RepositoryError('Versi tidak ditemukan.', 'not_found');
        const version = toInvitationVersionDTO(invitationVersionRowSchema.parse(versionRow));

        const { data: current, error: currentError } = await client
          .from('invitations')
          .select('*')
          .eq('id', version.invitationId)
          .maybeSingle();
        if (currentError) throw toRepositoryError(currentError);
        if (!current) throw new RepositoryError('Undangan tidak ditemukan.', 'not_found');
        const row = invitationRowSchema.parse(current);

        // Simpan keadaan sebelum dipulihkan supaya pemulihan pun bisa dibatalkan.
        const { error: backupError } = await client.from('invitation_versions').insert({
          invitation_id: version.invitationId,
          label: 'Sebelum dipulihkan',
          kind: 'restore',
          snapshot: {
            content: row.content ?? {},
            design: row.design ?? {},
            themeSlug: row.theme_slug,
            sectionOrder: row.section_order,
            sectionVisible: row.section_visible ?? {},
          },
          created_by: actor.id,
        });
        if (backupError) throw toRepositoryError(backupError);

        const { data: updated, error: updateError } = await client
          .from('invitations')
          .update({
            content: version.snapshot.content,
            design: version.snapshot.design,
            theme_slug: version.snapshot.themeSlug || row.theme_slug,
            section_order: version.snapshot.sectionOrder,
            section_visible: version.snapshot.sectionVisible,
          })
          .eq('id', version.invitationId)
          .select('*')
          .single();
        if (updateError) throw toRepositoryError(updateError);
        return toInvitationDTO(invitationRowSchema.parse(updated));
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
            vendor_id: _actor.role === 'reseller' ? _actor.id : null,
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
      async updateSettings(_actor, id, patch) {
        const update: Record<string, unknown> = {};
        if (patch.slug !== undefined) update.slug = patch.slug;
        if (patch.lang !== undefined) update.lang = patch.lang;
        if (patch.isIndexable !== undefined) update.is_indexable = patch.isIndexable;
        if (patch.music !== undefined) update.music = patch.music;

        const { data, error } = await client
          .from('invitations')
          .update(update)
          .eq('id', id)
          .select('*');
        if (error) {
          if (error.code === '23505') return { ok: false, code: 'duplicate_slug' };
          throw toRepositoryError(error);
        }
        const row = firstOrNull(invitationRowSchema.array().parse(data ?? []));
        if (!row) return { ok: false, code: 'not_found' };
        return { ok: true, updatedAt: row.updated_at };
      },
      async duplicate(_actor, id, slug) {
        const { data: source, error: readError } = await client
          .from('invitations')
          .select('*')
          .eq('id', id)
          .maybeSingle();
        if (readError) throw toRepositoryError(readError);
        if (!source) throw new RepositoryError('Undangan tidak ditemukan.', 'not_found');
        const original = toInvitationDTO(invitationRowSchema.parse(source));

        const { data, error } = await client
          .from('invitations')
          .insert({
            owner_id: original.ownerId,
            slug,
            theme_slug: original.themeSlug,
            plan: original.plan,
            lang: original.lang,
            content: original.content,
            design: original.design,
            section_order: original.sectionOrder,
            section_visible: original.sectionVisible,
            music: original.music,
            status: 'draft',
          })
          .select('*')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) throw new RepositoryError('Gagal menduplikat undangan.', 'unknown');
        return toInvitationDTO(invitationRowSchema.parse(data));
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
      async saveContent(_actor, id, content, expectedUpdatedAt) {
        const parsed = contentSchema.parse(content);
        let query = client.from('invitations').update({ content: parsed });
        if (expectedUpdatedAt) query = query.eq('updated_at', expectedUpdatedAt);
        const { data, error } = await query.eq('id', id).select('*');
        if (error) throw toRepositoryError(error);
        const row = firstOrNull(invitationRowSchema.array().parse(data ?? []));
        if (row) return { ok: true, updatedAt: row.updated_at };

        // Tidak ada baris yang ter-update: bisa konflik versi atau baris hilang.
        const current = await client.from('invitations').select('*').eq('id', id).maybeSingle();
        if (current.error) throw toRepositoryError(current.error);
        if (!current.data) return { ok: false, code: 'not_found' };
        return {
          ok: false,
          code: 'conflict',
          current: toInvitationDTO(invitationRowSchema.parse(current.data)),
        };
      },
      async updateDesign(_actor, id, design, expectedUpdatedAt) {
        let query = client.from('invitations').update({ design });
        if (expectedUpdatedAt) query = query.eq('updated_at', expectedUpdatedAt);
        const { data, error } = await query.eq('id', id).select('*');
        if (error) throw toRepositoryError(error);
        const row = firstOrNull(invitationRowSchema.array().parse(data ?? []));
        if (row) return { ok: true, updatedAt: row.updated_at };

        const current = await client.from('invitations').select('*').eq('id', id).maybeSingle();
        if (current.error) throw toRepositoryError(current.error);
        if (!current.data) return { ok: false, code: 'not_found' };
        return {
          ok: false,
          code: 'conflict',
          current: toInvitationDTO(invitationRowSchema.parse(current.data)),
        };
      },
      async isSlugAvailable(slug) {
        const { data, error } = await client
          .from('invitations')
          .select('id')
          .eq('slug', slug.toLowerCase())
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        return data === null;
      },
      async transferOwner(_actor, id, ownerId) {
        const { data, error } = await client
          .from('invitations')
          .update({ owner_id: ownerId })
          .eq('id', id)
          .select('id');
        if (error) throw toRepositoryError(error);
        return (data ?? []).length > 0;
      },
      async getUsherPinHash(invitationId) {
        const { data, error } = await client
          .from('invitations')
          .select('usher_pin_hash')
          .eq('id', invitationId)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        const raw = (data as { usher_pin_hash?: string | null } | null)?.usher_pin_hash;
        return typeof raw === 'string' && raw ? raw : null;
      },
      async setUsherPin(_actor, id, hash) {
        const { data, error } = await client
          .from('invitations')
          .update({ usher_pin_hash: hash })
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
      async listPortfolioByTheme(themeSlug, limit = 8) {
        const { data, error } = await client.rpc('public_portfolio', {
          p_theme_slug: themeSlug,
          p_limit: limit,
        });
        if (error) throw toRepositoryError(error);
        type PortfolioRow = {
          slug: string;
          bride_name: string | null;
          groom_name: string | null;
          event_date: string | null;
        };
        return (data ?? []).map((row: PortfolioRow) => ({
          slug: row.slug,
          brideName: row.bride_name ?? '',
          groomName: row.groom_name ?? '',
          eventDate: row.event_date ?? '',
        }));
      },
      async setPortfolioConsent(actor, id, consent) {
        const { error } = await client
          .from('invitations')
          .update({ portfolio_consent: consent, consent_at: new Date().toISOString() })
          .eq('id', id);
        if (error) throw toRepositoryError(error);
        void actor;
        return true;
      },
      /** Cron: RPC security definer, hanya untuk service_role (lihat migrasi). */
      async purgeStaleDrafts(before) {
        const { data, error } = await client.rpc('purge_stale_drafts', {
          p_before: before.toISOString(),
        });
        if (error) throw toRepositoryError(error);
        const slugs = (data ?? [])
          .map((row: { slug?: string | null }) => row.slug)
          .filter((slug: string | null | undefined): slug is string => Boolean(slug));
        return { deleted: slugs.length, slugs };
      },
      async getPublic(slug, code) {
        const { data, error } = await client.rpc('public_invitation', {
          p_slug: slug,
          p_code: code ?? null,
        });
        if (error) throw toRepositoryError(error);
        const row = firstOrNull(publicInvitationRowSchema.array().parse(data ?? []));
        return row ? toPublicInvitationDTO(row) : null;
      },
      async getPublicState(slug) {
        const { data, error } = await client.rpc('public_invitation_state', { p_slug: slug });
        if (error) throw toRepositoryError(error);
        const row = firstOrNull(
          z
            .object({ found: z.boolean(), is_private: z.boolean() })
            .array()
            .parse(data ?? []),
        );
        return { found: row?.found ?? false, isPrivate: row?.is_private ?? false };
      },
      async setPrivate(actor, id, isPrivate) {
        const current = await this.get(actor, id);
        if (!current) throw new RepositoryError('Undangan tidak ditemukan.', 'not_found');
        const { error } = await client
          .from('invitations')
          .update({ is_private: isPrivate })
          .eq('id', id);
        if (error) throw toRepositoryError(error);
        return true;
      },

      async getSlugByDomain(host) {
        const normalized = host.trim().toLowerCase();
        if (!normalized) return null;
        const { data, error } = await client.rpc('public_invitation_slug_by_domain', {
          p_host: normalized,
        });
        if (error) throw toRepositoryError(error);
        return typeof data === 'string' && data ? data : null;
      },

      async getPublicDomain(slug) {
        const { data, error } = await client.rpc('public_invitation_domain', { p_slug: slug });
        if (error) throw toRepositoryError(error);
        return typeof data === 'string' && data ? data : null;
      },

      async setDomain(actor, id, input) {
        const current = await this.get(actor, id);
        if (!current) throw new RepositoryError('Undangan tidak ditemukan.', 'not_found');
        const host = input.host ? input.host.trim().toLowerCase() : null;
        const { error } = await client
          .from('invitations')
          .update({
            custom_domain: host,
            domain_status: host ? input.status : 'none',
            domain_checked_at: host ? new Date().toISOString() : null,
            domain_error: input.error ?? null,
          })
          .eq('id', id);
        if (error) throw toRepositoryError(error);
        return true;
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
          .map((row) => toGuestDTO(row));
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
      async addMany(_actor, inputs) {
        if (inputs.length === 0) return [];
        const { data, error } = await client
          .from('guests')
          .insert(
            inputs.map((input) => ({
              invitation_id: input.invitationId,
              name: input.name,
              salutation: input.salutation ?? '',
              phone: input.phone ?? null,
              email: input.email ?? null,
              group_id: input.groupId ?? null,
              pax_limit: input.paxLimit ?? 2,
              code: input.code ?? crypto.randomUUID().slice(0, 8),
            })),
          )
          .select('*');
        if (error) throw toRepositoryError(error);
        return guestRowSchema
          .array()
          .parse(data ?? [])
          .map((row) => toGuestDTO(row));
      },
      async update(_actor, guestId, patch) {
        const update: Record<string, unknown> = {};
        if (patch.name !== undefined) update.name = patch.name;
        if (patch.salutation !== undefined) update.salutation = patch.salutation;
        if (patch.phone !== undefined) update.phone = patch.phone;
        if (patch.email !== undefined) update.email = patch.email;
        if (patch.groupId !== undefined) update.group_id = patch.groupId;
        if (patch.paxLimit !== undefined) update.pax_limit = patch.paxLimit;
        const { data, error } = await client
          .from('guests')
          .update(update)
          .eq('id', guestId)
          .select('*')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) throw new RepositoryError('Tamu tidak ditemukan.', 'not_found');
        return toGuestDTO(guestRowSchema.parse(data));
      },
      async regenerateCodes(_actor, invitationId, opts) {
        const { data, error } = await client
          .from('guests')
          .select('*')
          .eq('invitation_id', invitationId);
        if (error) throw toRepositoryError(error);
        const rows = guestRowSchema.array().parse(data ?? []);
        const used = new Set(rows.map((row) => row.code));
        const targets = rows.filter(
          (row) => !opts.guestIds || opts.guestIds.length === 0 || opts.guestIds.includes(row.id),
        );
        let changed = 0;
        for (const row of targets) {
          used.delete(row.code);
          let code = opts.useNameSlug
            ? slugify(row.name).slice(0, 40) || crypto.randomUUID().slice(0, 8)
            : crypto.randomUUID().slice(0, 8);
          let attempt = 2;
          while (used.has(code)) {
            code = opts.useNameSlug
              ? `${slugify(row.name).slice(0, 34)}-${attempt}`
              : crypto.randomUUID().slice(0, 8);
            attempt += 1;
          }
          const { error: updateError } = await client
            .from('guests')
            .update({ code })
            .eq('id', row.id);
          if (updateError) throw toRepositoryError(updateError);
          used.add(code);
          changed += 1;
        }
        return changed;
      },
      async remove(_actor, guestId) {
        const { data, error } = await client.from('guests').delete().eq('id', guestId).select('id');
        if (error) throw toRepositoryError(error);
        return (data ?? []).length > 0;
      },
      async setWaStatus(actor, guestId, status) {
        // Baca dulu supaya tamu yang sudah terkirim tidak bisa ditandai lagi
        // (mencegah kirim ganda). Reset dilakukan lewat `tidak_terkirim`.
        const { data: current, error: readError } = await client
          .from('guests')
          .select('id, wa_status')
          .eq('id', guestId)
          .maybeSingle();
        if (readError) throw toRepositoryError(readError);
        if (!current) throw new RepositoryError('Tamu tidak ditemukan.', 'not_found');
        if (status === 'terkirim' && current.wa_status === 'terkirim') {
          throw new RepositoryError('Tamu ini sudah ditandai terkirim.', 'invalid');
        }

        const { data, error } = await client
          .from('guests')
          .update({
            wa_status: status,
            wa_status_at: new Date().toISOString(),
            wa_status_by: actor.id,
          })
          .eq('id', guestId)
          .select('*')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) throw new RepositoryError('Tamu tidak ditemukan.', 'not_found');
        return toGuestDTO(guestRowSchema.parse(data));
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
      async listViews(_actor, invitationId, days) {
        const since = new Date(Date.now() - Math.max(1, days) * 24 * 60 * 60 * 1000).toISOString();
        const { data, error } = await client
          .from('invitation_views')
          .select('created_at')
          .eq('invitation_id', invitationId)
          .gte('created_at', since)
          .order('created_at', { ascending: true });
        if (error) throw toRepositoryError(error);
        return (data ?? []).map((row) => ({
          createdAt: String((row as { created_at: string }).created_at),
        }));
      },
      async trackOpen(slug, code) {
        await client.rpc('track_open', {
          p_slug: slug,
          p_code: code ?? null,
          p_ua: null,
        });
      },
    },

    vendors: {
      async getOwn(actor) {
        const { data, error } = await client
          .from('vendors')
          .select('*')
          .eq('id', actor.id)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        return data ? toVendorDTO(data) : null;
      },
      async getById(id) {
        const { data, error } = await client.from('vendors').select('*').eq('id', id).maybeSingle();
        if (error) throw toRepositoryError(error);
        return data ? toVendorDTO(data) : null;
      },
      async getBySlug(slug) {
        const { data, error } = await client
          .from('vendors')
          .select('*')
          .eq('slug', slug)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        return data ? toVendorDTO(data) : null;
      },
      async getPublicByInvitation(invitationId) {
        const invitation = await client
          .from('invitations')
          .select('vendor_id')
          .eq('id', invitationId)
          .maybeSingle();
        if (invitation.error) throw toRepositoryError(invitation.error);
        const vendorId = (invitation.data as { vendor_id?: string | null } | null)?.vendor_id;
        if (!vendorId) return null;
        const { data, error } = await client
          .from('vendors')
          .select('slug, business_name, logo_url, instagram, whatsapp')
          .eq('id', vendorId)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) return null;
        const row = data as {
          slug: string;
          business_name: string;
          logo_url: string | null;
          instagram: string | null;
          whatsapp: string | null;
        };
        return {
          slug: row.slug,
          businessName: row.business_name,
          logoUrl: row.logo_url,
          instagram: row.instagram,
          whatsapp: row.whatsapp,
        };
      },
      async create(actor, input) {
        if (actor.role !== 'reseller' && actor.role !== 'super_admin') {
          throw new RepositoryError(
            'Hanya akun vendor yang boleh membuat profil usaha.',
            'forbidden',
          );
        }
        const { data, error } = await client
          .from('vendors')
          .insert({
            id: actor.id,
            business_name: input.businessName,
            slug: input.slug,
            logo_url: input.logoUrl ?? null,
            instagram: input.instagram ?? null,
            whatsapp: input.whatsapp ?? null,
            welcome_text: input.welcomeText ?? '',
            accent_color: input.accentColor ?? null,
            allow_client_design: input.allowClientDesign ?? true,
          })
          .select('*')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) throw new RepositoryError('Gagal membuat profil vendor.', 'unknown');
        return toVendorDTO(data);
      },
      async update(actor, patch) {
        const update: Record<string, unknown> = {};
        if (patch.businessName !== undefined) update.business_name = patch.businessName;
        if (patch.logoUrl !== undefined) update.logo_url = patch.logoUrl;
        if (patch.instagram !== undefined) update.instagram = patch.instagram;
        if (patch.whatsapp !== undefined) update.whatsapp = patch.whatsapp;
        if (patch.welcomeText !== undefined) update.welcome_text = patch.welcomeText;
        if (patch.accentColor !== undefined) update.accent_color = patch.accentColor;
        if (patch.allowClientDesign !== undefined) {
          update.allow_client_design = patch.allowClientDesign;
        }
        if (Object.keys(update).length === 0) return this.getOwn(actor);
        const { data, error } = await client
          .from('vendors')
          .update(update)
          .eq('id', actor.id)
          .select('*')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        return data ? toVendorDTO(data) : null;
      },
      async listPrices(actor) {
        const { data, error } = await client
          .from('vendor_prices')
          .select('*')
          .eq('vendor_id', actor.id);
        if (error) throw toRepositoryError(error);
        return (data ?? []).map((row) => {
          const item = row as {
            vendor_id: string;
            plan: VendorPriceDTO['plan'];
            sell_price: number;
            updated_at: string;
          };
          return {
            vendorId: item.vendor_id,
            plan: item.plan,
            sellPrice: Number(item.sell_price),
            updatedAt: item.updated_at,
          };
        });
      },
      async setPrice(actor, plan, sellPrice) {
        const { data, error } = await client
          .from('vendor_prices')
          .upsert(
            {
              vendor_id: actor.id,
              plan,
              sell_price: sellPrice,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'vendor_id,plan' },
          )
          .select('*')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        const row = data as {
          vendor_id: string;
          plan: VendorPriceDTO['plan'];
          sell_price: number;
          updated_at: string;
        };
        return {
          vendorId: row.vendor_id,
          plan: row.plan,
          sellPrice: Number(row.sell_price),
          updatedAt: row.updated_at,
        };
      },
      async isSlugAvailable(slug) {
        const { data, error } = await client
          .from('vendors')
          .select('id')
          .eq('slug', slug.trim().toLowerCase())
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        return !data;
      },

      /* --- program vendor (Fase 19) ------------------------------------- */

      async getLevels() {
        const { data, error } = await client
          .from('vendor_levels')
          .select('level,label,min_active,discount_pct')
          .order('min_active', { ascending: true });
        if (error) throw toRepositoryError(error);
        return (data ?? []).map((row) => ({
          level: String(row.level),
          label: String(row.label ?? row.level),
          minActive: Number(row.min_active ?? 0),
          discountPct: Number(row.discount_pct ?? 0),
        }));
      },

      async setLevels(actor, rows) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya super admin yang boleh mengubah level.', 'forbidden');
        }
        const payload = rows.map((row) => ({
          level: row.level.trim().toLowerCase(),
          label: row.label.trim() || row.level,
          min_active: Math.max(0, Math.floor(row.minActive)),
          discount_pct: Math.min(100, Math.max(0, row.discountPct)),
          updated_at: new Date().toISOString(),
        }));
        const { error } = await client
          .from('vendor_levels')
          .upsert(payload, { onConflict: 'level' });
        if (error) throw toRepositoryError(error);
        return this.getLevels();
      },

      async getRewardTiers() {
        const { data, error } = await client
          .from('vendor_reward_tiers')
          .select('tier,label,min_months,reward_pct')
          .order('min_months', { ascending: true });
        if (error) throw toRepositoryError(error);
        return (data ?? []).map((row) => ({
          tier: String(row.tier),
          label: String(row.label ?? row.tier),
          minMonths: Number(row.min_months ?? 0),
          rewardPct: Number(row.reward_pct ?? 0),
        }));
      },

      async setRewardTiers(actor, rows) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError(
            'Hanya super admin yang boleh mengubah tier reward.',
            'forbidden',
          );
        }
        const payload = rows.map((row) => ({
          tier: row.tier.trim().toLowerCase(),
          label: row.label.trim() || row.tier,
          min_months: Math.max(0, Math.floor(row.minMonths)),
          reward_pct: Math.min(100, Math.max(0, row.rewardPct)),
          updated_at: new Date().toISOString(),
        }));
        const { error } = await client
          .from('vendor_reward_tiers')
          .upsert(payload, { onConflict: 'tier' });
        if (error) throw toRepositoryError(error);
        return this.getRewardTiers();
      },

      async listBundles(actor) {
        const vendorId = actor.id;
        const { data, error } = await client
          .from('vendor_quota_bundles')
          .select('*')
          .eq('vendor_id', vendorId)
          .order('expires_at', { ascending: true, nullsFirst: false });
        if (error) throw toRepositoryError(error);
        return (data ?? []).map((row) => ({
          id: String(row.id),
          vendorId: String(row.vendor_id),
          plan: row.plan as PlanTier,
          qty: Number(row.qty ?? 0),
          remaining: Number(row.remaining ?? 0),
          amountPaid: Number(row.amount_paid ?? 0),
          expiresAt: (row.expires_at as string | null) ?? null,
          createdAt: String(row.created_at),
        }));
      },

      async buyBundle(actor, input) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError(
            'Kuota bundel hanya diterbitkan admin setelah pembelian dikonfirmasi.',
            'forbidden',
          );
        }
        const vendorId = input.vendorId ?? actor.id;
        const { data, error } = await client
          .from('vendor_quota_bundles')
          .insert({
            vendor_id: vendorId,
            plan: input.plan,
            qty: input.qty,
            remaining: input.qty,
            amount_paid: Math.max(0, input.amountPaid),
            expires_at: input.expiresAt,
          })
          .select('*')
          .single();
        if (error) throw toRepositoryError(error);
        return {
          id: String(data.id),
          vendorId: String(data.vendor_id),
          plan: data.plan as PlanTier,
          qty: Number(data.qty ?? 0),
          remaining: Number(data.remaining ?? 0),
          amountPaid: Number(data.amount_paid ?? 0),
          expiresAt: (data.expires_at as string | null) ?? null,
          createdAt: String(data.created_at),
        };
      },

      async consumeBundle(actor, bundleId, qty = 1) {
        const { data, error } = await client
          .from('vendor_quota_bundles')
          .select('id,remaining,expires_at')
          .eq('id', bundleId)
          .eq('vendor_id', actor.id)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) return false;
        if (Number(data.remaining) < qty) return false;
        if (data.expires_at && new Date(String(data.expires_at)).getTime() <= Date.now()) {
          return false;
        }
        const { error: updateError } = await client
          .from('vendor_quota_bundles')
          .update({ remaining: Number(data.remaining) - qty })
          .eq('id', bundleId)
          .eq('vendor_id', actor.id);
        if (updateError) throw toRepositoryError(updateError);
        return true;
      },

      async listPoints(actor, limit = 50) {
        const { data, error } = await client
          .from('point_ledger')
          .select('*')
          .eq('vendor_id', actor.id)
          .order('created_at', { ascending: false })
          .limit(limit);
        if (error) throw toRepositoryError(error);
        return (data ?? []).map((row) => ({
          id: String(row.id),
          vendorId: String(row.vendor_id),
          delta: Number(row.delta ?? 0),
          reason: String(row.reason),
          orderId: (row.order_id as string | null) ?? null,
          invitationId: (row.invitation_id as string | null) ?? null,
          note: String(row.note ?? ''),
          actorId: (row.actor_id as string | null) ?? null,
          createdAt: String(row.created_at),
        }));
      },

      async pointsBalance(actor) {
        const { data, error } = await client
          .from('point_ledger')
          .select('delta')
          .eq('vendor_id', actor.id);
        if (error) throw toRepositoryError(error);
        return (data ?? []).reduce((sum, row) => sum + Number(row.delta ?? 0), 0);
      },

      async addPoints(actor, input) {
        if (input.delta === 0 || !Number.isFinite(input.delta)) {
          throw new RepositoryError('Perubahan poin tidak boleh nol.', 'invalid');
        }
        const { data, error } = await client
          .from('point_ledger')
          .insert({
            vendor_id: actor.id,
            delta: input.delta,
            reason: input.reason,
            order_id: input.orderId ?? null,
            invitation_id: input.invitationId ?? null,
            note: input.note ?? '',
            actor_id: actor.id,
          })
          .select('*')
          .maybeSingle();
        if (error) {
          // 23505 = unique index idempotensi; saldo negatif dijaga trigger.
          if (error.code === '23505') return null;
          throw toRepositoryError(error);
        }
        if (!data) return null;
        return {
          id: String(data.id),
          vendorId: String(data.vendor_id),
          delta: Number(data.delta ?? 0),
          reason: String(data.reason),
          orderId: (data.order_id as string | null) ?? null,
          invitationId: (data.invitation_id as string | null) ?? null,
          note: String(data.note ?? ''),
          actorId: (data.actor_id as string | null) ?? null,
          createdAt: String(data.created_at),
        };
      },

      async recordActivation(actor, input) {
        const { data: existing, error: existingError } = await client
          .from('vendor_activations')
          .select('*')
          .eq('invitation_id', input.invitationId)
          .maybeSingle();
        if (existingError) throw toRepositoryError(existingError);
        if (existing) {
          return { alreadyApplied: true, activation: mapActivation(existing) };
        }

        const { data, error } = await client
          .from('vendor_activations')
          .insert({
            vendor_id: actor.id,
            invitation_id: input.invitationId,
            order_id: input.orderId ?? null,
            plan: input.plan,
            basis: input.basis,
            discount_pct: input.discountPct,
            quota_bundle_id: input.quotaBundleId ?? null,
            points_used: input.pointsUsed,
            award_points: input.awardPoints,
            level_before: input.levelBefore ?? null,
            level_after: input.levelAfter ?? null,
          })
          .select('*')
          .maybeSingle();
        if (error) {
          if (error.code === '23505') {
            const { data: current } = await client
              .from('vendor_activations')
              .select('*')
              .eq('invitation_id', input.invitationId)
              .maybeSingle();
            return { alreadyApplied: true, activation: current ? mapActivation(current) : null };
          }
          throw toRepositoryError(error);
        }
        return { alreadyApplied: false, activation: data ? mapActivation(data) : null };
      },

      async getActivation(actor, invitationId) {
        const { data, error } = await client
          .from('vendor_activations')
          .select('*')
          .eq('invitation_id', invitationId)
          .eq('vendor_id', actor.id)
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        return data ? mapActivation(data) : null;
      },
    },

    adminActions: {
      async log(actor, input) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh menulis log.', 'forbidden');
        }
        const { error } = await client.from('admin_actions').insert({
          actor_id: actor.id,
          action: input.action,
          target: input.target,
          detail: input.detail ?? '',
        });
        if (error) throw toRepositoryError(error);
      },
      async list(actor, limit = 100) {
        if (actor.role !== 'super_admin') {
          throw new RepositoryError('Hanya admin yang boleh melihat log.', 'forbidden');
        }
        const { data, error } = await client
          .from('admin_actions')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limit);
        if (error) throw toRepositoryError(error);
        return (data ?? []).map((row) => {
          const item = row as {
            id: string;
            actor_id: string;
            action: string;
            target: string;
            detail: string | null;
            created_at: string;
          };
          return {
            id: String(item.id),
            actorId: String(item.actor_id),
            actorName: String(item.actor_id),
            action: String(item.action),
            target: String(item.target),
            detail: item.detail ?? '',
            createdAt: String(item.created_at),
          };
        });
      },
    },

    guestGroups: {
      async listGroups(_actor, invitationId) {
        const { data, error } = await client
          .from('guest_groups')
          .select('*')
          .eq('invitation_id', invitationId)
          .order('name', { ascending: true });
        if (error) throw toRepositoryError(error);
        return guestGroupRowSchema
          .array()
          .parse(data ?? [])
          .map(toGuestGroupDTO);
      },
      async createGroup(_actor, input) {
        const { data, error } = await client
          .from('guest_groups')
          .insert({
            invitation_id: input.invitationId,
            name: input.name,
            content_override: input.contentOverride ?? {},
          })
          .select('*')
          .maybeSingle();
        if (error) throw toRepositoryError(error);
        if (!data) throw new RepositoryError('Gagal membuat grup.', 'unknown');
        return toGuestGroupDTO(guestGroupRowSchema.parse(data));
      },
      async updateGroup(_actor, groupId, patch) {
        const update: Record<string, unknown> = {};
        if (patch.name !== undefined) update.name = patch.name;
        if (patch.contentOverride !== undefined) update.content_override = patch.contentOverride;
        const { data, error } = await client
          .from('guest_groups')
          .update(update)
          .eq('id', groupId)
          .select('id');
        if (error) throw toRepositoryError(error);
        return (data ?? []).length > 0;
      },
      async removeGroup(_actor, groupId) {
        const { data, error } = await client
          .from('guest_groups')
          .delete()
          .eq('id', groupId)
          .select('id');
        if (error) throw toRepositoryError(error);
        return (data ?? []).length > 0;
      },
    },

    wishes: {
      async listApprovedPage(invitationId, opts) {
        const limit = Math.min(Math.max(opts?.limit ?? 10, 1), 50);
        let query = client
          .from('wishes')
          .select('*')
          .eq('invitation_id', invitationId)
          .eq('is_approved', true)
          .order('created_at', { ascending: false })
          .limit(limit + 1);

        if (opts?.cursor) query = query.lt('created_at', opts.cursor);

        const { data, error } = await query;
        if (error) throw toRepositoryError(error);

        const rows = wishRowSchema.array().parse(data ?? []);
        const items = rows.slice(0, limit).map(toWishDTO);
        return {
          items,
          nextCursor: rows.length > limit ? (items.at(-1)?.createdAt ?? null) : null,
        };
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
        // Daftar kata terlarang hanya boleh dibaca admin; anon tidak punya
        // akses SELECT ke tabelnya. Filter utama ada di RPC submit_wish
        // (SECURITY DEFINER); di sini cukup cek bila daftar berhasil dibaca.
        let words: string[] = [];
        try {
          words = await listBlockedWords();
        } catch {
          words = [];
        }
        const blocked = findBlockedWord(input.name + ' ' + input.message, words);
        if (blocked) {
          throw new RepositoryError(
            'Ucapan mengandung kata yang tidak diperbolehkan.',
            'blocked_word',
          );
        }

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
