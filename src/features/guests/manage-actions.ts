'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { rateLimit } from '@/lib/rate-limit';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { RepositoryError } from '@/lib/repositories/types';
import { checkGuestLimit } from '@/lib/plans/limits';
import { makeGuestCode } from '@/lib/guests/code';
import { contentOverrideSchema } from '@/lib/zod-schemas/content';
import type { GuestDTO } from '@/types/dto';

export interface GuestActionResult {
  status: 'idle' | 'success' | 'error';
  message?: string;
  guest?: GuestDTO;
}

const phoneSchema = z
  .string()
  .trim()
  .max(20)
  .regex(/^[+0-9 -]*$/, 'Nomor telepon hanya angka, spasi, + atau -.')
  .optional();

const updateGuestSchema = z.object({
  invitationId: z.string().uuid(),
  guestId: z.string().uuid(),
  name: z.string().trim().min(1, 'Nama wajib diisi.').max(120),
  salutation: z.string().trim().max(40).optional(),
  phone: phoneSchema,
  groupId: z.string().uuid().nullable().optional(),
  paxLimit: z.coerce.number().int().min(1).max(20).optional(),
});

export async function updateGuestAction(
  _prevState: GuestActionResult,
  formData: FormData,
): Promise<GuestActionResult> {
  const session = await requireSession();
  if (
    !(await rateLimit({ key: `guest-manage:${session.id}`, limit: 300, windowSec: 600 })).success
  ) {
    return { status: 'error', message: 'Terlalu banyak perubahan data tamu. Coba lagi nanti.' };
  }
  const actor = { id: session.id, role: session.role };
  const parsed = updateGuestSchema.safeParse({
    invitationId: formData.get('invitationId'),
    guestId: formData.get('guestId'),
    name: formData.get('name'),
    salutation: formData.get('salutation') ?? undefined,
    phone: formData.get('phone') ?? undefined,
    groupId: formData.get('groupId') || null,
    paxLimit: formData.get('paxLimit') ?? undefined,
  });
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  }

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

  const guests = await repositories.guests.list(actor, invitation.id);
  const duplicate = guests.some(
    (guest) =>
      guest.id !== parsed.data.guestId &&
      guest.name.trim().toLowerCase() === parsed.data.name.trim().toLowerCase(),
  );
  if (duplicate) return { status: 'error', message: 'Nama tamu sudah ada.' };

  try {
    const updated = await repositories.guests.update(actor, parsed.data.guestId, {
      name: parsed.data.name,
      salutation: parsed.data.salutation ?? '',
      phone: parsed.data.phone ?? null,
      groupId: parsed.data.groupId ?? null,
      paxLimit: parsed.data.paxLimit ?? 2,
    });
    revalidatePath(`/configuration/${invitation.id}/guests`);
    return { status: 'success', message: 'Data tamu disimpan.', guest: updated };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Gagal menyimpan tamu.',
    };
  }
}

export async function deleteGuestAction(guestId: string): Promise<GuestActionResult> {
  const session = await requireSession();
  if (
    !(await rateLimit({ key: `guest-manage:${session.id}`, limit: 300, windowSec: 600 })).success
  ) {
    return { status: 'error', message: 'Terlalu banyak perubahan data tamu. Coba lagi nanti.' };
  }
  const actor = { id: session.id, role: session.role };
  const ok = await (await getUserRepositories()).guests.remove(actor, guestId);
  return ok
    ? { status: 'success', message: 'Tamu dihapus.' }
    : { status: 'error', message: 'Tamu tidak ditemukan.' };
}

const bulkSchema = z.object({
  invitationId: z.string().uuid(),
  ids: z.array(z.string().uuid()).min(1).max(1000),
  action: z.enum(['delete', 'group']),
  groupId: z.string().uuid().nullable().optional(),
});

