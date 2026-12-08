import { afterEach, describe, expect, it } from 'vitest';
import { getEmailOutbox, resetEmailOutbox, sendEmail, sendOrderDecisionEmail } from '@/lib/email';

afterEach(() => {
  resetEmailOutbox();
  delete process.env.RESEND_API_KEY;
  delete process.env.RESEND_FROM;
});

describe('email adapter', () => {
  it('tanpa RESEND_API_KEY, email masuk outbox lokal', async () => {
    const result = await sendEmail({ to: 'tamu@example.com', subject: 'Halo', text: 'Isi' });
    expect(result.provider).toBe('outbox');
    expect(getEmailOutbox()).toHaveLength(1);
    expect(getEmailOutbox()[0]?.to).toBe('tamu@example.com');
  });

  it('alamat email tidak valid tidak dikirim dan tidak masuk outbox', async () => {
    const result = await sendEmail({ to: 'bukan-email', subject: 'Halo', text: 'Isi' });
    expect(result.provider).toBe('outbox');
    expect(result.error).toContain('tidak valid');
    expect(getEmailOutbox()).toHaveLength(0);
  });

  it('kunci ada tetapi RESEND_FROM kosong → outbox dengan catatan', async () => {
    process.env.RESEND_API_KEY = 're_test_123';
    const result = await sendEmail({ to: 'tamu@example.com', subject: 'Halo', text: 'Isi' });
    expect(result.provider).toBe('outbox');
    expect(result.error).toContain('RESEND_FROM');
  });

  it('email order disetujui memuat tautan undangan dan nominal', async () => {
    const result = await sendOrderDecisionEmail({
      to: 'pemilik@example.com',
      name: 'Laras',
      invitationSlug: 'laras-bima',
      tier: 'premium',
      amount: 160000,
      decision: 'approved',
      appUrl: 'https://undangandigital.id/',
    });
    expect(result.provider).toBe('outbox');
    const mail = getEmailOutbox()[0];
    expect(mail?.subject).toContain('aktif');
    expect(mail?.text).toContain('https://undangandigital.id/laras-bima');
    expect(mail?.text).toContain('160.000');
  });

  it('email penolakan memuat alasan admin bila ada', async () => {
    await sendOrderDecisionEmail({
      to: 'pemilik@example.com',
      name: 'Bima',
      invitationSlug: 'laras-bima',
      tier: 'basic',
      amount: 50000,
      decision: 'rejected',
      note: 'Bukti transfer tidak terbaca.',
      appUrl: 'https://undangandigital.id',
    });
    const mail = getEmailOutbox()[0];
    expect(mail?.subject).toContain('perlu diperiksa');
    expect(mail?.text).toContain('Bukti transfer tidak terbaca.');
  });

  it('outbox tidak menumpuk tanpa batas', async () => {
    for (let index = 0; index < 60; index += 1) {
      await sendEmail({ to: `tamu${index}@example.com`, subject: 'Halo', text: 'Isi' });
    }
    expect(getEmailOutbox().length).toBeLessThanOrEqual(50);
  });
});
