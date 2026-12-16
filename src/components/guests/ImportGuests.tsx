'use client';

import { useState } from 'react';
import Papa from 'papaparse';
import { importGuestsAction } from '@/features/guests/manage-actions';
import { guestQuotaLabel } from '@/lib/plans/quota-label';
import { buildImportPreview, type ImportPreview } from '@/lib/guests/import';
import { Alert, Card } from '@/components/ui/card';
import type { GuestDTO, InvitationDTO, PlanRecord } from '@/types/dto';

const TEMPLATE_CSV =
  'nama,sapaan,telepon,grup,jumlah\nBapak Budi Santoso,Bapak,08123456789,Keluarga,2\n';

export function ImportGuests({
  invitation,
  plan,
  existing,
  onDone,
}: {
  invitation: InvitationDTO;
  plan: PlanRecord;
  existing: GuestDTO[];
  onDone: () => void;
}) {
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [fileName, setFileName] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const handleFile = async (file: File): Promise<void> => {
    setParseError(null);
    setPreview(null);
    setMessage(null);
    setFileName(file.name);
    try {
      const lower = file.name.toLowerCase();
      let rows: Array<Record<string, unknown>> = [];

      if (lower.endsWith('.csv')) {
        const text = await file.text();
        const parsed = Papa.parse<Record<string, unknown>>(text, {
          header: true,
          skipEmptyLines: true,
          transformHeader: (header) => header.trim().toLowerCase(),
        });
        rows = parsed.data;
      } else if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        const XLSX = await import('xlsx');
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0] ?? ''];
        if (!sheet) throw new Error('Sheet pertama tidak ditemukan.');
        const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
        rows = json.map((row) => {
          const normalized: Record<string, unknown> = {};
          for (const [key, value] of Object.entries(row)) {
            normalized[key.trim().toLowerCase()] = value;
          }
          return normalized;
        });
      } else {
        throw new Error('Format harus CSV, XLSX, atau XLS.');
      }

      if (rows.length === 0) throw new Error('File tidak berisi data.');
      if (rows.length > 1000) throw new Error('Maksimal 1000 baris per impor.');
      setPreview(buildImportPreview(rows, existing));
    } catch (error) {
      setParseError(error instanceof Error ? error.message : 'Gagal membaca berkas.');
    }
  };

  const confirmImport = async (): Promise<void> => {
    if (!preview || preview.valid.length === 0) return;
    setBusy(true);
    setMessage(null);
    const result = await importGuestsAction({ invitationId: invitation.id, rows: preview.valid });
    setBusy(false);
    setMessage(result.message ?? null);
    if (result.status === 'success') {
      setPreview(null);
      onDone();
    }
  };

  return (
    <Card className="space-y-3" data-testid="import-panel">
      <div>
        <h2 className="text-sm font-semibold">Impor tamu (CSV / XLSX)</h2>
        <p className="text-muted text-xs">
          Kolom: nama, sapaan, telepon, grup, jumlah. Duplikat & baris tidak valid tidak akan
          diimpor. Kuota paket {guestQuotaLabel(plan.guestLimit)} (saat ini {existing.length} tamu).
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-black/10 bg-white px-3 text-xs font-semibold">
          Pilih berkas
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            data-testid="import-file"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            const blob = new Blob([TEMPLATE_CSV], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = 'template-tamu.csv';
            anchor.click();
            URL.revokeObjectURL(url);
          }}
          className="text-muted text-xs underline underline-offset-4"
        >
          Unduh template CSV
        </button>
        {fileName ? <span className="text-muted text-[0.7rem]">{fileName}</span> : null}
      </div>

      {parseError ? (
        <Alert tone="error" className="text-xs">
          {parseError}
        </Alert>
      ) : null}
      {message ? (
        <div data-testid="import-message">
          <Alert tone={message.includes('diimpor') ? 'success' : 'error'} className="text-xs">
            {message}
          </Alert>
        </div>
      ) : null}

      {preview ? (
        <div className="space-y-2" data-testid="import-preview">
          <p className="text-xs font-semibold">
            Pratinjau: {preview.valid.length} siap diimpor · {preview.invalid.length} tidak valid ·{' '}
            {preview.duplicates.length} duplikat (dari {preview.total} baris)
          </p>

          {preview.invalid.length + preview.duplicates.length > 0 ? (
            <ul className="max-h-32 space-y-1 overflow-auto rounded-xl bg-amber-50 p-2 text-[0.68rem] text-amber-800">
              {[...preview.invalid, ...preview.duplicates].slice(0, 20).map((issue) => (
                <li key={`${issue.row}-${issue.name}`}>
                  Baris {issue.row}: {issue.name || '(tanpa nama)'} — {issue.message}
                </li>
              ))}
            </ul>
          ) : null}

          {preview.valid.length > 0 ? (
            <div className="max-h-52 overflow-auto rounded-xl border border-black/5">
              <table className="w-full text-left text-[0.68rem]">
                <thead className="bg-black/[0.03]">
                  <tr>
                    <th className="px-2 py-1">Nama</th>
                    <th className="px-2 py-1">Sapaan</th>
                    <th className="px-2 py-1">Telepon</th>
                    <th className="px-2 py-1">Grup</th>
                    <th className="px-2 py-1">Pax</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.valid.slice(0, 100).map((row, index) => (
                    <tr key={`${row.name}-${index}`} className="border-t border-black/5">
                      <td className="px-2 py-1">{row.name}</td>
                      <td className="px-2 py-1">{row.salutation || '—'}</td>
                      <td className="px-2 py-1">{row.phone || '—'}</td>
                      <td className="px-2 py-1">{row.groupName || '—'}</td>
                      <td className="px-2 py-1">{row.paxLimit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.valid.length > 100 ? (
                <p className="text-muted px-2 py-1 text-[0.65rem]">
                  … dan {preview.valid.length - 100} baris lainnya.
                </p>
              ) : null}
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => void confirmImport()}
            disabled={busy || preview.valid.length === 0}
            data-testid="confirm-import"
            className="inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-4 text-xs font-semibold text-white disabled:opacity-50"
          >
            {busy ? 'Mengimpor…' : `Impor ${preview.valid.length} tamu`}
          </button>
        </div>
      ) : null}
    </Card>
  );
}
