import { describe, expect, it } from 'vitest';
import {
  amountMatchesOrder,
  buildMidtransOrderId,
  createSnapTransaction,
  interpretMidtransNotification,
  isValidMidtransSignature,
  midtransSettings,
  midtransSignature,
  parseAttemptFromProviderRef,
  parseGrossAmount,
  parseOrderIdFromProviderRef,
  snapRequestBody,
  snapItems,
} from '@/lib/payments/midtrans';
import type { OrderDTO } from '@/types/dto';

const ORDER_ID = '11111111-2222-3333-4444-555555555555';
const SERVER_KEY = 'SB-Mid-server-rahasia-uji';

function order(overrides: Partial<OrderDTO> = {}): OrderDTO {
  return {
    id: ORDER_ID,
    invitationId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    invitationSlug: 'laras-bima',
    ownerId: 'ffffffff-1111-2222-3333-444444444444',
    kind: 'baru',
    tier: 'premium',
    previousTier: null,
    baseAmount: 149_000,
    creditAmount: 49_000,
    adminFee: 5_500,
    amount: 105_500,
    status: 'pending',
    note: null,
    reviewNote: null,
    reviewedAt: null,
    provider: null,
    providerRef: null,
    paidAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    proofs: [],
    ...overrides,
  };
}

describe('midtransSettings', () => {
  it('mati bila kunci server kosong', () => {
    const settings = midtransSettings({});
    expect(settings.enabled).toBe(false);
    expect(settings.snapBaseUrl).toContain('sandbox');
  });

  it('memakai URL produksi hanya bila MIDTRANS_IS_PRODUCTION=1', () => {
    expect(midtransSettings({ MIDTRANS_SERVER_KEY: 'x' }).snapBaseUrl).toContain('sandbox');
    expect(
      midtransSettings({ MIDTRANS_SERVER_KEY: 'x', MIDTRANS_IS_PRODUCTION: '1' }).snapBaseUrl,
    ).toBe('https://app.midtrans.com/snap/v1/transactions');
  });
});

describe('order_id penyedia', () => {
  it('bisa dibentuk dan dibaca kembali', () => {
    const ref = buildMidtransOrderId(ORDER_ID, 3);
    expect(ref).toBe(`UD-${ORDER_ID}-3`);
    expect(parseOrderIdFromProviderRef(ref)).toBe(ORDER_ID);
    expect(parseAttemptFromProviderRef(ref)).toBe(3);
  });

  it('menolak referensi milik sistem lain', () => {
    expect(parseOrderIdFromProviderRef('ORDER-123')).toBeNull();
    expect(parseOrderIdFromProviderRef('UD-bukan-uuid-1')).toBeNull();
  });
});

describe('tanda tangan notifikasi', () => {
  const base = {
    orderId: buildMidtransOrderId(ORDER_ID, 1),
    statusCode: '200',
    grossAmount: '105500.00',
    serverKey: SERVER_KEY,
  };

  it('menerima tanda tangan yang benar', () => {
    const signatureKey = midtransSignature(base);
    expect(
      isValidMidtransSignature(
        {
          orderId: base.orderId,
          statusCode: base.statusCode,
          grossAmount: base.grossAmount,
          signatureKey,
        },
        SERVER_KEY,
      ),
    ).toBe(true);
  });

  it('menolak tanda tangan salah, kosong, atau tanpa kunci', () => {
    const valid = midtransSignature(base);
    const wrong = valid.replace(/.$/, (char) => (char === 'a' ? 'b' : 'a'));
    expect(
      isValidMidtransSignature(
        {
          orderId: base.orderId,
          statusCode: base.statusCode,
          grossAmount: base.grossAmount,
          signatureKey: wrong,
        },
        SERVER_KEY,
      ),
    ).toBe(false);
    expect(
      isValidMidtransSignature(
        {
          orderId: base.orderId,
          statusCode: base.statusCode,
          grossAmount: base.grossAmount,
          signatureKey: '',
        },
        SERVER_KEY,
      ),
    ).toBe(false);
    expect(
      isValidMidtransSignature(
        {
          orderId: base.orderId,
          statusCode: base.statusCode,
          grossAmount: base.grossAmount,
          signatureKey: valid,
        },
        '',
      ),
    ).toBe(false);
  });

  it('berubah bila nominal diubah (anti manipulasi)', () => {
    const signatureKey = midtransSignature(base);
    expect(
      isValidMidtransSignature(
        {
          orderId: base.orderId,
          statusCode: base.statusCode,
          grossAmount: '1.00',
          signatureKey,
        },
        SERVER_KEY,
      ),
    ).toBe(false);
  });
});

