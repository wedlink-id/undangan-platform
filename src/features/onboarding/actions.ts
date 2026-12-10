'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createMagicLink, magicLinkUrl } from '@/lib/auth/magic-link';
import { createPasswordlessUser, findUserByEmail } from '@/lib/auth/mock-store';
import { setSessionCookie } from '@/lib/auth/session';
import { createPasswordlessSupabaseUser, createRecoveryLink } from '@/lib/auth/admin-user';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/env';
import { buildDefaultContent } from '@/lib/content/defaults';
import { sendEmail } from '@/lib/email';

import { slugify } from '@/lib/utils';
import { getAdminRepositories } from '@/lib/repositories/server';
import { getClientIp, isHoneypotFilled, rateLimitPair } from '@/lib/rate-limit';
import { draftSlug, firstFreeSlug, splitCoupleName } from '@/features/onboarding/logic';
import { validateSlug } from '@/lib/slug/blocklist';
import { getThemeManifest } from '@/themes/_core/registry';
import { TURNSTILE_FIELD, isTurnstileEnabled, verifyTurnstile } from '@/lib/captcha/turnstile';
import { parseOptionsParam, resolveThemeOptions } from '@/themes/_core/options';

/**
 * Onboarding tanpa kata sandi (Fase 25B, docs/21 §3).
 *
 * Alur: nama pasangan + email → akun tanpa kata sandi → undangan trial dengan
 * tema & opsi demo terpilih → sesi cookie langsung aktif → magic link dikirim
 * lewat email untuk pemulihan.
 *
 * Asumsi yang diambil (lihat docs/PROGRESS.md Fase 25B):
 * - Captcha belum dipasang (butuh akun pihak ketiga). Penggantinya: honeypot +
 *   rate limit per IP dan per email. Ini harus diganti sebelum rilis publik.
 * - Email yang sudah terdaftar TIDAK membuat sesi baru; tautan masuk dikirim ke
 *   pemilik email tersebut dan pesan ke pengunjung dibuat netral.
 */

export interface OnboardingState {
  status: 'idle' | 'error' | 'sent';
  message?: string;
  fieldErrors?: Record<string, string>;
}

const schema = z.object({
  themeSlug: z.string().trim().min(1, 'Tema tidak dikenal.'),
  coupleName: z
    .string()
    .trim()
    .min(2, 'Tulis nama kalian, mis. "Laras & Bima".')
    .max(80, 'Nama terlalu panjang.'),
  email: z.string().trim().toLowerCase().email('Format email tidak valid.'),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal tidak valid.')
    .optional()
    .or(z.literal('')),
});

