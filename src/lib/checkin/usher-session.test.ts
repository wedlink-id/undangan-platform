import { describe, expect, it } from 'vitest';
import { USHER_TTL_SECONDS, createUsherToken, verifyUsherToken } from '@/lib/checkin/usher-session';

describe('token sesi usher', () => {
  it('membuat token yang bisa diverifikasi kembali', () => {
    const token = createUsherToken({ invitationId: 'inv-1', name: 'Rina' });
    const session = verifyUsherToken(token);
    expect(session).toMatchObject({ invitationId: 'inv-1', name: 'Rina' });
    expect(session?.exp).toBeGreaterThan(Date.now() / 1000);
  });

  it('menolak token kedaluwarsa', () => {
    const now = 1_700_000_000;
    const token = createUsherToken({ invitationId: 'inv-1', name: '' }, { now, ttlSeconds: 60 });
    expect(verifyUsherToken(token, now + 30)).not.toBeNull();
    expect(verifyUsherToken(token, now + 61)).toBeNull();
  });

  it('menolak token yang diubah atau tanda tangan salah', () => {
    const token = createUsherToken({ invitationId: 'inv-1', name: 'Rina' });
    const [payload] = token.split('.');
    const forged = Buffer.from(
      JSON.stringify({ invitationId: 'inv-2', name: 'Rina', exp: Date.now() / 1000 + 600 }),
    ).toString('base64url');
    expect(verifyUsherToken(`${forged}.${token.split('.')[1]}`)).toBeNull();
    expect(verifyUsherToken(`${payload}.deadbeef`)).toBeNull();
    expect(verifyUsherToken('')).toBeNull();
    expect(verifyUsherToken(undefined)).toBeNull();
  });

  it('memakai masa berlaku 12 jam secara bawaan', () => {
    const now = 1_700_000_000;
    const token = createUsherToken({ invitationId: 'inv-1', name: '' }, { now });
    const session = verifyUsherToken(token, now + 1);
    expect(session?.exp).toBe(now + USHER_TTL_SECONDS);
  });
});
