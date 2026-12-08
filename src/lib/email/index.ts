import { formatRupiah } from '@/lib/payments/pricing';

/**
 * Email transaksional (Fase 14, docs/11 §2).
 * - Bila `RESEND_API_KEY` diisi, email dikirim lewat Resend REST API.
 * - Bila tidak, email dicatat di outbox lokal (bisa dibaca di test & log server)
 *   sehingga alur order tetap berjalan tanpa kunci rahasia.
 * Tidak ada alamat pengirim default yang mengaku domain orang lain: `RESEND_FROM`
 * wajib diisi saat kunci tersedia.
 */

export interface OutboundEmail {
  to: string;
  subject: string;
  text: string;
  sentAt: string;
  provider: 'resend' | 'outbox';
}

export interface SendEmailResult {
  provider: 'resend' | 'outbox';
  id: string | null;
  error: string | null;
}

const OUTBOX_LIMIT = 50;
const outbox: OutboundEmail[] = [];

/** Outbox lokal untuk inspeksi saat kunci Resend belum ada. */
export function getEmailOutbox(): OutboundEmail[] {
  return [...outbox];
}

export function resetEmailOutbox(): void {
  outbox.length = 0;
}

function fromAddress(): string {
  return process.env.RESEND_FROM?.trim() || '';
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  text: string;
}): Promise<SendEmailResult> {
  const to = input.to.trim();
  if (!to.includes('@')) {
    return { provider: 'outbox', id: null, error: 'Alamat email tidak valid.' };
  }

  const entry: OutboundEmail = {
    to,
    subject: input.subject,
    text: input.text,
    sentAt: new Date().toISOString(),
    provider: 'outbox',
  };

  const apiKey = process.env.RESEND_API_KEY?.trim() ?? '';
  const from = fromAddress();
  if (!apiKey || !from) {
    outbox.unshift(entry);
    if (outbox.length > OUTBOX_LIMIT) outbox.length = OUTBOX_LIMIT;
    return {
      provider: 'outbox',
      id: null,
      error: apiKey ? 'RESEND_FROM belum diisi.' : null,
    };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: input.subject,
        text: input.text,
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      outbox.unshift({ ...entry, provider: 'outbox' });
      return {
        provider: 'outbox',
        id: null,
        error: `Resend menolak (${response.status}): ${detail.slice(0, 160)}`,
      };
    }

    const payload = (await response.json().catch(() => null)) as { id?: string } | null;
    outbox.unshift({ ...entry, provider: 'resend' });
    if (outbox.length > OUTBOX_LIMIT) outbox.length = OUTBOX_LIMIT;
    return { provider: 'resend', id: payload?.id ?? null, error: null };
  } catch (error) {
    outbox.unshift(entry);
    return {
      provider: 'outbox',
      id: null,
      error: error instanceof Error ? error.message : 'Gagal menghubungi Resend.',
    };
  }
}

export interface OrderDecisionEmailInput {
  to: string;
  name: string;
  invitationSlug: string;
  tier: string;
  amount: number;
  decision: 'approved' | 'rejected';
  appUrl: string;
  note?: string | null;
}

/** Email notifikasi keputusan order (disetujui / ditolak). */
export async function sendOrderDecisionEmail(
  input: OrderDecisionEmailInput,
): Promise<SendEmailResult> {
  const link = `${input.appUrl.replace(/\/$/, '')}/${input.invitationSlug}`;
  const subject =
    input.decision === 'approved'
      ? `Undangan /${input.invitationSlug} sudah aktif`
      : `Pembayaran undangan /${input.invitationSlug} perlu diperiksa ulang`;

  const text =
    input.decision === 'approved'
      ? [
          `Halo ${input.name},`,
          '',
          `Pembayaran paket ${input.tier} sebesar ${formatRupiah(input.amount)} sudah kami terima.`,
          `Undangan Anda sekarang aktif: ${link}`,
          '',
          'Anda bisa terus mengubah isi undangan tanpa mengubah tautan yang sudah dibagikan.',
          '',
          'Salam, Tim Undangan Digital',
        ].join('\n')
      : [
          `Halo ${input.name},`,
          '',
          `Kami belum bisa menyetujui bukti pembayaran paket ${input.tier} sebesar ${formatRupiah(input.amount)}.`,
          input.note ? `Catatan admin: ${input.note}` : '',
          'Silakan unggah bukti pembayaran baru dari halaman pesanan undangan Anda.',
          `Undangan: ${link}`,
          '',
          'Salam, Tim Undangan Digital',
        ]
          .filter((line) => line !== '')
          .join('\n');

  return sendEmail({ to: input.to, subject, text });
}
