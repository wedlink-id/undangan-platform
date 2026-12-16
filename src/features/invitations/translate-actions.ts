'use server';

import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { getUserRepositories } from '@/lib/repositories/server';
import { canUseBilingual } from '@/lib/plans/gating';
import { rateLimit } from '@/lib/rate-limit';
import {
  TRANSLATION_DISABLED_MESSAGE,
  resolveTranslationProvider,
} from '@/lib/translation/provider';

export interface TranslateActionResult {
  status: 'ok' | 'disabled' | 'forbidden' | 'error';
  message?: string;
  /** Terjemahan per kunci field, urutan dan kunci sama dengan permintaan. */
  translations?: Record<string, string>;
}

const requestSchema = z.object({
  invitationId: z.string().uuid(),
  fields: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(40),
        text: z.string().trim().max(1000),
      }),
    )
    .max(80),
});

function translationEnv(): { TRANSLATE_PROVIDER?: string; TRANSLATE_API_KEY?: string } {
  return {
    TRANSLATE_PROVIDER: process.env.TRANSLATE_PROVIDER,
    TRANSLATE_API_KEY: process.env.TRANSLATE_API_KEY,
  };
}

/**
 * Terjemahkan field teks undangan ke Inggris (Fase 17).
 *
 * - Hanya mengembalikan teks; TIDAK menyimpan apa pun. Klien mengisi field EN
 *   di draf, pengguna masih bisa mengedit sebelum tersimpan.
 * - Gating paket `bilingual` (Eksklusif+) ditegakkan di sini, bukan hanya UI.
 * - Tanpa `TRANSLATE_PROVIDER`/kunci → `disabled`, tanpa panggilan keluar.
 */
export async function translateContentAction(input: unknown): Promise<TranslateActionResult> {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', message: 'Permintaan terjemahan tidak valid.' };

  const session = await requireSession();
  const limit = await rateLimit({
    key: `translate:${session.id}`,
    limit: 30,
    windowSec: 600,
  });
  if (!limit.success) {
    return { status: 'error', message: 'Terlalu banyak permintaan terjemahan. Coba lagi nanti.' };
  }
  const repos = await getUserRepositories();
  const actor = { id: session.id, role: session.role };
  const invitation = await repos.invitations.get(actor, parsed.data.invitationId);
  if (!invitation) return { status: 'forbidden', message: 'Undangan tidak ditemukan.' };

  const plan = await repos.plans.get(invitation.plan).catch(() => null);
  if (!plan || !canUseBilingual(plan.features)) {
    return {
      status: 'forbidden',
      message: 'Versi Inggris tersedia pada paket Eksklusif ke atas.',
    };
  }

  const provider = resolveTranslationProvider(translationEnv());
  if (!provider) return { status: 'disabled', message: TRANSLATION_DISABLED_MESSAGE };

  const fields = parsed.data.fields.filter((field) => field.text.trim() !== '');
  if (fields.length === 0) return { status: 'ok', translations: {} };

  try {
    const translated = await provider.translate(
      fields.map((field) => field.text),
      'en',
    );
    const translations: Record<string, string> = {};
    fields.forEach((field, index) => {
      translations[field.key] = translated[index] ?? field.text;
    });
    return { status: 'ok', translations };
  } catch {
    return {
      status: 'error',
      message: 'Layanan terjemahan gagal dihubungi. Isi bidang EN secara manual.',
    };
  }
}

/** Status adapter untuk UI (tanpa memanggil layanan). */
export async function translationStatusAction(): Promise<{
  enabled: boolean;
  provider: string | null;
  message?: string;
}> {
  const provider = resolveTranslationProvider(translationEnv());
  return provider
    ? { enabled: true, provider: provider.id }
    : { enabled: false, provider: null, message: TRANSLATION_DISABLED_MESSAGE };
}
