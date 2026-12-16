'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatRupiah } from '@/lib/payments/pricing';
import { ORDER_STATUS_LABEL, ORDER_STATUS_TONE, describeOrder } from '@/lib/payments/orders';
import { approveOrderAction, rejectOrderAction } from '@/features/payments/actions';
import type { OrderDTO, OrderStatus } from '@/types/dto';

const FILTERS: Array<{ key: 'all' | OrderStatus; label: string }> = [
  { key: 'all', label: 'Semua' },
  { key: 'pending_review', label: 'Menunggu verifikasi' },
  { key: 'pending', label: 'Belum ada bukti' },
  { key: 'approved', label: 'Disetujui' },
  { key: 'rejected', label: 'Ditolak' },
];

export function OrderReviewList({ orders }: { orders: OrderDTO[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<'all' | OrderStatus>('pending_review');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reason, setReason] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const visible = orders.filter((order) => filter === 'all' || order.status === filter);

  const approve = async (order: OrderDTO): Promise<void> => {
    setBusyId(order.id);
    setNotice(null);
    const result = await approveOrderAction({ orderId: order.id });
    setBusyId(null);
    if (result.status === 'ok') {
      setNotice({
        tone: 'success',
        text: result.alreadyApplied
          ? 'Order ini sudah disetujui sebelumnya.'
          : 'Order disetujui. Undangan otomatis aktif.',
      });
      router.refresh();
      return;
    }
    setNotice({ tone: 'error', text: result.message });
  };

  const reject = async (order: OrderDTO): Promise<void> => {
    setBusyId(order.id);
    setNotice(null);
    const result = await rejectOrderAction({ orderId: order.id, note: reason[order.id] ?? '' });
    setBusyId(null);
    if (result.status === 'ok') {
      setNotice({ tone: 'success', text: 'Order ditolak dan alasan dikirim ke riwayat pemilik.' });
      router.refresh();
      return;
    }
    setNotice({ tone: 'error', text: result.message });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" data-testid="order-filters">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={cn(
              'inline-flex min-h-11 items-center rounded-full border px-3 text-xs font-semibold',
              filter === item.key
                ? 'border-[#e11d48] bg-[#e11d48] text-white'
                : 'text-ink border-black/10 bg-white',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {notice ? (
        <Alert tone={notice.tone === 'success' ? 'success' : 'error'}>{notice.text}</Alert>
      ) : null}

      {visible.length === 0 ? (
        <p className="text-muted text-sm">Tidak ada order pada filter ini.</p>
      ) : (
        <ul className="space-y-3">
          {visible.map((order) => (
            <li key={order.id} data-testid={`order-card-${order.id}`}>
              <Card className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">
                      /{order.invitationSlug || '(tanpa slug)'} · {describeOrder(order)}
                    </p>
                    <p className="text-muted text-xs">
                      {formatRupiah(order.amount)} · dibuat{' '}
                      {new Date(order.createdAt).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <Badge tone={ORDER_STATUS_TONE[order.status]}>
                    {ORDER_STATUS_LABEL[order.status]}
                  </Badge>
                </div>

                <ul className="text-xs">
                  <li className="text-muted">
                    Harga paket {formatRupiah(order.baseAmount)}
                    {order.creditAmount > 0
                      ? ` − nilai paket lama ${formatRupiah(order.creditAmount)}`
                      : ''}{' '}
                    + biaya admin {formatRupiah(order.adminFee)}
                  </li>
                  {order.note ? <li>Catatan pemilik: {order.note}</li> : null}
                  {order.reviewNote ? <li>Catatan admin: {order.reviewNote}</li> : null}
                </ul>

                {order.proofs.length > 0 ? (
                  <div className="text-xs" data-testid={`proof-links-${order.id}`}>
                    <p className="text-muted">Bukti transfer:</p>
                    <ul className="mt-1 space-y-1">
                      {order.proofs.map((proof) => (
                        <li key={proof.id}>
                          <a
                            className="underline underline-offset-4"
                            href={proof.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {proof.mime.includes('pdf') ? 'PDF' : 'Gambar'} ·{' '}
                            {new Date(proof.uploadedAt).toLocaleString('id-ID')}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-muted text-xs">Belum ada bukti transfer.</p>
                )}

                {order.status === 'pending_review' ? (
                  <div className="flex flex-col gap-2 border-t border-black/5 pt-3">
                    <label className="text-xs font-medium" htmlFor={`reject-${order.id}`}>
                      Alasan bila menolak (wajib saat menolak)
                    </label>
                    <input
                      id={`reject-${order.id}`}
                      data-testid={`reject-note-${order.id}`}
                      value={reason[order.id] ?? ''}
                      onChange={(event) =>
                        setReason((current) => ({ ...current, [order.id]: event.target.value }))
                      }
                      placeholder="Bukti tidak terbaca / nominal tidak sesuai…"
                      className="min-h-11 rounded-xl border border-black/10 bg-white px-3 py-2 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        onClick={() => void approve(order)}
                        disabled={busyId === order.id}
                        data-testid={`approve-order-${order.id}`}
                      >
                        {busyId === order.id ? 'Memproses…' : 'Setujui & aktifkan'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void reject(order)}
                        disabled={busyId === order.id}
                        data-testid={`reject-order-${order.id}`}
                      >
                        Tolak
                      </Button>
                    </div>
                  </div>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
