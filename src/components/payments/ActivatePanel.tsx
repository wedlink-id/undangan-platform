'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { guestQuotaLabel } from '@/lib/plans/quota-label';
import { PAYMENT_SETTINGS, formatRupiah, planRank, quoteOrder } from '@/lib/payments/pricing';
import {
  ORDER_STATUS_LABEL,
  ORDER_STATUS_TONE,
  describeOrder,
  isOpenOrder,
} from '@/lib/payments/orders';
import {
  createOrderAction,
  startSnapPaymentAction,
  submitProofAction,
} from '@/features/payments/actions';
import type { InvitationDTO, OrderDTO, PlanRecord, PlanTier } from '@/types/dto';

interface ActivatePanelProps {
  invitation: InvitationDTO;
  plans: PlanRecord[];
  orders: OrderDTO[];
  /** True bila MIDTRANS_SERVER_KEY tersedia → tombol bayar otomatis dirender. */
  snapEnabled: boolean;
}

const MAX_PROOF_BYTES = PAYMENT_SETTINGS.maxProofBytes;

function defaultTier(invitation: InvitationDTO, plans: PlanRecord[]): PlanTier | null {
  const currentRank = planRank(invitation.plan);
  const candidates = plans
    .filter((plan) => plan.isActive && planRank(plan.tier) > currentRank)
    .sort((a, b) => planRank(a.tier) - planRank(b.tier));
  if (candidates[0]) return candidates[0].tier;
  // Sudah paket tertinggi atau hanya paket dasar tersedia → pilih paket pertama.
  return plans[0]?.tier ?? null;
}

