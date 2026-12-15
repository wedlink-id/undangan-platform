import { describe, expect, it } from 'vitest';
import {
  normalizeGuestCode,
  resolvePublicInvitationView,
  shouldTrackOpen,
} from '@/features/invitations/public-view';
import { buildInvitationMetadata } from '@/lib/seo/metadata';
import { createMockRepositories } from '@/lib/repositories/mock';
import { INVITATION_ID } from '@/lib/repositories/mock/data';

const repositories = createMockRepositories();

async function getInvitation() {
  const invitation = await repositories.invitations.getPublic('laras-bima');
  if (!invitation) throw new Error('seed undangan tidak ditemukan');
  return invitation;
}

describe('resolvePublicInvitationView', () => {
  it('kode tamu valid → undangan personal dengan nama tamu', async () => {
    const invitation = await getInvitation();
    const guest = await repositories.guests.getByCode(invitation.id, 'budi-x5');
    const view = resolvePublicInvitationView({ invitation, guest });

    expect(view.isPersonal).toBe(true);
    expect(view.guestName).toBe('Bapak Budi Santoso');
    expect(view.guest?.code).toBe('budi-x5');
  });

  it('kode tamu salah → undangan umum tanpa nama (bukan error)', async () => {
    const invitation = await getInvitation();
    const guest = await repositories.guests.getByCode(invitation.id, 'kode-ngawur');
    const view = resolvePublicInvitationView({ invitation, guest });

    expect(view.isPersonal).toBe(false);
    expect(view.guest).toBeUndefined();
    expect(view.guestName).toBeUndefined();
  });

  it('?to=Nama → sapaan nama saja, tanpa data/RSVP tamu', async () => {
    const invitation = await getInvitation();
    const view = resolvePublicInvitationView({
      invitation,
      guest: null,
      toParam: '  Budi Santoso ',
    });

    expect(view.isPersonal).toBe(false);
    expect(view.guest).toBeUndefined();
    expect(view.guestName).toBe('Budi Santoso');
  });

  it('menerapkan content_override grup VIP (acara khusus)', async () => {
    const invitation = await getInvitation();
    const guest = await repositories.guests.getByCode(invitation.id, 'hendra-x8');
    const view = resolvePublicInvitationView({ invitation, guest });

    expect(view.guest?.groupId).not.toBeNull();
    expect(view.content.events).toHaveLength(1);
    expect(view.content.events[0]?.title).toBe('Akad Nikah (Khusus VIP)');
    // Konten utama tidak berubah (tanpa mutasi)
    expect(invitation.content.events).toHaveLength(2);
  });

  it('override grup juga mengatur bahasa dan visibilitas section (Fase 16)', async () => {
    const invitation = await getInvitation();
    const guest = await repositories.guests.getByCode(invitation.id, 'hendra-x8');
    const view = resolvePublicInvitationView({
      invitation,
      guest: {
        ...guest!,
        contentOverride: {
          ...guest!.contentOverride,
          lang: 'en',
          sectionVisible: { gallery: false, gift: false },
        },
      },
    });

    expect(view.lang).toBe('en');
    expect(view.sectionVisible.gallery).toBe(false);
    expect(view.sectionVisible.gift).toBe(false);
    // Section lain tetap mengikuti undangan induk.
    expect(view.sectionVisible.cover).toBe(invitation.sectionVisible.cover);
    // Meta tidak bocor ke isi section.
    expect((view.content as Record<string, unknown>).lang).toBeUndefined();
    expect((view.content as Record<string, unknown>).sectionVisible).toBeUndefined();
  });

  it('tanpa override, bahasa & visibilitas section memakai undangan induk', async () => {
    const invitation = await getInvitation();
    const view = resolvePublicInvitationView({ invitation, guest: null });
    expect(view.lang).toBe(invitation.lang);
    expect(view.sectionVisible).toEqual(invitation.sectionVisible);
  });

  it('grup tanpa override tetap memakai konten utama', async () => {
    const invitation = await getInvitation();
    const guest = await repositories.guests.getByCode(invitation.id, 'sutrisno-x1');
    const view = resolvePublicInvitationView({ invitation, guest });

    expect(view.content.events).toHaveLength(2);
  });

  it('membatasi panjang ?to dan mengabaikan spasi', async () => {
    const invitation = await getInvitation();
    const view = resolvePublicInvitationView({
      invitation,
      guest: null,
      toParam: 'a'.repeat(300),
    });
    expect(view.guestName?.length).toBe(120);
  });

  it('tanpa kode & tanpa ?to → undangan umum', async () => {
    const invitation = await getInvitation();
    const view = resolvePublicInvitationView({ invitation, guest: null, toParam: '   ' });
    expect(view.guestName).toBeUndefined();
    expect(view.isPersonal).toBe(false);
  });
});