export async function bulkGuestAction(input: unknown): Promise<GuestActionResult> {
  const session = await requireSession();
  if (
    !(await rateLimit({ key: `guest-manage:${session.id}`, limit: 300, windowSec: 600 })).success
  ) {
    return { status: 'error', message: 'Terlalu banyak perubahan data tamu. Coba lagi nanti.' };
  }
  const actor = { id: session.id, role: session.role };
  const parsed = bulkSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'Data aksi massal tidak valid.' };

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

  try {
    for (const id of parsed.data.ids) {
      if (parsed.data.action === 'delete') {
        await repositories.guests.remove(actor, id);
      } else {
        await repositories.guests.update(actor, id, { groupId: parsed.data.groupId ?? null });
      }
    }
    revalidatePath(`/configuration/${invitation.id}/guests`);
    return {
      status: 'success',
      message:
        parsed.data.action === 'delete'
          ? `${parsed.data.ids.length} tamu dihapus.`
          : `${parsed.data.ids.length} tamu dipindahkan grup.`,
    };
  } catch {
    return { status: 'error', message: 'Sebagian aksi gagal. Muat ulang halaman.' };
  }
}

const importSchema = z.object({
  invitationId: z.string().uuid('Undangan tidak valid.'),
  rows: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Nama wajib diisi.').max(120),
        salutation: z.string().trim().max(40).default(''),
        phone: z.string().trim().max(20).default(''),
        groupName: z.string().trim().max(60).default(''),
        paxLimit: z.coerce.number().int().min(1).max(20).default(2),
      }),
    )
    .min(1, 'Tidak ada baris valid untuk diimpor.')
    .max(1000, 'Maksimal 1000 baris per impor.'),
});

export interface ImportResult extends GuestActionResult {
  created?: number;
}

/** Impor tamu — batas paket & duplikat divalidasi ulang di server. */
export async function importGuestsAction(input: unknown): Promise<ImportResult> {
  const session = await requireSession();
  if (
    !(await rateLimit({ key: `guest-manage:${session.id}`, limit: 300, windowSec: 600 })).success
  ) {
    return { status: 'error', message: 'Terlalu banyak perubahan data tamu. Coba lagi nanti.' };
  }
  const actor = { id: session.id, role: session.role };
  const parsed = importSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Data impor tidak valid.',
    };
  }

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };
  const plan = await repositories.plans.get(invitation.plan);
  if (!plan) return { status: 'error', message: 'Paket undangan tidak dikenali.' };

  const existing = await repositories.guests.list(actor, invitation.id);
  const limit = checkGuestLimit(plan, existing.length, parsed.data.rows.length);
  if (!limit.ok) {
    return {
      status: 'error',
      message: `${limit.message} (${existing.length} tamu sudah ada, impor ${parsed.data.rows.length}).`,
    };
  }

  const existingNames = new Set(existing.map((guest) => guest.name.trim().toLowerCase()));
  const rows: typeof parsed.data.rows = [];
  for (const row of parsed.data.rows) {
    const key = row.name.trim().toLowerCase();
    if (existingNames.has(key)) {
      return { status: 'error', message: `Nama "${row.name}" sudah ada di daftar tamu.` };
    }
    existingNames.add(key);
    rows.push(row);
  }

  try {
    const groups = await repositories.guestGroups.listGroups(actor, invitation.id);
    const groupByName = new Map(groups.map((group) => [group.name.toLowerCase(), group.id]));
    const usedCodes = new Set(existing.map((guest) => guest.code));
    const useNameSlug = plan.features.groupVersions === true && invitation.plan === 'luxury';

    const inputs = [] as Array<{
      invitationId: string;
      name: string;
      salutation: string;
      phone: string | null;
      groupId: string | null;
      paxLimit: number;
      code: string;
    }>;

    for (const row of rows) {
      let groupId: string | null = null;
      if (row.groupName) {
        const key = row.groupName.toLowerCase();
        const found = groupByName.get(key);
        if (found) groupId = found;
        else {
          const created = await repositories.guestGroups.createGroup(actor, {
            invitationId: invitation.id,
            name: row.groupName,
          });
          groupByName.set(key, created.id);
          groupId = created.id;
        }
      }
      const code = makeGuestCode(row.name, { useNameSlug, taken: usedCodes });
      usedCodes.add(code);
      inputs.push({
        invitationId: invitation.id,
        name: row.name,
        salutation: row.salutation,
        phone: row.phone || null,
        groupId,
        paxLimit: row.paxLimit,
        code,
      });
    }

    const created = await repositories.guests.addMany(actor, inputs);
    revalidatePath(`/configuration/${invitation.id}/guests`);
    return {
      status: 'success',
      message: `${created.length} tamu diimpor.`,
      created: created.length,
    };
  } catch (error) {
    const message =
      error instanceof RepositoryError
        ? error.message
        : 'Gagal mengimpor tamu. Periksa kembali file Anda.';
    return { status: 'error', message };
  }
}