export function ActivatePanel({ invitation, plans, orders, snapEnabled }: ActivatePanelProps) {
  const router = useRouter();
  const [selected, setSelected] = useState<PlanTier | null>(defaultTier(invitation, plans));
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [paying, setPaying] = useState(false);

  const currentPlan = plans.find((plan) => plan.tier === invitation.plan) ?? null;
  const targetPlan = plans.find((plan) => plan.tier === selected) ?? null;

  const quote = useMemo(() => {
    if (!targetPlan) return null;
    return quoteOrder({
      target: targetPlan,
      currentTier: invitation.plan,
      currentPlan,
      isActive: invitation.status === 'active',
    });
  }, [targetPlan, invitation.plan, invitation.status, currentPlan]);

  const summary = quote && quote.ok ? quote.quote : null;
  const quoteError = quote && !quote.ok ? quote.message : null;
  const openOrder = orders.find((order) => isOpenOrder(order.status)) ?? null;
  const history = orders.filter((order) => order.status !== 'cancelled');

  /** Pembayaran otomatis (Midtrans Snap): order sudah ada, tinggal dibayar. */
  const payOnline = async (): Promise<void> => {
    if (!openOrder) return;
    setPaying(true);
    setNotice(null);
    const result = await startSnapPaymentAction({ orderId: openOrder.id });
    if (result.status === 'ok') {
      window.location.href = result.redirectUrl;
      return;
    }
    setPaying(false);
    setNotice({ tone: 'error', text: result.message });
  };

  const createOrder = async (): Promise<void> => {
    if (!selected) return;
    setPending(true);
    setNotice(null);
    const result = await createOrderAction({ invitationId: invitation.id, tier: selected });
    setPending(false);
    if (result.status === 'ok') {
      setNotice({
        tone: 'success',
        text: `Order dibuat. Transfer ${formatRupiah(result.amount)} lalu unggah bukti di bawah.`,
      });
      router.refresh();
      return;
    }
    setNotice({ tone: 'error', text: result.message });
  };

  const uploadProof = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get('file');
    if (file instanceof File && file.size > MAX_PROOF_BYTES) {
      setNotice({ tone: 'error', text: 'Ukuran bukti maksimal 5 MB.' });
      return;
    }
    setUploading(true);
    setNotice(null);
    const result = await submitProofAction(data);
    setUploading(false);
    if (result.status === 'ok') {
      setNotice({ tone: 'success', text: 'Bukti terkirim. Menunggu verifikasi admin.' });
      form.reset();
      router.refresh();
      return;
    }
    setNotice({ tone: 'error', text: result.message });
  };

  const copyAccount = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(PAYMENT_SETTINGS.accountNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice({ tone: 'error', text: 'Tidak bisa menyalin otomatis. Salin manual.' });
    }
  };

  return (
    <div className="space-y-4" data-testid="activate-panel">
      <Card className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={invitation.status === 'active' ? 'primary' : 'neutral'}>
            {invitation.status === 'active' ? 'Aktif' : 'Trial / Draf'}
          </Badge>
          <p className="text-sm font-semibold">
            Paket saat ini: <span className="capitalize">{invitation.plan}</span>
          </p>
        </div>
        <p className="text-muted text-xs">
          {invitation.status === 'active'
            ? 'Undangan sudah aktif selamanya. Naik paket hanya membayar selisih harga; link undangan tidak berubah.'
            : 'Aktifkan undangan agar bisa dibagikan tanpa batas waktu. Selama trial semua tema tetap terbuka.'}
        </p>
      </Card>

      {notice ? (
        <Alert tone={notice.tone === 'success' ? 'success' : 'error'}>{notice.text}</Alert>
      ) : null}

      {openOrder ? (
        <Card className="space-y-3" data-testid="open-order">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Order aktif</h2>
            <Badge tone={ORDER_STATUS_TONE[openOrder.status]}>
              {ORDER_STATUS_LABEL[openOrder.status]}
            </Badge>
          </div>
          <dl className="grid gap-1 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{describeOrder(openOrder)}</dt>
              <dd className="font-semibold" data-testid="open-order-amount">
                {formatRupiah(openOrder.amount)}
              </dd>
            </div>
          </dl>

          <div className="rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-sm">
            <p className="font-semibold">Transfer manual</p>
            <p className="mt-1">
              {PAYMENT_SETTINGS.bankName} ·{' '}
              <span className="font-mono">{PAYMENT_SETTINGS.accountNumber}</span>
            </p>
            <p className="text-muted text-xs">a.n. {PAYMENT_SETTINGS.accountHolder}</p>
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={() => void copyAccount()}
              data-testid="copy-account"
            >
              {copied ? 'Nomor tersalin ✓' : 'Salin nomor rekening'}
            </Button>
            <p className="text-muted mt-2 text-xs">
              Transfer tepat sejumlah nominal di atas (termasuk biaya admin) agar mudah
              diverifikasi.
            </p>
          </div>

          {snapEnabled ? (
            <div className="border-primary/30 bg-primary/[0.04] rounded-2xl border p-3 text-sm">
              <p className="font-semibold">Bayar otomatis (kartu, QRIS, e-wallet)</p>
              <p className="text-muted mt-1 text-xs">
                Undangan langsung aktif setelah pembayaran dikonfirmasi penyedia — tidak perlu
                menunggu verifikasi admin.
              </p>
              <Button
                size="sm"
                className="mt-2"
                onClick={() => void payOnline()}
                disabled={paying}
                data-testid="pay-online"
              >
                {paying ? 'Membuka pembayaran…' : 'Bayar sekarang'}
              </Button>
            </div>
          ) : null}

          <form className="space-y-2" onSubmit={uploadProof} data-testid="proof-form">
            <input type="hidden" name="orderId" value={openOrder.id} />
            <label className="block text-xs font-medium" htmlFor="proof-file">
              Bukti transfer (JPG/PNG/PDF, maks 5 MB)
            </label>
            <input
              id="proof-file"
              name="file"
              type="file"
              accept="image/jpeg,image/png,application/pdf"
              required
              data-testid="proof-file"
              className="block w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs"
            />
            <Button type="submit" size="sm" disabled={uploading} data-testid="upload-proof">
              {uploading ? 'Mengunggah…' : 'Kirim bukti transfer'}
            </Button>
          </form>

          {openOrder.proofs.length > 0 ? (
            <ul className="space-y-1 text-xs" data-testid="proof-list">
              {openOrder.proofs.map((proof) => (
                <li key={proof.id}>
                  <a
                    className="underline underline-offset-4"
                    href={proof.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Bukti {new Date(proof.uploadedAt).toLocaleString('id-ID')}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
      ) : (
        <Card className="space-y-3">
          <h2 className="text-sm font-semibold">
            {invitation.status === 'active' ? 'Naik paket' : 'Pilih paket aktivasi'}
          </h2>
          <div className="space-y-2" role="radiogroup" aria-label="Pilih paket">
            {plans.map((plan) => {
              const disabled = planRank(plan.tier) <= planRank(invitation.plan) || !plan.isActive;
              return (
                <label
                  key={plan.tier}
                  data-testid={`plan-option-${plan.tier}`}
                  className={cn(
                    'flex cursor-pointer items-start justify-between gap-3 rounded-2xl border px-3 py-3 text-sm',
                    selected === plan.tier
                      ? 'border-[#e11d48] bg-[#e11d48]/5'
                      : 'border-black/10 bg-white',
                    disabled ? 'cursor-not-allowed opacity-50' : '',
                  )}
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="tier"
                        value={plan.tier}
                        checked={selected === plan.tier}
                        disabled={disabled}
                        onChange={() => setSelected(plan.tier)}
                      />
                      <span className="font-semibold capitalize">{plan.name}</span>
                      {disabled ? <Badge tone="muted">Tidak tersedia</Badge> : null}
                    </span>
                    <span className="text-muted mt-1 block text-xs">
                      Galeri {plan.galleryLimit} · Tamu {guestQuotaLabel(plan.guestLimit)}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-semibold">{formatRupiah(plan.price)}</span>
                    {plan.priceBefore ? (
                      <span className="text-muted block text-xs line-through">
                        {formatRupiah(plan.priceBefore)}
                      </span>
                    ) : null}
                  </span>
                </label>
              );
            })}
          </div>

          {summary ? (
            <dl
              className="space-y-1 border-t border-black/5 pt-3 text-sm"
              data-testid="order-summary"
            >
              <div className="flex justify-between">
                <dt className="text-muted">Harga paket</dt>
                <dd>{formatRupiah(summary.baseAmount)}</dd>
              </div>
              {summary.creditAmount > 0 ? (
                <div className="flex justify-between">
                  <dt className="text-muted">Nilai paket lama</dt>
                  <dd>-{formatRupiah(summary.creditAmount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-muted">Biaya admin</dt>
                <dd>{formatRupiah(summary.adminFee)}</dd>
              </div>
              <div className="flex justify-between text-base font-semibold">
                <dt>Total transfer</dt>
                <dd data-testid="order-total">{formatRupiah(summary.amount)}</dd>
              </div>
            </dl>
          ) : quoteError ? (
            <Alert tone="info">{quoteError}</Alert>
          ) : null}

          <Button
            onClick={() => void createOrder()}
            disabled={pending || !summary}
            data-testid="create-order"
          >
            {pending
              ? 'Membuat order…'
              : summary?.kind === 'upgrade'
                ? 'Buat order naik paket'
                : 'Buat order aktivasi'}
          </Button>
          <p className="text-muted text-xs">
            Setelah order dibuat, transfer manual lalu unggah bukti. Admin memverifikasi maksimal
            1×24 jam.
          </p>
        </Card>
      )}

      <Card className="space-y-2">
        <h2 className="text-sm font-semibold">Riwayat order</h2>
        {history.length === 0 ? (
          <p className="text-muted text-xs">Belum ada order.</p>
        ) : (
          <ul className="space-y-2 text-sm" data-testid="order-history">
            {history.map((order) => (
              <li key={order.id} className="rounded-2xl border border-black/5 px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{describeOrder(order)}</span>
                  <Badge tone={ORDER_STATUS_TONE[order.status]}>
                    {ORDER_STATUS_LABEL[order.status]}
                  </Badge>
                </div>
                <p className="text-muted mt-1 text-xs">
                  {formatRupiah(order.amount)} · {new Date(order.createdAt).toLocaleString('id-ID')}
                </p>
                {order.reviewNote ? (
                  <p className="mt-1 text-xs text-red-700">Catatan admin: {order.reviewNote}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
