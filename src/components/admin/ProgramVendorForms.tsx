'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  adminAdjustPointsAction,
  adminIssueBundleAction,
  adminSaveLevelsAction,
  adminSaveRewardTiersAction,
} from '@/features/vendor/admin-program-actions';
import type { VendorLevelDTO, VendorRewardTierDTO } from '@/types/dto';

const input = 'min-h-11 w-full rounded-lg border border-black/10 bg-white px-2 text-[0.72rem]';
const cell = 'rounded-lg border border-black/[0.06] bg-black/[0.02] p-2 text-[0.72rem]';

/** Form admin untuk level, diskon, dan tier reward (Fase 19). */
export function ProgramConfigForms({
  levels,
  tiers,
}: {
  levels: VendorLevelDTO[];
  tiers: VendorRewardTierDTO[];
}) {
  const router = useRouter();
  const [levelRows, setLevelRows] = useState(levels);
  const [tierRows, setTierRows] = useState(tiers);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<'levels' | 'tiers' | null>(null);

  const saveLevels = async (): Promise<void> => {
    setBusy('levels');
    const result = await adminSaveLevelsAction({ rows: levelRows });
    setMessage(result.message);
    setBusy(null);
    if (result.status === 'ok') router.refresh();
  };

  const saveTiers = async (): Promise<void> => {
    setBusy('tiers');
    const result = await adminSaveRewardTiersAction({ rows: tierRows });
    setMessage(result.message);
    setBusy(null);
    if (result.status === 'ok') router.refresh();
  };

  return (
    <div className="space-y-3">
      <section className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Level & diskon modal</h2>
        <p className="text-muted mt-1 text-[0.7rem]">
          Angka di docs/17 hanya contoh. Diskon dipakai saat menghitung modal vendor.
        </p>
        <div className="mt-2 space-y-1.5" data-testid="admin-levels">
          {levelRows.map((row, index) => (
            <div key={index} className="grid grid-cols-4 gap-1.5">
              <input
                aria-label={`Kode level ${index + 1}`}
                className={input}
                value={row.level}
                onChange={(event) => {
                  const next = [...levelRows];
                  next[index] = { ...row, level: event.currentTarget.value };
                  setLevelRows(next);
                }}
              />
              <input
                aria-label={`Label level ${index + 1}`}
                className={input}
                value={row.label}
                onChange={(event) => {
                  const next = [...levelRows];
                  next[index] = { ...row, label: event.currentTarget.value };
                  setLevelRows(next);
                }}
              />
              <input
                aria-label={`Minimum aktif ${index + 1}`}
                className={input}
                type="number"
                value={row.minActive}
                onChange={(event) => {
                  const next = [...levelRows];
                  next[index] = { ...row, minActive: Number(event.currentTarget.value) };
                  setLevelRows(next);
                }}
              />
              <input
                aria-label={`Diskon persen ${index + 1}`}
                className={input}
                type="number"
                step="0.5"
                value={row.discountPct}
                onChange={(event) => {
                  const next = [...levelRows];
                  next[index] = { ...row, discountPct: Number(event.currentTarget.value) };
                  setLevelRows(next);
                }}
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          data-testid="admin-save-levels"
          onClick={() => void saveLevels()}
          disabled={busy !== null}
          className="bg-ink mt-2 min-h-11 rounded-lg px-3 text-[0.72rem] font-semibold text-white disabled:opacity-50"
        >
          {busy === 'levels' ? 'Menyimpan…' : 'Simpan level'}
        </button>
      </section>

      <section className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Tier reward poin</h2>
        <p className="text-muted mt-1 text-[0.7rem]">
          Persen poin dari nilai aktivasi; 1 poin = Rp1 dan tidak kedaluwarsa.
        </p>
        <div className="mt-2 space-y-1.5" data-testid="admin-tiers">
          {tierRows.map((row, index) => (
            <div key={index} className="grid grid-cols-4 gap-1.5">
              <input
                aria-label={`Kode tier ${index + 1}`}
                className={input}
                value={row.tier}
                onChange={(event) => {
                  const next = [...tierRows];
                  next[index] = { ...row, tier: event.currentTarget.value };
                  setTierRows(next);
                }}
              />
              <input
                aria-label={`Label tier ${index + 1}`}
                className={input}
                value={row.label}
                onChange={(event) => {
                  const next = [...tierRows];
                  next[index] = { ...row, label: event.currentTarget.value };
                  setTierRows(next);
                }}
              />
              <input
                aria-label={`Minimum bulan ${index + 1}`}
                className={input}
                type="number"
                value={row.minMonths}
                onChange={(event) => {
                  const next = [...tierRows];
                  next[index] = { ...row, minMonths: Number(event.currentTarget.value) };
                  setTierRows(next);
                }}
              />
              <input
                aria-label={`Reward persen ${index + 1}`}
                className={input}
                type="number"
                step="0.5"
                value={row.rewardPct}
                onChange={(event) => {
                  const next = [...tierRows];
                  next[index] = { ...row, rewardPct: Number(event.currentTarget.value) };
                  setTierRows(next);
                }}
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          data-testid="admin-save-tiers"
          onClick={() => void saveTiers()}
          disabled={busy !== null}
          className="bg-ink mt-2 min-h-11 rounded-lg px-3 text-[0.72rem] font-semibold text-white disabled:opacity-50"
        >
          {busy === 'tiers' ? 'Menyimpan…' : 'Simpan tier'}
        </button>
      </section>

      {message ? (
        <p role="status" data-testid="admin-program-message" className={cell}>
          {message}
        </p>
      ) : null}
    </div>
  );
}

/** Koreksi poin satu vendor, selalu dengan alasan (masuk log aksi). */
export function AdjustPointsForm({
  vendorId,
  businessName,
}: {
  vendorId: string;
  businessName: string;
}) {
  const router = useRouter();
  const [delta, setDelta] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (): Promise<void> => {
    setBusy(true);
    const result = await adminAdjustPointsAction({
      vendorId,
      delta: Number(delta),
      note,
    });
    setMessage(result.message);
    setBusy(false);
    if (result.status === 'ok') {
      setDelta('');
      setNote('');
      router.refresh();
    }
  };

  return (
    <div className="space-y-1.5" data-testid={`adjust-points-${vendorId}`}>
      <p className="text-[0.7rem] font-medium">{businessName}</p>
      <div className="flex flex-wrap gap-1.5">
        <input
          aria-label={`Koreksi poin ${businessName}`}
          className={`${input} w-24`}
          type="number"
          placeholder="±poin"
          value={delta}
          onChange={(event) => setDelta(event.currentTarget.value)}
        />
        <input
          aria-label={`Alasan koreksi ${businessName}`}
          className={`${input} min-w-40 flex-1`}
          placeholder="Alasan koreksi"
          value={note}
          onChange={(event) => setNote(event.currentTarget.value)}
        />
        <button
          type="button"
          data-testid={`save-points-${vendorId}`}
          disabled={busy || delta.trim() === '' || note.trim().length < 3}
          onClick={() => void submit()}
          className="min-h-11 rounded-lg border border-black/10 bg-white px-2 text-[0.7rem] font-semibold disabled:opacity-50"
        >
          Koreksi
        </button>
      </div>
      {message ? (
        <p role="status" className="text-muted text-[0.66rem]">
          {message}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Penerbitan kuota bundel untuk vendor setelah pembelian dikonfirmasi admin
 * (Fase 19, docs/17 §5–6). Masa berlaku opsional; kosong = tanpa kedaluwarsa.
 */
export function IssueBundleForm({
  vendorId,
  businessName,
}: {
  vendorId: string;
  businessName: string;
}) {
  const router = useRouter();
  const [plan, setPlan] = useState('basic');
  const [qty, setQty] = useState('1');
  const [amount, setAmount] = useState('');
  const [expires, setExpires] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (): Promise<void> => {
    setBusy(true);
    const result = await adminIssueBundleAction({
      vendorId,
      plan,
      qty: Number(qty),
      amountPaid: Number(amount || 0),
      expiresAt: expires,
    });
    setMessage(result.message);
    setBusy(false);
    if (result.status === 'ok') {
      router.refresh();
    }
  };

  return (
    <div className="space-y-1.5" data-testid={`issue-bundle-${vendorId}`}>
      <p className="text-[0.7rem] font-medium">Terbitkan kuota bundel · {businessName}</p>
      <div className="flex flex-wrap gap-1.5">
        <select
          aria-label={`Paket bundel ${businessName}`}
          data-testid={`bundle-plan-${vendorId}`}
          className={`${input} w-28`}
          value={plan}
          onChange={(event) => setPlan(event.currentTarget.value)}
        >
          <option value="basic">Basic</option>
          <option value="premium">Premium</option>
          <option value="eksklusif">Eksklusif</option>
          <option value="luxury">Luxury</option>
        </select>
        <input
          aria-label={`Jumlah kuota ${businessName}`}
          data-testid={`bundle-qty-${vendorId}`}
          className={`${input} w-16`}
          type="number"
          min="1"
          max="100"
          value={qty}
          onChange={(event) => setQty(event.currentTarget.value)}
        />
        <input
          aria-label={`Nominal dibayar ${businessName}`}
          data-testid={`bundle-amount-${vendorId}`}
          className={`${input} w-28`}
          type="number"
          min="0"
          placeholder="Nominal Rp"
          value={amount}
          onChange={(event) => setAmount(event.currentTarget.value)}
        />
        <input
          aria-label={`Berlaku sampai ${businessName}`}
          data-testid={`bundle-expires-${vendorId}`}
          className={`${input} w-36`}
          type="date"
          value={expires}
          onChange={(event) => setExpires(event.currentTarget.value)}
        />
        <button
          type="button"
          data-testid={`bundle-issue-${vendorId}`}
          disabled={busy || Number(qty) < 1}
          onClick={() => void submit()}
          className="min-h-11 rounded-lg border border-black/10 bg-white px-2 text-[0.7rem] font-semibold disabled:opacity-50"
        >
          {busy ? 'Menerbitkan…' : 'Terbitkan bundel'}
        </button>
      </div>
      {message ? (
        <p
          role="status"
          data-testid={`bundle-message-${vendorId}`}
          className="text-muted text-[0.66rem]"
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
