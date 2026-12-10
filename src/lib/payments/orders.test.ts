import { describe, expect, it } from 'vitest';
import {
  approvalEffect,
  canReview,
  canSubmitProof,
  decideReview,
  describeOrder,
  isOpenOrder,
} from '@/lib/payments/orders';
import type { OrderDTO } from '@/types/dto';

function order(patch: Partial<OrderDTO> = {}): OrderDTO {
  return {
    id: 'order-1',
    invitationId: 'inv-1',
    invitationSlug: 'laras-bima',
    ownerId: 'user-1',
    kind: 'baru',
    tier: 'premium',
    previousTier: null,
    baseAmount: 110_000,
    creditAmount: 0,
    adminFee: 5_500,
    amount: 115_500,
    status: 'pending',
    provider: null,
    providerRef: null,
    paidAt: null,
    note: null,
    reviewNote: null,
    reviewedAt: null,
    createdAt: '2026-03-01T00:00:00.000Z',
    updatedAt: '2026-03-01T00:00:00.000Z',
    proofs: [],
    ...patch,
  };
}

describe('status order', () => {
  it('hanya pending & pending_review yang dianggap terbuka', () => {
    expect(isOpenOrder('pending')).toBe(true);
    expect(isOpenOrder('pending_review')).toBe(true);
    expect(isOpenOrder('approved')).toBe(false);
    expect(isOpenOrder('rejected')).toBe(false);
    expect(isOpenOrder('cancelled')).toBe(false);
  });

  it('bukti hanya bisa diunggah saat order terbuka', () => {
    expect(canSubmitProof(order({ status: 'pending' }))).toBe(true);
    expect(canSubmitProof(order({ status: 'pending_review' }))).toBe(true);
    expect(canSubmitProof(order({ status: 'approved' }))).toBe(false);
  });

  it('review hanya untuk order yang menunggu verifikasi', () => {
    expect(canReview(order({ status: 'pending_review' }))).toBe(true);
    expect(canReview(order({ status: 'pending' }))).toBe(false);
  });
});

describe('decideReview — idempoten', () => {
  it('approve pada pending_review menerapkan perubahan', () => {
    const decision = decideReview(order({ status: 'pending_review' }), 'approve');
    expect(decision).toEqual({ ok: true, nextStatus: 'approved', alreadyApplied: false });
  });

  it('approve dua kali tidak berefek ganda', () => {
    const first = decideReview(order({ status: 'pending_review' }), 'approve');
    expect(first.ok).toBe(true);
    const second = decideReview(order({ status: 'approved' }), 'approve');
    expect(second).toEqual({ ok: true, nextStatus: 'approved', alreadyApplied: true });
  });

  it('reject dua kali tidak berefek ganda', () => {
    const first = decideReview(order({ status: 'pending_review' }), 'reject');
    expect(first).toEqual({ ok: true, nextStatus: 'rejected', alreadyApplied: false });
    const second = decideReview(order({ status: 'rejected' }), 'reject');
    expect(second).toEqual({ ok: true, nextStatus: 'rejected', alreadyApplied: true });
  });

  it('approve order yang sudah ditolak ditolak (invalid_state)', () => {
    const decision = decideReview(order({ status: 'rejected' }), 'approve');
    expect(decision).toEqual({ ok: false, code: 'invalid_state' });
  });

  it('tidak bisa me-review order yang belum ada bukti', () => {
    const decision = decideReview(order({ status: 'pending' }), 'approve');
    expect(decision).toEqual({ ok: false, code: 'invalid_state' });
  });
});

describe('approvalEffect', () => {
  it('mengaktifkan undangan dengan paket order dan mengosongkan trial', () => {
    const effect = approvalEffect(order({ tier: 'luxury' }), new Date('2026-03-02T10:00:00.000Z'));
    expect(effect).toEqual({
      plan: 'luxury',
      status: 'active',
      activatedAt: '2026-03-02T10:00:00.000Z',
      trialEndsAt: null,
    });
  });
});

describe('describeOrder', () => {
  it('menulis aktivasi dan naik paket dengan jelas', () => {
    expect(describeOrder(order())).toBe('Aktivasi paket premium');
    expect(describeOrder(order({ kind: 'upgrade', previousTier: 'premium', tier: 'luxury' }))).toBe(
      'Naik paket premium → luxury',
    );
  });
});
