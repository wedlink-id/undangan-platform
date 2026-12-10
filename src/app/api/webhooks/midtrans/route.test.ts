import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/webhooks/midtrans/route';
import { createMockRepositories } from '@/lib/repositories/mock';
import { setRepositoriesForTesting } from '@/lib/repositories';
import { midtransSignature } from '@/lib/payments/midtrans';
import type { OrderDTO } from '@/types/dto';
import type { ProviderSettlement, Repositories } from '@/lib/repositories/types';

const SERVER_KEY = 'SB-Mid-server-uji-webhook';
const ORDER_REF = 'UD-11111111-2222-3333-4444-555555555555-1';

function order(overrides: Partial<OrderDTO> = {}): OrderDTO {
  return {
    id: '11111111-2222-3333-4444-555555555555',
    invitationId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    invitationSlug: 'laras-bima',
    ownerId: 'ffffffff-1111-2222-3333-444444444444',
    kind: 'baru',
    tier: 'premium',
    previousTier: null,
    baseAmount: 149_000,
    creditAmount: 0,
    adminFee: 5_500,
    amount: 154_500,
    status: 'pending',
    provider: 'midtrans',
    providerRef: ORDER_REF,
    paidAt: null,
    note: null,
    reviewNote: null,
    reviewedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    proofs: [],
    ...overrides,
  };
}

interface Stub {
  found?: OrderDTO | null;
  settle?: (input: ProviderSettlement) => Promise<unknown>;
}

function repositoriesWith(stub: Stub): Repositories {
  const base = createMockRepositories();
  return {
    ...base,
    orders: {
      ...base.orders,
      findByProviderRef: async (ref: string) =>
        stub.found !== undefined && stub.found?.providerRef === ref ? stub.found : null,
      settleFromProvider:
        (stub.settle as unknown as Repositories['orders']['settleFromProvider']) ??
        (async () => ({
          ok: true as const,
          orderId: 'order-1',
          invitationId: 'inv-1',
          alreadyApplied: false,
        })),
    },
  };
}

function notification(patch: Record<string, unknown> = {}) {
  const base = {
    order_id: ORDER_REF,
    status_code: '200',
    gross_amount: '154500.00',
    transaction_status: 'settlement',
    fraud_status: 'accept',
    transaction_id: 'trx-1',
    payment_type: 'bank_transfer',
  };
  const payload = { ...base, ...patch };
  return {
    ...payload,
    signature_key: midtransSignature({
      orderId: String(payload.order_id),
      statusCode: String(payload.status_code),
      grossAmount: String(payload.gross_amount),
      serverKey: SERVER_KEY,
    }),
  };
}

function request(body: unknown): NextRequest {
  return new NextRequest('http://localhost:3000/api/webhooks/midtrans', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/webhooks/midtrans', () => {
  beforeEach(() => {
    process.env.MIDTRANS_SERVER_KEY = SERVER_KEY;
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    delete process.env.MIDTRANS_SERVER_KEY;
    setRepositoriesForTesting(null);
    vi.restoreAllMocks();
  });

  it('menolak semua permintaan bila kunci server kosong (fail-closed)', async () => {
    delete process.env.MIDTRANS_SERVER_KEY;
    const response = await POST(request(notification()));
    expect(response.status).toBe(503);
  });

  it('menolak payload yang bukan JSON valid', async () => {
    setRepositoriesForTesting(repositoriesWith({ found: order() }));
    const response = await POST(
      new NextRequest('http://localhost:3000/api/webhooks/midtrans', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: 'bukan-json',
      }),
    );
    expect(response.status).toBe(400);
  });

  it('menolak tanda tangan yang tidak cocok', async () => {
    setRepositoriesForTesting(repositoriesWith({ found: order() }));
    const tampered = { ...notification(), gross_amount: '1.00' };
    const response = await POST(request(tampered));
    expect(response.status).toBe(401);
  });

  it('mengabaikan notifikasi untuk order yang tidak dikenal (tetap 200)', async () => {
    setRepositoriesForTesting(repositoriesWith({ found: order({ providerRef: 'UD-lain-1' }) }));
    const response = await POST(request(notification()));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ ignored: 'order-tidak-dikenal' });
  });

  it('menolak nominal yang tidak sama dengan tagihan tanpa mengubah status', async () => {
    const settle = vi.fn();
    setRepositoriesForTesting(repositoriesWith({ found: order(), settle }));
    const response = await POST(request(notification({ gross_amount: '1000.00' })));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ ignored: 'nominal-tidak-cocok' });
    expect(settle).not.toHaveBeenCalled();
  });

  it('settlement mengaktifkan order (paidAt diisi)', async () => {
    const settle = vi.fn(async (_input: ProviderSettlement) => ({
      ok: true as const,
      orderId: 'order-1',
      invitationId: 'inv-1',
      alreadyApplied: false,
    }));
    setRepositoriesForTesting(repositoriesWith({ found: order(), settle }));

    const response = await POST(request(notification()));
    expect(response.status).toBe(200);
    expect(settle).toHaveBeenCalledTimes(1);
    const input = settle.mock.calls[0]?.[0] as ProviderSettlement;
    expect(input.outcome).toBe('approved');
    expect(input.providerStatus).toBe('settlement');
    expect(typeof input.paidAt).toBe('string');
  });

  it('expire menolak order tanpa paidAt', async () => {
    const settle = vi.fn(async (_input: ProviderSettlement) => ({
      ok: true as const,
      orderId: 'order-1',
      invitationId: 'inv-1',
      alreadyApplied: false,
    }));
    setRepositoriesForTesting(repositoriesWith({ found: order(), settle }));

    await POST(request(notification({ transaction_status: 'expire' })));
    const input = settle.mock.calls[0]?.[0] as ProviderSettlement;
    expect(input.outcome).toBe('rejected');
    expect(input.paidAt).toBeNull();
  });

  it('pending tidak mengubah apa pun', async () => {
    const settle = vi.fn();
    setRepositoriesForTesting(repositoriesWith({ found: order(), settle }));
    const response = await POST(request(notification({ transaction_status: 'pending' })));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ status: 'waiting' });
    expect(settle).not.toHaveBeenCalled();
  });

  it('notifikasi ganda idempoten', async () => {
    const settle = vi.fn(async (_input: ProviderSettlement) => ({
      ok: true as const,
      orderId: 'order-1',
      invitationId: 'inv-1',
      alreadyApplied: true,
    }));
    setRepositoriesForTesting(repositoriesWith({ found: order(), settle }));
    const response = await POST(request(notification()));
    await expect(response.json()).resolves.toMatchObject({ alreadyApplied: true });
    expect(settle).toHaveBeenCalledTimes(1);
  });
});
