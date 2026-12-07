import type { InvitationStatus, OrderDTO, OrderStatus, PlanTier } from '@/types/dto';

/**
 * Aturan status order manual + efeknya ke undangan (Fase 8A).
 * Semua keputusan di sini murni (tanpa I/O) supaya bisa diuji unit dan dipakai
 * bersama oleh repository mock, repository Supabase, dan server action.
 */

export const OPEN_ORDER_STATUSES = ['pending', 'pending_review'] as const;

export function isOpenOrder(status: OrderStatus): boolean {
  return (OPEN_ORDER_STATUSES as readonly OrderStatus[]).includes(status);
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Menunggu bukti transfer',
  pending_review: 'Menunggu verifikasi admin',
  approved: 'Disetujui · undangan aktif',
  rejected: 'Ditolak',
  cancelled: 'Dibatalkan',
};

export const ORDER_STATUS_TONE: Record<OrderStatus, 'primary' | 'neutral' | 'muted'> = {
  pending: 'neutral',
  pending_review: 'neutral',
  approved: 'primary',
  rejected: 'muted',
  cancelled: 'muted',
};

/** Bukti transfer hanya bisa diunggah selama order masih terbuka. */
export function canSubmitProof(order: Pick<OrderDTO, 'status'>): boolean {
  return order.status === 'pending' || order.status === 'pending_review';
}

/** Order bisa ditinjau admin hanya saat bukti sudah masuk. */
export function canReview(order: Pick<OrderDTO, 'status'>): boolean {
  return order.status === 'pending_review';
}

export type ReviewAction = 'approve' | 'reject';

export type ReviewDecision =
  | { ok: true; nextStatus: 'approved' | 'rejected'; alreadyApplied: boolean }
  | { ok: false; code: 'invalid_state' };

/**
 * Keputusan review admin — idempoten:
 * - approve pada order yang sudah approved → sudah diterapkan (`alreadyApplied`)
 * - reject pada order yang sudah rejected → sudah diterapkan
 * - aksi berlawanan (approve order rejected) → `invalid_state`
 */
export function decideReview(
  order: Pick<OrderDTO, 'status'>,
  action: ReviewAction,
): ReviewDecision {
  const nextStatus = action === 'approve' ? 'approved' : 'rejected';
  if (order.status === nextStatus) {
    return { ok: true, nextStatus, alreadyApplied: true };
  }
  if (!canReview(order)) {
    return { ok: false, code: 'invalid_state' };
  }
  return { ok: true, nextStatus, alreadyApplied: false };
}

export interface ApprovalEffect {
  plan: PlanTier;
  status: Extract<InvitationStatus, 'active'>;
  activatedAt: string;
  trialEndsAt: null;
}

/** Efek approval ke undangan: paket final + aktif selamanya, trial dikosongkan. */
export function approvalEffect(
  order: Pick<OrderDTO, 'tier'>,
  now: Date = new Date(),
): ApprovalEffect {
  return {
    plan: order.tier,
    status: 'active',
    activatedAt: now.toISOString(),
    trialEndsAt: null,
  };
}

export function describeOrder(order: Pick<OrderDTO, 'kind' | 'tier' | 'previousTier'>): string {
  if (order.kind === 'upgrade' && order.previousTier) {
    return `Naik paket ${order.previousTier} → ${order.tier}`;
  }
  return `Aktivasi paket ${order.tier}`;
}