/* -------------------------------------------------------------------------- */
/* Grup tamu & versi isi per grup                                             */
/* -------------------------------------------------------------------------- */

const groupSchema = z.object({
  invitationId: z.string().uuid(),
  name: z.string().trim().min(1, 'Nama grup wajib diisi.').max(60),
});

export async function createGroupAction(
  _prevState: GuestActionResult,
  formData: FormData,
): Promise<GuestActionResult> {
  const session = await requireSession();
  if (
    !(await rateLimit({ key: `guest-manage:${session.id}`, limit: 300, windowSec: 600 })).success
  ) {
    return { status: 'error', message: 'Terlalu banyak perubahan data tamu. Coba lagi nanti.' };
  }
  const actor = { id: session.id, role: session.role };
  const parsed = groupSchema.safeParse({
    invitationId: formData.get('invitationId'),
    name: formData.get('name'),
  });
  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Data grup tidak valid.',
    };
  }

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

  try {
    await repositories.guestGroups.createGroup(actor, {
      invitationId: invitation.id,
      name: parsed.data.name,
    });
    revalidatePath(`/configuration/${invitation.id}/guests`);
    return { status: 'success', message: 'Grup dibuat.' };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof RepositoryError ? error.message : 'Gagal membuat grup.',
    };
  }
}

const overrideSchema = z.object({
  invitationId: z.string().uuid(),
  groupId: z.string().uuid(),
  name: z.string().trim().min(1).max(60).optional(),
  contentOverride: z.unknown(),
});

export async function saveGroupOverrideAction(input: unknown): Promise<GuestActionResult> {
  const session = await requireSession();
  if (
    !(await rateLimit({ key: `guest-manage:${session.id}`, limit: 300, windowSec: 600 })).success
  ) {
    return { status: 'error', message: 'Terlalu banyak perubahan data tamu. Coba lagi nanti.' };
  }
  const actor = { id: session.id, role: session.role };
  const parsed = overrideSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'Data grup tidak valid.' };

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

  // Versi per kelompok = fitur Luxury (docs/13). Ditegakkan di server, bukan UI.
  const plan = await repositories.plans.get(invitation.plan);
  if (plan?.features.groupVersions !== true) {
    return { status: 'error', message: 'Versi per kelompok tamu tersedia di paket Luxury.' };
  }

  const override = contentOverrideSchema.safeParse(parsed.data.contentOverride ?? {});
  if (!override.success) {
    return { status: 'error', message: 'Isi override tidak valid (periksa tanggal/jam/URL).' };
  }

  try {
    await repositories.guestGroups.updateGroup(actor, parsed.data.groupId, {
      name: parsed.data.name,
      contentOverride: parsed.data.contentOverride as Record<string, unknown>,
    });
    revalidateTag('public-invitation');
    revalidatePath(`/configuration/${invitation.id}/guests`);
    return { status: 'success', message: 'Versi grup disimpan.' };
  } catch {
    return { status: 'error', message: 'Gagal menyimpan versi grup.' };
  }
}

export async function deleteGroupAction(
  invitationId: string,
  groupId: string,
): Promise<GuestActionResult> {
  const session = await requireSession();
  if (
    !(await rateLimit({ key: `guest-manage:${session.id}`, limit: 300, windowSec: 600 })).success
  ) {
    return { status: 'error', message: 'Terlalu banyak perubahan data tamu. Coba lagi nanti.' };
  }
  const actor = { id: session.id, role: session.role };
  const invitation = await (await getUserRepositories()).invitations.get(actor, invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };
  const ok = await (await getUserRepositories()).guestGroups.removeGroup(actor, groupId);
  if (ok) revalidatePath(`/configuration/${invitation.id}/guests`);
  return ok
    ? { status: 'success', message: 'Grup dihapus.' }
    : { status: 'error', message: 'Grup tidak ditemukan.' };
}

