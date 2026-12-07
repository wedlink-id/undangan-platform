import { describe, expect, it } from 'vitest';
import { createMockRepositories } from '@/lib/repositories/mock';
import { RepositoryError } from '@/lib/repositories/types';
import {
  CLIENT_B_ID,
  CLIENT_ID,
  MOCK_RAW_CONTENT_B,
  SUPER_ADMIN_ID,
} from '@/lib/repositories/mock/data';
import type { Repositories } from '@/lib/repositories/types';
import { quoteOrder } from '@/lib/payments/pricing';
import { contentSchema } from '@/lib/zod-schemas/content';

const clientA = { id: CLIENT_ID, role: 'client' as const };
const clientB = { id: CLIENT_B_ID, role: 'client' as const };
const admin = { id: SUPER_ADMIN_ID, role: 'super_admin' as const };

let counter = 0;

async function newDraftInvitation(repo: Repositories, ownerId: string, slug?: string) {
  counter += 1;
  const unique = slug ?? `uji-bayar-${counter}`;
  return repo.invitations.create(
    { id: ownerId, role: 'client' },
    {
      slug: unique,
      themeSlug: 'minimal-mono',
      plan: 'basic',
      lang: 'id',
      ownerId,
      content: contentSchema.parse(MOCK_RAW_CONTENT_B),
    },
  );
}

async function createPremiumOrder(repo: Repositories, invitationId: string, ownerId: string) {
  const invitation = await repo.invitations.get({ id: ownerId, role: 'client' }, invitationId);
  const plan = await repo.plans.get('premium');
  if (!invitation || !plan) throw new Error('fixture tidak lengkap');
  const quote = quoteOrder({
    target: plan,
    currentTier: invitation.plan,
    currentPlan: null,
    isActive: invitation.status === 'active',
  });
  if (!quote.ok) throw new Error(quote.message);
  return repo.orders.create(
    { id: ownerId, role: 'client' },
    {
      invitationId,
      ownerId: invitation.ownerId,
      tier: quote.quote.tier,
      kind: quote.quote.kind,
      previousTier: quote.quote.previousTier,
      baseAmount: quote.quote.baseAmount,
      creditAmount: quote.quote.creditAmount,
      adminFee: quote.quote.adminFee,
      amount: quote.quote.amount,
    },
  );
}

