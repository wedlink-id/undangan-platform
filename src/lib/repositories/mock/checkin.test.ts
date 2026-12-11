import { describe, expect, it } from 'vitest';
import { createMockRepositories } from '@/lib/repositories/mock';
import { CLIENT_B_ID, CLIENT_ID, INVITATION_ID } from '@/lib/repositories/mock/data';

const client = { id: CLIENT_ID, role: 'client' as const };
const clientB = { id: CLIENT_B_ID, role: 'client' as const };

async function guestWithToken() {
  const repositories = createMockRepositories();
  const guests = await repositories.guests.list(client, INVITATION_ID);
  const guest = guests[0];
  if (!guest) throw new Error('tamu contoh tidak ada');
  return { repositories, guest };
}

describe('check-in (mock)', () => {
  it('mencatat kehadiran lewat token QR dan memberi nomor kedatangan', async () => {
    const { repositories, guest } = await guestWithToken();

    const first = await repositories.checkin.record(client, {
      invitationId: INVITATION_ID,
      qrToken: guest.qrToken.toUpperCase(),
      method: 'qr',
      usherName: 'Rani',
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.entry.arrivalNo).toBe(1);
    expect(first.entry.guestId).toBe(guest.id);
    expect(first.entry.usherName).toBe('Rani');

    const second = await repositories.checkin.record(client, {
      invitationId: INVITATION_ID,
      guestId: guest.id,
      method: 'cari',
    });
    expect(second).toMatchObject({ ok: false, code: 'sudah-checkin' });
  });

  it('menolak token asing dan menolak jumlah orang melebihi batas', async () => {
    const { repositories, guest } = await guestWithToken();

    await expect(
      repositories.checkin.record(client, {
        invitationId: INVITATION_ID,
        qrToken: 'f'.repeat(32),
        method: 'qr',
      }),
    ).resolves.toMatchObject({ ok: false, code: 'not_found' });

    await expect(
      repositories.checkin.record(client, {
        invitationId: INVITATION_ID,
        guestId: guest.id,
        method: 'cari',
        pax: guest.paxLimit + 1,
      }),
    ).resolves.toMatchObject({ ok: false, code: 'pax-tidak-valid' });
  });

  it('meringkas kehadiran per undangan dan tidak bocor ke tenant lain', async () => {
    const { repositories, guest } = await guestWithToken();
    await repositories.checkin.record(client, {
      invitationId: INVITATION_ID,
      guestId: guest.id,
      method: 'manual',
      pax: 2,
    });

    await expect(repositories.checkin.summary(client, INVITATION_ID)).resolves.toMatchObject({
      checkedIn: 1,
      totalPax: 2,
    });

    await expect(repositories.checkin.list(clientB, INVITATION_ID)).rejects.toThrow(
      /tidak punya akses/i,
    );
  });

  it('mengembalikan tamu dari token QR hanya untuk undangan yang benar', async () => {
    const { repositories, guest } = await guestWithToken();
    await expect(
      repositories.checkin.findByQrToken(client, INVITATION_ID, guest.qrToken),
    ).resolves.toMatchObject({ id: guest.id });
    await expect(
      repositories.checkin.findByQrToken(client, INVITATION_ID, 'bukan-token'),
    ).resolves.toBeNull();
  });
});

describe('PIN usher (mock)', () => {
  it('menyimpan hash PIN dan hanya pemilik yang boleh mengubahnya', async () => {
    const repositories = createMockRepositories();
    expect(await repositories.invitations.getUsherPinHash(INVITATION_ID)).toBeNull();

    const saved = await repositories.invitations.setUsherPin(client, INVITATION_ID, 'hash-abc');
    expect(saved).toBe(true);
    expect(await repositories.invitations.getUsherPinHash(INVITATION_ID)).toBe('hash-abc');

    await expect(
      repositories.invitations.setUsherPin(clientB, INVITATION_ID, 'hash-palsu'),
    ).rejects.toThrow(/akses/i);
    expect(await repositories.invitations.getUsherPinHash(INVITATION_ID)).toBe('hash-abc');
  });

  it('menghapus PIN dengan nilai null', async () => {
    const repositories = createMockRepositories();
    await repositories.invitations.setUsherPin(client, INVITATION_ID, 'hash-abc');
    await repositories.invitations.setUsherPin(client, INVITATION_ID, null);
    expect(await repositories.invitations.getUsherPinHash(INVITATION_ID)).toBeNull();
  });
});