describe('normalizeGuestCode', () => {
  it('menormalkan huruf besar & spasi, menolak kode terlalu pendek', () => {
    expect(normalizeGuestCode(' BUDI-X5 ')).toBe('budi-x5');
    expect(normalizeGuestCode('abc')).toBeUndefined();
    expect(normalizeGuestCode(undefined)).toBeUndefined();
    expect(normalizeGuestCode('x'.repeat(80))).toBeUndefined();
  });

  it('men-decode URL-encoded code', () => {
    expect(normalizeGuestCode('budi%2Dx5')).toBe('budi-x5');
  });
});

describe('shouldTrackOpen', () => {
  it('tidak mencatat saat pratinjau atau pemilik yang membuka', () => {
    expect(shouldTrackOpen({ isPreview: false, isOwner: false })).toBe(true);
    expect(shouldTrackOpen({ isPreview: true, isOwner: false })).toBe(false);
    expect(shouldTrackOpen({ isPreview: false, isOwner: true })).toBe(false);
  });
});

describe('metadata undangan', () => {
  it('judul, deskripsi, canonical, dan OG image dinamis', async () => {
    const invitation = await getInvitation();
    const metadata = buildInvitationMetadata(invitation, {
      slug: 'laras-bima',
      appUrl: 'https://undangan.test',
    });

    // `absolute` agar template root layout tidak menambahkan suffix.
    expect(metadata.title).toEqual({ absolute: 'The Wedding of Laras & Bima' });
    expect(String(metadata.description)).toContain('Bandung');
    expect(metadata.alternates?.canonical).toBe('https://undangan.test/laras-bima');

    const og = metadata.openGraph;
    expect(og && 'images' in og ? og.images : null).toBeTruthy();
    const images = og && 'images' in og ? (og.images as Array<{ url: string }>) : [];
    expect(images[0]?.url).toBe('https://undangan.test/api/og?slug=laras-bima');
    expect(images[0]).toMatchObject({ width: 1200, height: 630 });
  });

  it('noindex secara default, index bila pemilik mengizinkan', async () => {
    const invitation = await getInvitation();
    const priv = buildInvitationMetadata(invitation, {
      slug: 'laras-bima',
      appUrl: 'https://x.test',
    });
    expect(priv.robots).toMatchObject({ index: false, follow: false });

    const publik = buildInvitationMetadata(
      { ...invitation, isIndexable: true },
      { slug: 'laras-bima', appUrl: 'https://x.test' },
    );
    expect(publik.robots).toMatchObject({ index: true, follow: true });
  });

  it('canonical menunjuk link personal saat ada kode tamu', async () => {
    const invitation = await getInvitation();
    const metadata = buildInvitationMetadata(invitation, {
      slug: 'laras-bima',
      guestCode: 'budi-x5',
      appUrl: 'https://x.test/',
    });
    expect(metadata.alternates?.canonical).toBe('https://x.test/laras-bima/budi-x5');
  });
});

describe('tracking kunjungan (repository)', () => {
  it('mencatat kunjungan tanpa mengubah data tamu lainnya', async () => {
    const invitation = await getInvitation();
    const before = await repositories.guests.getByCode(invitation.id, 'budi-x5');
    await repositories.guests.trackOpen('laras-bima', 'budi-x5');
    const after = await repositories.guests.getByCode(invitation.id, 'budi-x5');
    expect(after?.id).toBe(before?.id);
    expect(after?.rsvpStatus).toBe(before?.rsvpStatus);
    expect(invitation.id).toBe(INVITATION_ID);
  });
});
