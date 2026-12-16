'use server';

import { revalidatePath } from 'next/cache';
import { rateLimit } from '@/lib/rate-limit';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { getAdminRepositories, getUserRepositories } from '@/lib/repositories/server';
import { RepositoryError } from '@/lib/repositories/types';
import { env } from '@/lib/env';
import {
  DOMAIN_DISABLED_MESSAGE,
  resolveDomainProvider,
  type DomainEnv,
} from '@/lib/domains/provider';
import { platformHostsFrom, validateDomain } from '@/lib/domains/validate';

export interface DomainActionResult {
  status: 'saved' | 'checked' | 'removed' | 'disabled' | 'error';
  message?: string;
  domain?: string | null;
  domainStatus?: string;
}

const addSchema = z.object({
  invitationId: z.string().uuid(),
  domain: z.string().trim().min(3).max(253),
});

const idSchema = z.object({ invitationId: z.string().uuid() });

function domainEnv(): DomainEnv {
  return {
    VERCEL_API_TOKEN: process.env.VERCEL_API_TOKEN,
    VERCEL_PROJECT_ID: process.env.VERCEL_PROJECT_ID,
    DOMAIN_PROVIDER: process.env.DOMAIN_PROVIDER,
  };
}

function platformHosts(): string[] {
  return platformHostsFrom(env.NEXT_PUBLIC_APP_URL, (process.env.APP_ALT_HOSTS ?? '').split(','));
}

/**
 * Daftarkan domain kustom (Fase 18).
 *
 * Urutan pemeriksaan (semua di server): sesi → kepemilikan undangan → gating
 * paket (`customDomain`, Premium berbayar & Luxury) → validasi domain ketat →
 * adapter domain (nonaktif tanpa kredensial) → simpan status `pending`.
 */
export async function addDomainAction(input: unknown): Promise<DomainActionResult> {
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'Data domain tidak valid.' };

  const session = await requireSession();
  if (!(await rateLimit({ key: `domain:${session.id}`, limit: 30, windowSec: 600 })).success) {
    return { status: 'error', message: 'Terlalu banyak permintaan domain. Coba lagi nanti.' };
  }
  const repos = await getUserRepositories();
  const actor = { id: session.id, role: session.role };
  const invitation = await repos.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };

  const plan = await repos.plans.get(invitation.plan).catch(() => null);
  if (!plan?.features.customDomain) {
    return {
      status: 'error',
      message: 'Domain sendiri tersedia pada paket Premium (add-on berbayar) dan Luxury.',
    };
  }
  if (invitation.status !== 'active') {
    return {
      status: 'error',
      message: 'Aktifkan undangan dulu sebelum memasang domain sendiri.',
    };
  }

  const validation = validateDomain(parsed.data.domain, { platformHosts: platformHosts() });
  if (!validation.ok) return { status: 'error', message: validation.message };

  const provider = resolveDomainProvider(domainEnv());
  if (!provider) return { status: 'disabled', message: DOMAIN_DISABLED_MESSAGE };

  try {
    const result = await provider.add(validation.host);
    await (
      await getAdminRepositories()
    ).invitations.setDomain(actor, invitation.id, {
      host: validation.host,
      status: result.status === 'failed' ? 'failed' : 'pending',
      error: result.error ?? null,
    });
    revalidatePath(`/configuration/${invitation.id}`);
    return {
      status: 'saved',
      domain: validation.host,
      domainStatus: result.status === 'failed' ? 'failed' : 'pending',
      message:
        result.status === 'failed'
          ? (result.error ?? 'Penyedia menolak domain ini.')
          : 'Domain didaftarkan. Arahkan DNS sesuai instruksi, lalu tekan Cek ulang.',
    };
  } catch (error) {
    if (error instanceof RepositoryError && error.code === 'duplicate') {
      return { status: 'error', message: 'Domain itu sudah dipakai undangan lain.' };
    }
    return { status: 'error', message: 'Gagal menyimpan domain. Coba lagi.' };
  }
}

/** Cek ulang status DNS/SSL domain yang sudah terpasang. */
export async function checkDomainAction(input: unknown): Promise<DomainActionResult> {
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'Data tidak valid.' };

  const session = await requireSession();
  if (!(await rateLimit({ key: `domain:${session.id}`, limit: 30, windowSec: 600 })).success) {
    return { status: 'error', message: 'Terlalu banyak permintaan domain. Coba lagi nanti.' };
  }
  const repos = await getUserRepositories();
  const actor = { id: session.id, role: session.role };
  const invitation = await repos.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };
  if (!invitation.customDomain) {
    return { status: 'error', message: 'Belum ada domain yang dipasang.' };
  }

  const provider = resolveDomainProvider(domainEnv());
  if (!provider) return { status: 'disabled', message: DOMAIN_DISABLED_MESSAGE };

  try {
    const result = await provider.check(invitation.customDomain);
    await (
      await getAdminRepositories()
    ).invitations.setDomain(actor, invitation.id, {
      host: invitation.customDomain,
      status: result.status,
      error: result.error ?? null,
    });
    revalidatePath(`/configuration/${invitation.id}`);
    return {
      status: 'checked',
      domain: invitation.customDomain,
      domainStatus: result.status,
      message:
        result.status === 'active'
          ? 'Domain aktif dan SSL sudah terbit.'
          : result.status === 'verified'
            ? 'DNS sudah benar. SSL sedang diterbitkan.'
            : result.status === 'failed'
              ? (result.error ?? 'Verifikasi gagal. Periksa catatan DNS Anda.')
              : 'DNS belum mengarah ke server kami. Perubahan DNS bisa butuh sampai 24 jam.',
    };
  } catch {
    return { status: 'error', message: 'Gagal memeriksa domain. Coba lagi nanti.' };
  }
}

/** Lepas domain dari undangan (dan dari proyek penyedia bila aktif). */
export async function removeDomainAction(input: unknown): Promise<DomainActionResult> {
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'Data tidak valid.' };

  const session = await requireSession();
  if (!(await rateLimit({ key: `domain:${session.id}`, limit: 30, windowSec: 600 })).success) {
    return { status: 'error', message: 'Terlalu banyak permintaan domain. Coba lagi nanti.' };
  }
  const repos = await getUserRepositories();
  const actor = { id: session.id, role: session.role };
  const invitation = await repos.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'error', message: 'Undangan tidak ditemukan.' };
  if (!invitation.customDomain) {
    return { status: 'removed', domain: null, domainStatus: 'none' };
  }

  const provider = resolveDomainProvider(domainEnv());
  if (provider) {
    // Melepas domain bukan operasi kritis: kegagalan penyedia tidak menghalangi.
    await provider.remove(invitation.customDomain).catch(() => undefined);
  }

  try {
    await (
      await getAdminRepositories()
    ).invitations.setDomain(actor, invitation.id, { host: null, status: 'none' });
    revalidatePath(`/configuration/${invitation.id}`);
    return {
      status: 'removed',
      domain: null,
      domainStatus: 'none',
      message:
        'Domain dilepas. Undangan tetap bisa dibuka lewat domain utama, dan domain lama tidak lagi menampilkannya.',
    };
  } catch {
    return { status: 'error', message: 'Gagal melepas domain. Coba lagi.' };
  }
}