describe('interpretMidtransNotification', () => {
  it('settlement dan capture-accept dianggap lunas', () => {
    expect(interpretMidtransNotification({ transactionStatus: 'settlement' })).toBe('approved');
    expect(
      interpretMidtransNotification({ transactionStatus: 'capture', fraudStatus: 'accept' }),
    ).toBe('approved');
  });

  it('capture challenge dan pending ditahan', () => {
    expect(
      interpretMidtransNotification({ transactionStatus: 'capture', fraudStatus: 'challenge' }),
    ).toBe('waiting');
    expect(interpretMidtransNotification({ transactionStatus: 'pending' })).toBe('waiting');
  });

  it('deny/cancel/expire/failure dianggap gagal', () => {
    for (const status of ['deny', 'cancel', 'expire', 'failure']) {
      expect(interpretMidtransNotification({ transactionStatus: status })).toBe('rejected');
    }
  });

  it('refund dan status tak dikenal tidak mengubah apa pun', () => {
    expect(interpretMidtransNotification({ transactionStatus: 'refund' })).toBe('ignored');
    expect(interpretMidtransNotification({ transactionStatus: 'aneh' })).toBe('ignored');
  });
});

describe('nominal', () => {
  it('membaca string rupiah Midtrans', () => {
    expect(parseGrossAmount('105500.00')).toBe(105_500);
    expect(parseGrossAmount('105.500,00')).toBeNull();
    expect(parseGrossAmount('')).toBeNull();
    expect(parseGrossAmount(undefined)).toBeNull();
  });

  it('hanya cocok bila sama dengan tagihan order', () => {
    expect(amountMatchesOrder(order(), '105500.00')).toBe(true);
    expect(amountMatchesOrder(order(), '105501.00')).toBe(false);
    expect(amountMatchesOrder(order(), null)).toBe(false);
  });
});

describe('snapItems & snapRequestBody', () => {
  it('paket + potongan upgrade + biaya admin = total order', () => {
    const items = snapItems(order(), 'Premium');
    expect(items.map((item) => item.price)).toEqual([149_000, -49_000, 5_500]);
    expect(items.reduce((sum, item) => sum + item.price, 0)).toBe(order().amount);
  });

  it('body memakai order_id berpercobaan dan total yang benar', () => {
    const body = snapRequestBody({
      order: order(),
      planLabel: 'Premium',
      attempt: 2,
      customer: { name: 'Laras', email: 'laras@example.com' },
      finishUrl: 'https://contoh.test/configuration/abc/activate',
    });
    expect(body.transaction_details.order_id).toBe(`UD-${ORDER_ID}-2`);
    expect(body.transaction_details.gross_amount).toBe(105_500);
    expect(body.customer_details?.email).toBe('laras@example.com');
    expect(body.callbacks?.finish).toContain('/activate');
  });

  it('order tanpa potongan tidak menambah baris negatif', () => {
    const body = snapRequestBody({
      order: order({ creditAmount: 0, amount: 154_500 }),
      planLabel: 'Premium',
      attempt: 1,
    });
    expect(body.item_details.some((item) => item.price < 0)).toBe(false);
    expect(body.transaction_details.gross_amount).toBe(154_500);
  });
});

describe('createSnapTransaction', () => {
  const settings = midtransSettings({ MIDTRANS_SERVER_KEY: SERVER_KEY });
  const body = snapRequestBody({ order: order(), planLabel: 'Premium', attempt: 1 });

  it('gagal jelas tanpa kunci', async () => {
    const result = await createSnapTransaction({
      settings: midtransSettings({}),
      body,
      fetchImpl: (async () => new Response('{}')) as unknown as typeof fetch,
    });
    expect(result).toMatchObject({ ok: false, code: 'not_configured' });
  });

  it('mengirim basic auth dan mengembalikan token', async () => {
    let captured: { url: string; init?: RequestInit } | null = null;
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      captured = { url, init };
      return new Response(
        JSON.stringify({ token: 'snap-token', redirect_url: 'https://app.sandbox.midtrans.com/x' }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      );
    }) as unknown as typeof fetch;

    const result = await createSnapTransaction({ settings, body, fetchImpl });
    expect(result).toMatchObject({ ok: true, token: 'snap-token' });
    expect(captured!.url).toContain('sandbox.midtrans.com');
    const headers = captured!.init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe(`Basic ${Buffer.from(`${SERVER_KEY}:`).toString('base64')}`);
  });

  it('melaporkan galat penyedia tanpa membocorkan kunci', async () => {
    const fetchImpl = (async () =>
      new Response('{"error_messages":["bad"]}', { status: 401 })) as unknown as typeof fetch;
    const result = await createSnapTransaction({ settings, body, fetchImpl });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('provider_error');
      expect(result.message).toContain('401');
      expect(result.message).not.toContain(SERVER_KEY);
    }
  });

  it('menolak respons tanpa token', async () => {
    const fetchImpl = (async () => new Response('{}', { status: 200 })) as unknown as typeof fetch;
    const result = await createSnapTransaction({ settings, body, fetchImpl });
    expect(result).toMatchObject({ ok: false, code: 'invalid_response' });
  });

  it('menangani kegagalan jaringan', async () => {
    const fetchImpl = (async () => {
      throw new Error('ECONNRESET');
    }) as unknown as typeof fetch;
    const result = await createSnapTransaction({ settings, body, fetchImpl });
    expect(result).toMatchObject({ ok: false, code: 'provider_error' });
  });
});
