'use client';

import { useMemo, useState } from 'react';
import { OrderReviewList } from '@/components/admin/OrderReviewList';
import { formatRupiah } from '@/lib/payments/pricing';
import { getTranslator } from '@/lib/i18n';
import type { OrderDTO, OrderStatus } from '@/types/dto';

const t = getTranslator('id');

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Belum bayar',
  pending_review: 'Menunggu verifikasi',
  approved: 'Disetujui',
  rejected: 'Ditolak',
  cancelled: 'Dibatalkan',
};

const FILTERS: Array<{ key: 'all' | OrderStatus; label: string }> = [
  { key: 'all', label: t('admin.orders.all') },
  { key: 'pending_review', label: STATUS_LABEL.pending_review },
  { key: 'approved', label: STATUS_LABEL.approved },
  { key: 'rejected', label: STATUS_LABEL.rejected },
];

function csvEscape(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

/**
 * Daftar pesanan admin dengan pencarian, filter status, ekspor CSV, dan
 * kirim ulang email keputusan. Semua angka berasal dari order yang ada.
 */
export function AdminOrders({ orders }: { orders: OrderDTO[] }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | OrderStatus>('all');

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return orders.filter((order) => {
      const matchStatus = status === 'all' || order.status === status;
      if (!matchStatus) return false;
      if (normalized.length === 0) return true;
      return (
        order.invitationSlug.toLowerCase().includes(normalized) ||
        order.ownerId.toLowerCase().includes(normalized) ||
        STATUS_LABEL[order.status].toLowerCase().includes(normalized) ||
        order.tier.toLowerCase().includes(normalized)
      );
    });
  }, [orders, query, status]);

  const exportCsv = (): void => {
    const header = ['id', 'slug', 'pemilik', 'paket', 'nominal', 'status', 'dibuat', 'ditinjau'];
    const rows = filtered.map((order) => [
      order.id,
      order.invitationSlug,
      order.ownerId,
      order.tier,
      String(order.amount),
      STATUS_LABEL[order.status],
      order.createdAt,
      order.reviewedAt ?? '',
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pesanan-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-[180px] flex-1 text-[0.68rem] font-semibold">
          {t('admin.orders.search')}
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            data-testid="orders-search"
            className="mt-1 min-h-11 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() => setStatus(filter.key)}
              aria-pressed={status === filter.key}
              data-testid={`orders-filter-${filter.key}`}
              className={
                'inline-flex min-h-11 items-center rounded-full px-2.5 text-[0.68rem] font-semibold ' +
                (status === filter.key ? 'bg-[#e11d48] text-white' : 'text-ink/70 bg-white')
              }
            >
              {filter.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={exportCsv}
          data-testid="orders-export"
          className="inline-flex min-h-11 items-center rounded-xl border border-black/10 bg-white px-3 text-xs font-semibold"
        >
          {t('admin.orders.exportCsv')}
        </button>
      </div>

      <p className="text-muted text-[0.68rem]" data-testid="orders-count">
        {filtered.length} pesanan · {formatRupiah(filtered.reduce((sum, o) => sum + o.amount, 0))}
      </p>

      <OrderReviewList orders={filtered} />
    </div>
  );
}