describe('order pembayaran manual — aktivasi', () => {
  it('admin menyetujui bukti → undangan aktif dengan paket final', async () => {
    const repo = createMockRepositories();
    const invitation = await newDraftInvitation(repo, CLIENT_ID);
    const order = await createPremiumOrder(repo, invitation.id, CLIENT_ID);

    expect(order.status).toBe('pending');
    expect(order.amount).toBe(110_000 + 5_500);

    const proof = await repo.orders.submitProof(clientA, {
      orderId: order.id,
      fileUrl: '/uploads/proofs/bukti.png',
      mime: 'image/png',
      size: 1234,
    });
    expect(proof.ok).toBe(true);
    if (!proof.ok) return;
    expect(proof.order.status).toBe('pending_review');

    const review = await repo.orders.review(admin, order.id, { action: 'approve' });
    expect(review).toEqual({ ok: true, status: 'approved', alreadyApplied: false });

    const after = await repo.invitations.get(clientA, invitation.id);
    expect(after?.status).toBe('active');
    expect(after?.plan).toBe('premium');
    expect(after?.activatedAt).not.toBeNull();
    expect(after?.trialEndsAt).toBeNull();
    expect(after?.slug).toBe(invitation.slug);
  });

  it('approval idempoten: klik dua kali tidak berefek ganda', async () => {
    const repo = createMockRepositories();
    const invitation = await newDraftInvitation(repo, CLIENT_ID);
    const order = await createPremiumOrder(repo, invitation.id, CLIENT_ID);
    await repo.orders.submitProof(clientA, {
      orderId: order.id,
      fileUrl: '/uploads/proofs/bukti.png',
      mime: 'image/png',
      size: 1234,
    });

    const first = await repo.orders.review(admin, order.id, { action: 'approve' });
    const firstInvitation = await repo.invitations.get(clientA, invitation.id);
    const second = await repo.orders.review(admin, order.id, { action: 'approve' });
    const secondInvitation = await repo.invitations.get(clientA, invitation.id);

    expect(first).toEqual({ ok: true, status: 'approved', alreadyApplied: false });
    expect(second).toEqual({ ok: true, status: 'approved', alreadyApplied: true });
    expect(secondInvitation?.activatedAt).toBe(firstInvitation?.activatedAt);
    expect(secondInvitation?.plan).toBe(firstInvitation?.plan);
  });

  it('penolakan menyimpan alasan dan tidak mengaktifkan undangan', async () => {
    const repo = createMockRepositories();
    const invitation = await newDraftInvitation(repo, CLIENT_ID);
    const order = await createPremiumOrder(repo, invitation.id, CLIENT_ID);
    await repo.orders.submitProof(clientA, {
      orderId: order.id,
      fileUrl: '/uploads/proofs/bukti.png',
      mime: 'image/png',
      size: 1234,
    });

    const review = await repo.orders.review(admin, order.id, {
      action: 'reject',
      note: 'Nominal tidak sesuai',
    });
    expect(review).toEqual({ ok: true, status: 'rejected', alreadyApplied: false });

    const after = await repo.invitations.get(clientA, invitation.id);
    expect(after?.status).toBe('draft');
    const history = await repo.orders.listForInvitation(clientA, invitation.id);
    expect(history[0]?.reviewNote).toBe('Nominal tidak sesuai');
  });

  it('order terbuka lama dibatalkan saat membuat order baru', async () => {
    const repo = createMockRepositories();
    const invitation = await newDraftInvitation(repo, CLIENT_ID);
    const first = await createPremiumOrder(repo, invitation.id, CLIENT_ID);
    const second = await createPremiumOrder(repo, invitation.id, CLIENT_ID);

    const history = await repo.orders.listForInvitation(clientA, invitation.id);
    const firstAfter = history.find((item) => item.id === first.id);
    expect(firstAfter?.status).toBe('cancelled');
    expect(second.status).toBe('pending');
    expect(history.filter((item) => item.status === 'pending')).toHaveLength(1);
  });
});

describe('order pembayaran manual — isolasi tenant', () => {
  it('client lain tidak bisa melihat order atau mengunggah bukti', async () => {
    const repo = createMockRepositories();
    const invitation = await newDraftInvitation(repo, CLIENT_ID);
    const order = await createPremiumOrder(repo, invitation.id, CLIENT_ID);

    expect(await repo.orders.get(clientB, order.id)).toBeNull();
    await expect(repo.orders.listForInvitation(clientB, invitation.id)).rejects.toBeInstanceOf(
      RepositoryError,
    );

    const proof = await repo.orders.submitProof(clientB, {
      orderId: order.id,
      fileUrl: '/uploads/proofs/palsu.png',
      mime: 'image/png',
      size: 10,
    });
    expect(proof).toEqual({ ok: false, code: 'forbidden' });
  });

  it('hanya super admin yang boleh review', async () => {
    const repo = createMockRepositories();
    const invitation = await newDraftInvitation(repo, CLIENT_ID);
    const order = await createPremiumOrder(repo, invitation.id, CLIENT_ID);
    await repo.orders.submitProof(clientA, {
      orderId: order.id,
      fileUrl: '/uploads/proofs/bukti.png',
      mime: 'image/png',
      size: 1234,
    });

    expect(await repo.orders.review(clientA, order.id, { action: 'approve' })).toEqual({
      ok: false,
      code: 'forbidden',
    });
    await expect(repo.orders.listForReview(clientA)).rejects.toBeInstanceOf(RepositoryError);
    expect((await repo.orders.listForReview(admin)).length).toBeGreaterThan(0);
  });
});