export async function startOnboardingAction(
  _prevState: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  // Honeypot: field tersembunyi harus tetap kosong (bot mengisinya).
  if (isHoneypotFilled(formData)) {
    return { status: 'error', message: 'Permintaan ditolak.' };
  }

  const parsed = schema.safeParse({
    themeSlug: formData.get('themeSlug'),
    coupleName: formData.get('coupleName'),
    email: formData.get('email'),
    date: formData.get('date') ?? '',
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { status: 'error', message: 'Periksa kembali isian Anda.', fieldErrors };
  }

  const { themeSlug, coupleName, email } = parsed.data;
  const date = parsed.data.date ?? '';

  // Rate limit per IP dan per email sebelum menyentuh repository/email.
  const ip = await getClientIp();

  // Captcha hanya aktif bila kedua kunci Turnstile diisi. Tanpa captcha,
  // honeypot + rate limit di bawah tetap menjadi penjaga utama.
  if (isTurnstileEnabled()) {
    const verdict = await verifyTurnstile(formData.get(TURNSTILE_FIELD)?.toString(), ip);
    if (!verdict.ok) {
      return {
        status: 'error',
        message: 'Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi.',
      };
    }
  }

  const limited = await rateLimitPair({ scope: 'signup', ip, code: email });
  if (!limited.success) {
    return {
      status: 'error',
      message: 'Terlalu banyak pendaftaran dari jaringan ini. Coba lagi beberapa menit lagi.',
    };
  }

  const repositories = await getAdminRepositories();
  const theme = await repositories.themes.get(themeSlug);
  if (!theme || !theme.isPublished) {
    return {
      status: 'error',
      message: 'Tema tidak tersedia.',
      fieldErrors: { themeSlug: 'Tema tidak tersedia.' },
    };
  }

  /**
   * Akun tanpa kata sandi.
   *
   * Supabase: dibuat lewat Admin API (service role, server saja), lalu sesi
   * dibuat dengan kata sandi acak sekali pakai yang langsung dibuang.
   * Mock (dev/test): store in-memory seperti sebelumnya.
   */
  const provision = await provisionPasswordlessAccount({ email, fullName: coupleName });

  if (provision.existed) {
    // Jangan pernah memberi sesi untuk email yang bukan milik pengunjung.
    // Kirim tautan masuk ke pemilik sahnya, lalu tampilkan pesan netral.
    if (isSupabaseConfigured) {
      const actionLink = await createRecoveryLink({ email, next: '/configuration' }).catch(
        () => null,
      );
      if (actionLink) {
        await sendEmail({
          to: email,
          subject: 'Tautan masuk ke undangan Anda',
          text: `Buka tautan ini untuk masuk: ${actionLink}`,
        }).catch(() => undefined);
      }
    } else {
      const existing = findUserByEmail(email);
      if (existing) {
        const link = createMagicLink({ userId: existing.id, email });
        await sendEmail({
          to: email,
          subject: 'Tautan masuk ke undangan Anda',
          text: `Buka tautan ini untuk masuk (berlaku 15 menit): ${magicLinkUrl(link.token)}`,
        }).catch(() => undefined);
      }
    }
    return {
      status: 'sent',
      message:
        'Kami mengirim tautan masuk ke email tersebut. Buka tautan itu untuk melanjutkan, lalu buat undangan dari tema yang tadi dipilih.',
    };
  }

  if (!provision.userId) {
    return { status: 'error', message: 'Pendaftaran gagal. Coba lagi.' };
  }

  const { brideName, groomName } = splitCoupleName(coupleName);
  const userId = provision.userId;
  const role = 'client' as const;

  await repositories.profiles
    .ensureProfile({
      id: userId,
      fullName: coupleName,
      email,
      role,
      resellerId: null,
    })
    .catch(() => undefined);

  // Slug dari nama pasangan; kalau bentrok, tambah angka.
  const base = draftSlug(coupleName) || slugify(coupleName);
  const slug = firstFreeSlug(base, (candidate) => {
    // `validateSlug` menolak kata terlarang/format salah → anggap "dipakai".
    return Boolean(validateSlug(candidate));
  });

  let slugFinal = slug;
  if (!slugFinal) {
    return {
      status: 'error',
      message: 'Nama ini tidak bisa dijadikan alamat undangan. Coba variasi lain.',
    };
  }
  // Cek ketersediaan sebenarnya di repository (async), ulangi bila perlu.
  for (let attempt = 0; attempt < 5; attempt += 1) {
    if (await repositories.invitations.isSlugAvailable(slugFinal)) break;
    const next = await nextAvailableSlug(slugFinal, (candidate) =>
      repositories.invitations.isSlugAvailable(candidate),
    );
    if (!next) {
      return {
        status: 'error',
        message: 'Terlalu banyak undangan dengan nama mirip. Hubungi kami.',
      };
    }
    slugFinal = next;
  }

  try {
    const invitation = await repositories.invitations.create(
      { id: userId, role },
      {
        slug: slugFinal,
        themeSlug,
        plan: theme.tier,
        lang: 'id',
        ownerId: userId,
        content: buildDefaultContent({ brideName, groomName, date }),
      },
    );

    // Kirim tautan masuk/atur kata sandi ke pemilik email.
    if (isSupabaseConfigured) {
      const actionLink = await createRecoveryLink({ email, next: '/configuration' }).catch(
        () => null,
      );
      if (actionLink) {
        await sendEmail({
          to: email,
          subject: 'Undangan Anda siap — tautan masuk',
          text: [
            'Undangan trial Anda sudah dibuat.',
            `Buka tautan ini untuk masuk dan membuat kata sandi: ${actionLink}`,
          ].join('\n\n'),
        }).catch(() => undefined);
      }
    } else {
      const link = createMagicLink({ userId, email, purpose: 'set-password' });
      await sendEmail({
        to: email,
        subject: 'Undangan Anda siap — tautan masuk',
        text: [
          'Undangan trial Anda sudah dibuat.',
          `Masuk dan buat kata sandi lewat tautan ini (berlaku 15 menit): ${magicLinkUrl(link.token)}`,
        ].join('\n\n'),
      }).catch(() => undefined);
    }

    // Opsi "Atur tampilan" ikut tersimpan (Fase 25C). Divalidasi terhadap
    // manifest tema, jadi kunci asing dari tema lain tidak pernah masuk.
    const manifest = getThemeManifest(themeSlug);
    const optionsParam = formData.get('opsi')?.toString() ?? '';
    if (manifest.options && manifest.options.length > 0) {
      const options = resolveThemeOptions(manifest.options, parseOptionsParam(optionsParam));
      await repositories.invitations
        .updateDesign({ id: userId, role }, invitation.id, { options })
        .catch(() => undefined);
    }

    // Aktifkan sesi.
    if (isSupabaseConfigured && provision.password) {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signInWithPassword({ email, password: provision.password });
    } else {
      await setSessionCookie(userId);
    }
    redirect(`/configuration/${invitation.id}`);
  } catch (error) {
    if (isRedirect(error)) throw error;
    return { status: 'error', message: 'Undangan gagal dibuat. Coba lagi sebentar.' };
  }
}

interface ProvisionResult {
  existed: boolean;
  userId: string | null;
  /** Kata sandi acak sekali pakai, hanya ada di jalur Supabase. */
  password: string | null;
}

/**
 * Sediakan akun tanpa kata sandi yang diketahui pengguna.
 *
 * - Supabase: Admin API (service role, server saja) membuat user terverifikasi,
 *   lalu kata sandi acak sekali pakai dipakai untuk membuat sesi.
 * - Mock (dev/test): store in-memory seperti sebelumnya.
 */
async function provisionPasswordlessAccount(input: {
  email: string;
  fullName: string;
}): Promise<ProvisionResult> {
  if (isSupabaseConfigured) {
    const created = await createPasswordlessSupabaseUser(input);
    if (created.existed) {
      return { existed: true, userId: null, password: null };
    }
    return { existed: false, userId: created.id, password: created.password };
  }

  const created = createPasswordlessUser({ email: input.email, fullName: input.fullName });
  if (!created.ok) {
    return { existed: true, userId: null, password: null };
  }
  return { existed: false, userId: created.user.id, password: null };
}

/** Next.js menandai redirect dengan `digest` khusus; jangan ditelan catch. */
function isRedirect(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'digest' in error &&
    typeof (error as { digest?: unknown }).digest === 'string' &&
    (error as { digest: string }).digest.startsWith('NEXT_REDIRECT')
  );
}

async function nextAvailableSlug(
  current: string,
  isAvailable: (candidate: string) => Promise<boolean>,
): Promise<string | null> {
  const match = /^(.*?)(?:-(\d+))?$/.exec(current);
  const root = match?.[1] ?? current;
  const start = Number(match?.[2] ?? 1);
  for (let index = start + 1; index <= start + 20; index += 1) {
    const candidate = `${root}-${index}`.slice(0, 48);
    if (validateSlug(candidate)) continue;
    if (await isAvailable(candidate)) return candidate;
  }
  return null;
}
