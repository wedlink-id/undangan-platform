import { isValidPhone, normalizePhone } from '@/lib/guests/phone';

/** Kolom impor (docs/05): nama, sapaan, telepon, grup, jumlah. */
export interface ImportGuestRow {
  name: string;
  salutation: string;
  phone: string;
  groupName: string;
  paxLimit: number;
}

export interface ImportIssue {
  row: number;
  name: string;
  message: string;
}

export interface ImportPreview {
  total: number;
  valid: ImportGuestRow[];
  invalid: ImportIssue[];
  duplicates: ImportIssue[];
}

export const IMPORT_HEADERS: Record<keyof ImportGuestRow, string[]> = {
  name: ['nama', 'name', 'tamu', 'guest'],
  salutation: ['sapaan', 'salutation', 'panggilan', 'title'],
  phone: ['telepon', 'phone', 'hp', 'whatsapp', 'wa', 'no hp', 'nomor'],
  groupName: ['grup', 'group', 'kelompok', 'kategori'],
  paxLimit: ['jumlah', 'pax', 'jumlah tamu', 'jml', 'qty'],
};

function pick(row: Record<string, unknown>, key: keyof ImportGuestRow): string {
  const aliases = IMPORT_HEADERS[key];
  for (const [header, value] of Object.entries(row)) {
    if (aliases.includes(header.trim().toLowerCase())) {
      return String(value ?? '').trim();
    }
  }
  return '';
}

export function normalizeImportRow(raw: Record<string, unknown>): ImportGuestRow {
  const paxRaw = pick(raw, 'paxLimit');
  const pax = Number.parseInt(paxRaw, 10);
  return {
    name: pick(raw, 'name'),
    salutation: pick(raw, 'salutation'),
    phone: normalizePhone(pick(raw, 'phone')),
    groupName: pick(raw, 'groupName'),
    paxLimit: Number.isFinite(pax) && pax > 0 ? pax : 2,
  };
}

/**
 * Validasi + deteksi duplikat (dalam file & terhadap tamu yang sudah ada).
 * Hasil `valid` siap dikirim ke server action (yang memvalidasi ulang).
 */
export function buildImportPreview(
  rows: ReadonlyArray<Record<string, unknown>>,
  existing: ReadonlyArray<{ name: string }>,
): ImportPreview {
  const seen = new Set(existing.map((guest) => guest.name.trim().toLowerCase()));
  const valid: ImportGuestRow[] = [];
  const invalid: ImportIssue[] = [];
  const duplicates: ImportIssue[] = [];

  rows.forEach((raw, index) => {
    const row = normalizeImportRow(raw);
    const rowNumber = index + 2; // baris 1 = header (untuk pesan ke pengguna)

    if (!row.name) {
      invalid.push({ row: rowNumber, name: '', message: 'Nama kosong.' });
      return;
    }
    if (row.name.length > 120) {
      invalid.push({ row: rowNumber, name: row.name, message: 'Nama lebih dari 120 karakter.' });
      return;
    }
    if (row.phone && !isValidPhone(row.phone)) {
      invalid.push({ row: rowNumber, name: row.name, message: 'Nomor telepon tidak valid.' });
      return;
    }
    if (row.paxLimit < 1 || row.paxLimit > 20) {
      invalid.push({ row: rowNumber, name: row.name, message: 'Jumlah tamu harus 1–20.' });
      return;
    }

    const key = row.name.toLowerCase();
    if (seen.has(key)) {
      duplicates.push({
        row: rowNumber,
        name: row.name,
        message: 'Nama sudah ada / ganda di file.',
      });
      return;
    }
    seen.add(key);
    valid.push(row);
  });

  return { total: rows.length, valid, invalid, duplicates };
}