/* -------------------------------------------------------------------------- */
/* Antrean kirim WhatsApp manual (Q2)                                         */
/* -------------------------------------------------------------------------- */

const waStatusSchema = z.object({
  invitationId: z.string().uuid(),
  guestIds: z.array(z.string().uuid()).min(1, 'Pilih minimal satu tamu.').max(1000),
  status: z.enum(['belum', 'terkirim', 'tidak_terkirim']),
});

export interface WaStatusActionResult extends GuestActionResult {
  updated?: number;
  skipped?: number;
}

/**
 * Tandai status kirim WhatsApp (tanpa gateway). Aturan "sekali kirim" ditegakkan
 * di server: tamu yang sudah `terkirim` tidak bisa ditandai `terkirim` lagi.
 * Untuk mengirim ulang, tandai `tidak_terkirim` (nomor salah) atau `belum`
 * (kembali ke antrean) lebih dulu.
 */
export async function setGuestWaStatusAction(input: unknown): Promise<WaStatusActionResult> {
  const session = await requireSession();
  if (
    !(await rateLimit({ key: `guest-manage:${session.id}`, limit: 300, windowSec: 600 })).success
  ) {
    return { status: 'error', message: 'Terlalu banyak perubahan data tamu. Coba lagi nanti.' };
  }
  const actor = { id: session.id, role: session.role };
  const parsed = waStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  }

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

  const guests = await repositories.guests.list(actor, invitation.id);
  const byId = new Map(guests.map((guest) => [guest.id, guest]));

  let updated = 0;
  let skipped = 0;
  for (const guestId of parsed.data.guestIds) {
    const guest = byId.get(guestId);
    if (!guest) {
      skipped += 1;
      continue;
    }
    if (parsed.data.status === 'terkirim' && guest.waStatus === 'terkirim') {
      skipped += 1;
      continue;
    }
    try {
      await repositories.guests.setWaStatus(actor, guestId, parsed.data.status);
      updated += 1;
    } catch {
      skipped += 1;
    }
  }

  revalidatePath(`/configuration/${invitation.id}/guests`);
  const skippedNote = skipped > 0 ? ` ${skipped} dilewati (sudah terkirim/tidak ditemukan).` : '';
  return {
    status: updated > 0 ? 'success' : 'error',
    message:
      parsed.data.status === 'terkirim'
        ? `${updated} tamu ditandai terkirim.${skippedNote}`
        : parsed.data.status === 'tidak_terkirim'
          ? `${updated} tamu ditandai tidak terkirim.${skippedNote}`
          : `${updated} tamu ditandai belum terkirim.${skippedNote}`,
    updated,
    skipped,
  };
}

/* -------------------------------------------------------------------------- */
/* Kode tamu                                                                  */
/* -------------------------------------------------------------------------- */

export async function regenerateCodesAction(input: {
  invitationId: string;
  guestIds?: string[];
}): Promise<GuestActionResult> {
  const session = await requireSession();
  if (
    !(await rateLimit({ key: `guest-manage:${session.id}`, limit: 300, windowSec: 600 })).success
  ) {
    return { status: 'error', message: 'Terlalu banyak perubahan data tamu. Coba lagi nanti.' };
  }
  const actor = { id: session.id, role: session.role };
  const parsed = z
    .object({
      invitationId: z.string().uuid(),
      guestIds: z.array(z.string().uuid()).max(1000).optional(),
    })
    .safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'Data tidak valid.' };

  const repositories = await getUserRepositories();
  const invitation = await repositories.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };
  const plan = await repositories.plans.get(invitation.plan);

  const useNameSlug = plan?.features.groupVersions === true && invitation.plan === 'luxury';
  const changed = await repositories.guests.regenerateCodes(actor, invitation.id, {
    guestIds: parsed.data.guestIds,
    useNameSlug,
  });
  revalidatePath(`/configuration/${invitation.id}/guests`);
  return {
    status: 'success',
    message: `${changed} kode tamu dibuat ulang${useNameSlug ? ' (slug nama)' : ''}.`,
  };
}
