import { PAYMENT_SETTINGS } from '@/lib/payments/pricing';

/**
 * Validasi berkas bukti transfer di server (jangan percaya mime dari klien
 * saja tetapi mime + ekstensi harus konsisten dan masuk whitelist).
 */

export type ProofExtension = 'jpg' | 'png' | 'pdf';

const MIME_EXTENSION: Record<string, ProofExtension> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'application/pdf': 'pdf',
};

export type ProofValidation =
  { ok: true; extension: ProofExtension; isImage: boolean } | { ok: false; message: string };

export function validateProofFile(input: {
  mime: string;
  size: number;
  filename?: string;
}): ProofValidation {
  const { mime, size, filename = '' } = input;

  if (!Number.isFinite(size) || size <= 0) {
    return { ok: false, message: 'Berkas bukti kosong atau tidak terbaca.' };
  }
  if (size > PAYMENT_SETTINGS.maxProofBytes) {
    return { ok: false, message: 'Ukuran bukti maksimal 5 MB.' };
  }

  const lowerName = filename.toLowerCase();
  if (/\.(svg|svgz|gif|html?|js|mjs|php|exe|sh|zip)$/.test(lowerName)) {
    return { ok: false, message: 'Format berkas tidak diizinkan (JPG/PNG/PDF).' };
  }

  const extension = MIME_EXTENSION[mime];
  if (!extension) {
    return { ok: false, message: 'Bukti transfer harus JPG, PNG, atau PDF.' };
  }

  if (lowerName && !lowerName.endsWith(`.${extension}`)) {
    return { ok: false, message: 'Ekstensi berkas tidak sesuai dengan jenisnya.' };
  }

  return { ok: true, extension, isImage: extension !== 'pdf' };
}

/** Key penyimpanan bukti: `proofs/<invitationId>/<orderId>/<uuid>.<ext>`. */
export function buildProofKey(
  invitationId: string,
  orderId: string,
  id: string,
  extension: ProofExtension,
): string {
  const safe = (value: string): string => value.replace(/[^a-zA-Z0-9-]/g, '');
  return `proofs/${safe(invitationId)}/${safe(orderId)}/${safe(id)}.${extension}`;
}
