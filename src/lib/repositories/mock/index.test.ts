import { afterEach, describe, expect, it, vi } from 'vitest';
import { VERSION_LIMIT } from '@/lib/invitations/versions';
import { createMockRepositories } from '@/lib/repositories/mock';
import { RepositoryError } from '@/lib/repositories/types';
import {
  CLIENT_B_ID,
  CLIENT_ID,
  INVITATION_B_ID,
  INVITATION_ID,
  RESELLER_ID,
  SUPER_ADMIN_ID,
} from '@/lib/repositories/mock/data';
import { contentSchema } from '@/lib/zod-schemas/content';

const actor = (id: string, role: 'client' | 'reseller' | 'super_admin') => ({ id, role });

describe('repository mock — isolasi tenant', () => {
  it('client hanya melihat undangannya sendiri', async () => {
    const repo = createMockRepositories();
    const clientA = await repo.invitations.list(actor(CLIENT_ID, 'client'));
    const clientB = await repo.invitations.list(actor(CLIENT_B_ID, 'client'));

    expect(clientA.map((i) => i.slug).sort()).toEqual(['laras-bima', 'tema-uji']);
    expect(clientB.map((i) => i.slug)).toEqual(['rina-dito']);
  });

  it('client tidak bisa mengambil undangan tenant lain lewat id/slug', async () => {
    const repo = createMockRepositories();
    const clientA = actor(CLIENT_ID, 'client');
    expect(await repo.invitations.get(clientA, INVITATION_B_ID)).toBeNull();
    expect(await repo.invitations.getBySlug(clientA, 'rina-dito')).toBeNull();
  });

  it('reseller melihat undangan client di bawahnya, super admin melihat semua', async () => {
    const repo = createMockRepositories();
    const reseller = await repo.invitations.list(actor(RESELLER_ID, 'reseller'));
    const admin = await repo.invitations.list(actor(SUPER_ADMIN_ID, 'super_admin'));
    expect(reseller).toHaveLength(3);
    expect(admin).toHaveLength(3);
  });

  it('client tidak bisa membaca/menghapus tamu tenant lain', async () => {
    const repo = createMockRepositories();
    await expect(repo.guests.list(actor(CLIENT_ID, 'client'), INVITATION_B_ID)).rejects.toThrow(
      RepositoryError,
    );
    await expect(
      repo.guests.list(actor(CLIENT_ID, 'client'), INVITATION_B_ID),
    ).rejects.toMatchObject({ code: 'forbidden' });
  });
});

describe('repository mock — undangan & ganti tema', () => {
  it('ganti tema tidak mengubah konten', async () => {
    const repo = createMockRepositories();
    const clientA = actor(CLIENT_ID, 'client');
    const before = await repo.invitations.get(clientA, INVITATION_ID);
    expect(before?.themeSlug).toBe('minimal-mono');

    await repo.invitations.updateTheme(clientA, INVITATION_ID, 'rose-garden');
    const after = await repo.invitations.get(clientA, INVITATION_ID);

    expect(after?.themeSlug).toBe('rose-garden');
    expect(after?.content.couple.bride.name).toBe('Laras');
    expect(after?.content.events).toHaveLength(2);
  });

  it('menyimpan konten hasil edit dan menormalkannya lewat Zod', async () => {
    const repo = createMockRepositories();
    const clientA = actor(CLIENT_ID, 'client');
    await repo.invitations.updateContent(
      clientA,
      INVITATION_ID,
      contentSchema.parse({
        couple: { bride: { name: 'Laras Ayu' } },
      }),
    );
    const updated = await repo.invitations.get(clientA, INVITATION_ID);
    expect(updated?.content.couple.bride.name).toBe('Laras Ayu');
    expect(updated?.content.quote.text).toBe('');
  });

  it('menolak slug duplikat', async () => {
    const repo = createMockRepositories();
    await expect(
      repo.invitations.create(actor(CLIENT_ID, 'client'), {
        slug: 'laras-bima',
        themeSlug: 'minimal-mono',
        plan: 'basic',
        lang: 'id',
        ownerId: CLIENT_ID,
        content: contentSchema.parse({}),
      }),
    ).rejects.toMatchObject({ code: 'duplicate' });
  });

  it('draft tidak tampil ke publik, undangan aktif tampil', async () => {
    const repo = createMockRepositories();
    await repo.invitations.create(actor(CLIENT_ID, 'client'), {
      slug: 'draft-baru',
      themeSlug: 'minimal-mono',
      plan: 'basic',
      lang: 'id',
      ownerId: CLIENT_ID,
      content: contentSchema.parse({}),
    });

    expect(await repo.invitations.getPublic('draft-baru')).toBeNull();
    const published = await repo.invitations.getPublic('laras-bima');
    expect(published?.slug).toBe('laras-bima');
    expect(published?.content.couple.groom.name).toBe('Bima');
  });
});

describe('repository mock — tamu & link personal', () => {
  it('mengambil tamu dari kode link personal', async () => {
    const repo = createMockRepositories();
    const guest = await repo.guests.getByCode(INVITATION_ID, 'budi-x5');
    expect(guest?.name).toBe('Bapak Budi Santoso');

    const wrong = await repo.guests.getByCode(INVITATION_ID, 'kode-ngawur');
    expect(wrong).toBeNull();
  });

  it('menolak RSVP melebihi pax limit', async () => {
    const repo = createMockRepositories();
    await expect(
      repo.guests.submitRsvp({
        invitationId: INVITATION_ID,
        code: 'budi-x5',
        status: 'hadir',
        pax: 3,
      }),
    ).rejects.toMatchObject({ code: 'invalid' });
  });

  it('menyimpan RSVP yang sah', async () => {
    const repo = createMockRepositories();
    const updated = await repo.guests.submitRsvp({
      invitationId: INVITATION_ID,
      code: 'budi-x5',
      status: 'hadir',
      pax: 2,
    });
    expect(updated?.rsvpStatus).toBe('hadir');
    expect(updated?.rsvpPax).toBe(2);
  });

  it('mendeteksi duplikat nama tamu', async () => {
    const repo = createMockRepositories();
    await expect(
      repo.guests.add(actor(CLIENT_ID, 'client'), {
        invitationId: INVITATION_ID,
        name: 'bapak budi santoso',
      }),
    ).rejects.toMatchObject({ code: 'duplicate' });
  });
});

describe('repository mock — ucapan', () => {
  it('publik hanya melihat ucapan yang disetujui', async () => {
    const repo = createMockRepositories();
    const clientA = actor(CLIENT_ID, 'client');
    const list = await repo.wishes.listAll(clientA, INVITATION_ID);
    expect(list).toHaveLength(1);

    await repo.wishes.moderate(clientA, list[0]!.id, false);
    expect((await repo.wishes.listApprovedPage(INVITATION_ID)).items).toHaveLength(0);
  });

  it('client tidak bisa memoderasi ucapan tenant lain', async () => {
    const repo = createMockRepositories();
    const clientB = actor(CLIENT_B_ID, 'client');
    await expect(
      repo.wishes.moderate(clientB, 'cccccccc-0000-4000-8000-000000000001', false),
    ).rejects.toMatchObject({ code: 'forbidden' });
  });

  it('menolak ucapan terlalu panjang', async () => {
    const repo = createMockRepositories();
    await expect(
      repo.wishes.create({
        invitationId: INVITATION_ID,
        name: 'Tamu',
        message: 'x'.repeat(501),
      }),
    ).rejects.toMatchObject({ code: 'invalid' });
  });
});

describe('repository mock — paket & tema', () => {
  it('menyediakan 4 paket dengan kuota dari data', async () => {
    const repo = createMockRepositories();
    const plans = await repo.plans.listActive();
    expect(plans.map((p) => p.tier)).toEqual(['basic', 'premium', 'eksklusif', 'luxury']);
    // docs/13 §1: Basic tanpa link nama tamu, Premium 100, lainnya tanpa batas.
    expect(plans[0]?.guestLimit).toBe(0);
    expect(plans[1]?.guestLimit).toBe(100);
    expect(await repo.plans.get('luxury')).toMatchObject({ galleryLimit: 20, guestLimit: null });
  });

  it('hanya mengembalikan tema yang terbit', async () => {
    const repo = createMockRepositories();
    const themes = await repo.themes.listPublished();
    expect(themes.map((t) => t.slug)).toEqual([
      'minimal-mono',
      'rose-garden',
      'vintage-letter',
      'islami-geometric',
      'javanese-batik',
      'bali-ornament',
      'royal-gold',
      'dark-moody',
      'korean-polaroid',
      'starry-night',
      'beach-sunset',
      'rustic-wood',
    ]);
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('repository mock — ucapan: pagination, filter kata, moderasi', () => {
  it('menyajikan ucapan terbaru dulu dengan cursor pagination', async () => {
    const repo = createMockRepositories();
    vi.useFakeTimers();
    try {
      for (let index = 0; index < 3; index += 1) {
        vi.setSystemTime(new Date(Date.UTC(2026, 4, 1, 0, 0, index)));
        await repo.wishes.create({
          invitationId: INVITATION_ID,
          name: `Tamu ${index}`,
          message: `Ucapan nomor ${index}`,
        });
      }
    } finally {
      vi.useRealTimers();
    }

    const page1 = await repo.wishes.listApprovedPage(INVITATION_ID, { limit: 2 });
    expect(page1.items).toHaveLength(2);
    expect(page1.nextCursor).not.toBeNull();
    expect(page1.items[0]?.message).toBe('Ucapan nomor 2');

    const page2 = await repo.wishes.listApprovedPage(INVITATION_ID, {
      limit: 2,
      cursor: page1.nextCursor,
    });
    expect(page2.items).toHaveLength(2);
    const ids = new Set([...page1.items, ...page2.items].map((wish) => wish.id));
    expect(ids.size).toBe(4);
  });

  it('menolak ucapan yang berisi kata terlarang', async () => {
    const repo = createMockRepositories();
    await expect(
      repo.wishes.create({
        invitationId: INVITATION_ID,
        name: 'Tamu Nakal',
        message: 'Dasar goblok panitianya',
      }),
    ).rejects.toMatchObject({ code: 'blocked_word' });
  });

  it('hanya super admin yang bisa mengubah daftar kata, dan filter langsung berlaku', async () => {
    const repo = createMockRepositories();
    await expect(
      repo.moderation.addWord({ id: CLIENT_ID, role: 'client' }, 'judi'),
    ).rejects.toMatchObject({ code: 'forbidden' });

    await repo.moderation.addWord({ id: SUPER_ADMIN_ID, role: 'super_admin' }, 'judi');
    expect(await repo.moderation.listWords()).toContain('judi');

    await expect(
      repo.wishes.create({
        invitationId: INVITATION_ID,
        name: 'Promo',
        message: 'Ikuti judi online kami',
      }),
    ).rejects.toMatchObject({ code: 'blocked_word' });
  });
});

describe('repository mock — autosave & slug', () => {
  it('saveContent menolak versi yang sudah usang (konflik updated_at)', async () => {
    const repo = createMockRepositories();
    const client = actor(CLIENT_ID, 'client');
    const invitation = await repo.invitations.get(client, INVITATION_ID);
    if (!invitation) throw new Error('seed hilang');

    const first = await repo.invitations.saveContent(
      client,
      INVITATION_ID,
      invitation.content,
      invitation.updatedAt,
    );
    expect(first.ok).toBe(true);

    // Simulasi tab kedua yang masih memegang updatedAt lama.
    const stale = await repo.invitations.saveContent(
      client,
      INVITATION_ID,
      invitation.content,
      invitation.updatedAt,
    );
    expect(stale.ok).toBe(false);
    if (!stale.ok) {
      expect(stale.code).toBe('conflict');
      if (stale.code === 'conflict') {
        expect(stale.current.id).toBe(INVITATION_ID);
      }
    }
  });

  it('saveContent tanpa expectedUpdatedAt selalu menimpa (tombol "Simpan versi saya")', async () => {
    const repo = createMockRepositories();
    const client = actor(CLIENT_ID, 'client');
    const invitation = await repo.invitations.get(client, INVITATION_ID);
    if (!invitation) throw new Error('seed hilang');

    const result = await repo.invitations.saveContent(
      client,
      INVITATION_ID,
      invitation.content,
      null,
    );
    expect(result.ok).toBe(true);
  });

  it('klien lain tidak bisa menyimpan konten undangan ini', async () => {
    const repo = createMockRepositories();
    const other = actor(CLIENT_B_ID, 'client');
    const invitation = await repo.invitations.get(other, INVITATION_ID);
    expect(invitation).toBeNull();
    const result = await repo.invitations.saveContent(
      other,
      INVITATION_ID,
      contentSchema.parse({}),
      null,
    );
    expect(result.ok).toBe(false);
  });

  it('updateDesign menyimpan token dan menghormati versi', async () => {
    const repo = createMockRepositories();
    const client = actor(CLIENT_ID, 'client');
    const invitation = await repo.invitations.get(client, INVITATION_ID);
    if (!invitation) throw new Error('seed hilang');

    const saved = await repo.invitations.updateDesign(
      client,
      INVITATION_ID,
      { colors: { primary: '#112233' } },
      invitation.updatedAt,
    );
    expect(saved.ok).toBe(true);

    const updated = await repo.invitations.get(client, INVITATION_ID);
    expect(updated?.design.colors?.primary).toBe('#112233');
  });

  it('isSlugAvailable menghormati slug yang sudah dipakai & tidak peka huruf', async () => {
    const repo = createMockRepositories();
    expect(await repo.invitations.isSlugAvailable('laras-bima')).toBe(false);
    expect(await repo.invitations.isSlugAvailable('LARAS-BIMA')).toBe(false);
    expect(await repo.invitations.isSlugAvailable('slug-baru-2027')).toBe(true);
  });
});

describe('repository mock — tampilan & pengaturan', () => {
  it('ganti tema tidak menyentuh konten', async () => {
    const repo = createMockRepositories();
    const client = actor(CLIENT_ID, 'client');
    const before = await repo.invitations.get(client, INVITATION_ID);
    if (!before) throw new Error('seed hilang');

    await repo.invitations.updateTheme(client, INVITATION_ID, 'royal-gold');
    const after = await repo.invitations.get(client, INVITATION_ID);
    expect(after?.themeSlug).toBe('royal-gold');
    expect(after?.content).toEqual(before.content);
  });

  it('updateSettings mengganti slug & menolak slug terpakai', async () => {
    const repo = createMockRepositories();
    const client = actor(CLIENT_ID, 'client');

    const ok = await repo.invitations.updateSettings(client, INVITATION_ID, { slug: 'slug-baru' });
    expect(ok.ok).toBe(true);
    expect(await repo.invitations.getBySlug(client, 'slug-baru')).not.toBeNull();

    const duplicate = await repo.invitations.updateSettings(client, INVITATION_ID, {
      slug: 'rina-dito',
    });
    expect(duplicate).toMatchObject({ ok: false, code: 'duplicate_slug' });
  });

  it('updateSettings menyimpan bahasa, privasi, dan musik', async () => {
    const repo = createMockRepositories();
    const client = actor(CLIENT_ID, 'client');
    const result = await repo.invitations.updateSettings(client, INVITATION_ID, {
      lang: 'en',
      isIndexable: true,
      music: { url: '/audio/library/gentle-piano.mp3', title: 'Gentle Piano' },
    });
    expect(result.ok).toBe(true);
    const updated = await repo.invitations.get(client, INVITATION_ID);
    expect(updated?.lang).toBe('en');
    expect(updated?.isIndexable).toBe(true);
    expect(updated?.music.title).toBe('Gentle Piano');
  });

  it('duplikat menyalin konten dengan slug baru & status draf', async () => {
    const repo = createMockRepositories();
    const client = actor(CLIENT_ID, 'client');
    const source = await repo.invitations.get(client, INVITATION_ID);
    if (!source) throw new Error('seed hilang');

    const copy = await repo.invitations.duplicate(client, INVITATION_ID, 'laras-bima-copy');
    expect(copy.id).not.toBe(INVITATION_ID);
    expect(copy.slug).toBe('laras-bima-copy');
    expect(copy.status).toBe('draft');
    expect(copy.content).toEqual(source.content);
    expect(copy.ownerId).toBe(source.ownerId);
  });

  it('klien lain tidak bisa mengubah pengaturan atau menduplikat', async () => {
    const repo = createMockRepositories();
    const other = actor(CLIENT_B_ID, 'client');
    const settings = await repo.invitations.updateSettings(other, INVITATION_ID, {
      slug: 'curian',
    });
    expect(settings.ok).toBe(false);
    await expect(repo.invitations.duplicate(other, INVITATION_ID, 'curian-copy')).rejects.toThrow();
  });
});

describe('portofolio publik — wajib opt-in (docs/ROADMAP §5.4 no. 4)', () => {
  it('hanya mengembalikan undangan berizin pada tema yang sama', async () => {
    const repo = createMockRepositories();
    const minimal = await repo.invitations.listPortfolioByTheme('minimal-mono');
    const rose = await repo.invitations.listPortfolioByTheme('rose-garden');
    const none = await repo.invitations.listPortfolioByTheme('starry-night');

    expect(minimal.map((item) => item.slug)).toEqual(['laras-bima']);
    expect(rose.map((item) => item.slug)).toEqual(['rina-dito']);
    expect(none).toEqual([]);
  });

  it('tidak pernah mengirim data sensitif (hanya nama, tanggal, slug)', async () => {
    const repo = createMockRepositories();
    const [item] = await repo.invitations.listPortfolioByTheme('minimal-mono');
    expect(Object.keys(item ?? {}).sort()).toEqual(['brideName', 'eventDate', 'groomName', 'slug']);
  });

  it('pemilik bisa mencabut izin dan blok langsung kosong', async () => {
    const repo = createMockRepositories();
    const ok = await repo.invitations.setPortfolioConsent(
      actor(CLIENT_ID, 'client'),
      INVITATION_ID,
      false,
    );
    expect(ok).toBe(true);
    expect(await repo.invitations.listPortfolioByTheme('minimal-mono')).toEqual([]);
  });

  it('klien lain tidak bisa mengubah izin undangan orang', async () => {
    const repo = createMockRepositories();
    const ok = await repo.invitations.setPortfolioConsent(
      actor(CLIENT_B_ID, 'client'),
      INVITATION_ID,
      true,
    );
    expect(ok).toBe(false);
    // izin undangan tetap seperti semula (sudah true dari seed)
    expect((await repo.invitations.listPortfolioByTheme('minimal-mono')).length).toBe(1);
  });

  it('undangan tanpa izin tidak muncul meski aktif', async () => {
    const repo = createMockRepositories();
    const temaUji = await repo.invitations.get(
      actor(CLIENT_ID, 'client'),
      '77777777-7777-4777-8777-777777777777',
    );
    expect(temaUji?.status).toBe('active');
    expect(temaUji?.portfolioConsent ?? false).toBe(false);
    expect(await repo.invitations.listPortfolioByTheme('tema-tidak-dikenal')).toEqual([]);
  });
});

describe('repository mock — pembersihan draf (cron)', () => {
  it('hanya menghapus draf akun belum-terverifikasi yang lewat 7 hari', async () => {
    const repo = createMockRepositories();
    const clientA = actor(CLIENT_ID, 'client');

    // Draf baru milik client A (akun seed → terverifikasi) tidak boleh hilang.
    const before = await repo.invitations.list(clientA);
    const result = await repo.invitations.purgeStaleDrafts(new Date(Date.now() + 86_400_000));
    const after = await repo.invitations.list(clientA);

    expect(result.deleted).toBe(0);
    expect(result.slugs).toEqual([]);
    expect(after).toHaveLength(before.length);
  });

  it('tidak menyentuh undangan trial atau aktif', async () => {
    const repo = createMockRepositories();
    const admin = actor(SUPER_ADMIN_ID, 'super_admin');
    const all = await repo.invitations.list(admin);
    const kept = all.filter((item) => item.status !== 'draft').map((item) => item.slug);

    await repo.invitations.purgeStaleDrafts(new Date(Date.now() + 365 * 86_400_000));

    const remaining = (await repo.invitations.list(admin)).map((item) => item.slug);
    for (const slug of kept) expect(remaining).toContain(slug);
  });
});

describe('status WhatsApp per tamu (Q2)', () => {
  const client = { id: CLIENT_ID, role: 'client' as const };

  async function withPhoneGuest() {
    const repo = createMockRepositories();
    const guest = await repo.guests.add(client, {
      invitationId: INVITATION_ID,
      name: 'Ibu Sari',
      phone: '081200000099',
    });
    return { repo, guest };
  }

  it('menandai terkirim sekali, menolak kiriman ganda, dan bisa direset', async () => {
    const { repo, guest } = await withPhoneGuest();
    expect(guest.waStatus).toBe('belum');

    const sent = await repo.guests.setWaStatus(client, guest.id, 'terkirim');
    expect(sent.waStatus).toBe('terkirim');
    expect(sent.waStatusAt).toMatch(/\d{4}-\d{2}-\d{2}T/);

    await expect(repo.guests.setWaStatus(client, guest.id, 'terkirim')).rejects.toThrow(
      RepositoryError,
    );

    const reset = await repo.guests.setWaStatus(client, guest.id, 'tidak_terkirim');
    expect(reset.waStatus).toBe('tidak_terkirim');
    const again = await repo.guests.setWaStatus(client, guest.id, 'terkirim');
    expect(again.waStatus).toBe('terkirim');
  });

  it('tenant lain tidak bisa mengubah status tamu', async () => {
    const { repo, guest } = await withPhoneGuest();
    await expect(
      repo.guests.setWaStatus({ id: CLIENT_B_ID, role: 'client' }, guest.id, 'terkirim'),
    ).rejects.toThrow(RepositoryError);
  });
});

describe('tamu private (Fase 16)', () => {
  const client = actor(CLIENT_ID, 'client');

  it('tanpa kode, kode salah, dan kode valid berperilaku berbeda', async () => {
    const repo = createMockRepositories();
    await repo.invitations.setPrivate(client, INVITATION_ID, true);

    expect(await repo.invitations.getPublic('laras-bima')).toBeNull();
    expect(await repo.invitations.getPublic('laras-bima', 'kode-salah')).toBeNull();

    const guest = (await repo.guests.list(client, INVITATION_ID))[0];
    expect(guest).toBeTruthy();
    const opened = await repo.invitations.getPublic('laras-bima', guest!.code);
    expect(opened?.id).toBe(INVITATION_ID);
    expect(opened?.isPrivate).toBe(true);

    // Status privasi tetap terbaca tanpa isi (untuk halaman netral).
    expect(await repo.invitations.getPublicState('laras-bima')).toEqual({
      found: true,
      isPrivate: true,
    });
    expect(await repo.invitations.getPublicState('tidak-ada')).toEqual({
      found: false,
      isPrivate: false,
    });
  });

  it('undangan publik tetap terbuka setelah privasi dimatikan', async () => {
    const repo = createMockRepositories();
    await repo.invitations.setPrivate(client, INVITATION_ID, false);
    expect(await repo.invitations.getPublic('laras-bima')).not.toBeNull();
  });

  it('client lain dan anon tidak bisa mengubah privasi undangan bukan miliknya', async () => {
    const repo = createMockRepositories();
    await expect(
      repo.invitations.setPrivate(actor(CLIENT_B_ID, 'client'), INVITATION_ID, true),
    ).rejects.toThrow(RepositoryError);
  });
});

describe('riwayat versi undangan (Q4)', () => {
  const client = { id: CLIENT_ID, role: 'client' as const };

  it('menyimpan versi manual, versi aktivasi sekali, dan memulihkan tanpa menghapus tamu', async () => {
    const repo = createMockRepositories();
    const invitations = await repo.invitations.list(client);
    const invitation = invitations.find((item) => item.status === 'active') ?? invitations[0]!;
    const guestsBefore = await repo.guests.list(client, invitation.id);

    const manual = await repo.versions.create(client, invitation.id, { label: 'Sebelum ganti' });
    expect(manual.kind).toBe('manual');
    expect((await repo.versions.list(client, invitation.id)).map((v) => v.id)).toContain(manual.id);

    await repo.versions.ensureActivationVersion(client, invitation.id);
    await repo.versions.ensureActivationVersion(client, invitation.id);
    const activation = (await repo.versions.list(client, invitation.id)).filter(
      (v) => v.kind === 'activation',
    );
    expect(activation).toHaveLength(1);

    const before = await repo.invitations.get(client, invitation.id);
    await repo.invitations.updateContent(client, invitation.id, {
      ...before!.content,
      couple: {
        ...before!.content.couple,
        bride: { ...before!.content.couple.bride, name: 'BERUBAH' },
      },
    });
    const restored = await repo.versions.restore(client, manual.id);
    expect(restored.content.couple.bride.name).toBe(before!.content.couple.bride.name);

    const afterGuests = await repo.guests.list(client, invitation.id);
    expect(afterGuests).toHaveLength(guestsBefore.length);
    expect(
      (await repo.versions.list(client, invitation.id)).some((v) => v.kind === 'restore'),
    ).toBe(true);
  });

  it('menyimpan paling banyak 20 versi per undangan', async () => {
    const repo = createMockRepositories();
    const invitations = await repo.invitations.list(client);
    const invitation = invitations[0]!;

    let lastId = '';
    for (let index = 0; index < VERSION_LIMIT + 5; index += 1) {
      lastId = (await repo.versions.create(client, invitation.id, { label: `Versi ${index}` })).id;
    }

    const list = await repo.versions.list(client, invitation.id);
    expect(list).toHaveLength(VERSION_LIMIT);
    expect(list.map((version) => version.id)).toContain(lastId);
  });

  it('tenant lain tidak bisa membaca atau memulihkan versi', async () => {
    const repo = createMockRepositories();
    const invitations = await repo.invitations.list(client);
    const invitation = invitations[0]!;
    const version = await repo.versions.create(client, invitation.id, { label: 'Milik A' });

    await expect(
      repo.versions.list({ id: CLIENT_B_ID, role: 'client' }, invitation.id),
    ).rejects.toThrow(RepositoryError);
    await expect(
      repo.versions.restore({ id: CLIENT_B_ID, role: 'client' }, version.id),
    ).rejects.toThrow(RepositoryError);
  });
});

describe('domain kustom (Fase 18)', () => {
  const client = actor(CLIENT_ID, 'client');

  it('seed punya domain aktif yang bisa dipetakan dari host', async () => {
    const repo = createMockRepositories();
    expect(await repo.invitations.getSlugByDomain('undangan-laras.test')).toBe('laras-bima');
    expect(await repo.invitations.getSlugByDomain('UNDANGAN-LARAS.TEST')).toBe('laras-bima');
    expect(await repo.invitations.getPublicDomain('laras-bima')).toBe('undangan-laras.test');
  });

  it('domain yang belum/tidak aktif tidak dipetakan (fallback domain utama)', async () => {
    const repo = createMockRepositories();
    await repo.invitations.setDomain(client, INVITATION_ID, {
      host: 'undangan-laras.test',
      status: 'pending',
    });
    expect(await repo.invitations.getSlugByDomain('undangan-laras.test')).toBeNull();
    expect(await repo.invitations.getPublicDomain('laras-bima')).toBeNull();
    // Undangan tetap bisa dibuka lewat domain utama.
    expect(await repo.invitations.getPublic('laras-bima')).not.toBeNull();
  });

  it('status aktif memetakan host lagi, dan hapus domain mengembalikan none', async () => {
    const repo = createMockRepositories();
    await repo.invitations.setDomain(client, INVITATION_ID, {
      host: 'undangan-laras.test',
      status: 'active',
    });
    expect(await repo.invitations.getSlugByDomain('undangan-laras.test')).toBe('laras-bima');

    await repo.invitations.setDomain(client, INVITATION_ID, { host: null, status: 'none' });
    expect(await repo.invitations.getSlugByDomain('undangan-laras.test')).toBeNull();
    const invitation = await repo.invitations.get(client, INVITATION_ID);
    expect(invitation?.customDomain).toBeNull();
    expect(invitation?.domainStatus).toBe('none');
  });

  it('domain yang sama tidak bisa dipakai undangan lain', async () => {
    const repo = createMockRepositories();
    const other = actor(CLIENT_B_ID, 'client');
    await expect(
      repo.invitations.setDomain(other, INVITATION_B_ID, {
        host: 'undangan-laras.test',
        status: 'pending',
      }),
    ).rejects.toBeInstanceOf(RepositoryError);
  });

  it('client lain tidak boleh mengubah domain tenant lain', async () => {
    const repo = createMockRepositories();
    const other = actor(CLIENT_B_ID, 'client');
    await expect(
      repo.invitations.setDomain(other, INVITATION_ID, { host: 'x.test', status: 'pending' }),
    ).rejects.toBeInstanceOf(RepositoryError);
  });
});

describe('program vendor (Fase 19)', () => {
  const vendor = actor(RESELLER_ID, 'reseller');
  const otherVendor = actor('99999999-9999-4999-8999-999999999999', 'reseller');

  it('konfigurasi level & reward dapat diubah admin, vendor hanya membaca', async () => {
    const repo = createMockRepositories();
    const levels = await repo.vendors.getLevels();
    expect(levels[0]?.level).toBe('bronze');

    const admin = actor(SUPER_ADMIN_ID, 'super_admin');
    await repo.vendors.setLevels(admin, [
      { level: 'bronze', label: 'Bronze', minActive: 0, discountPct: 7 },
      { level: 'silver', label: 'Silver', minActive: 5, discountPct: 12 },
    ]);
    expect((await repo.vendors.getLevels())[0]?.discountPct).toBe(7);

    await expect(
      repo.vendors.setLevels(vendor, [
        { level: 'bronze', label: 'Bronze', minActive: 0, discountPct: 50 },
      ]),
    ).rejects.toBeInstanceOf(RepositoryError);
  });

  it('kuota: diterbitkan admin, dikurangi saat dipakai, kedaluwarsa tidak bisa dipakai', async () => {
    const repo = createMockRepositories();
    const admin = actor(SUPER_ADMIN_ID, 'super_admin');

    // Vendor tidak bisa mencetak kuota sendiri (paritas RLS insert admin).
    await expect(
      repo.vendors.buyBundle(vendor, {
        plan: 'premium',
        qty: 5,
        amountPaid: 0,
        expiresAt: null,
      }),
    ).rejects.toBeInstanceOf(RepositoryError);

    const bundle = await repo.vendors.buyBundle(admin, {
      vendorId: RESELLER_ID,
      plan: 'premium',
      qty: 2,
      amountPaid: 180_000,
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    });
    expect(bundle.remaining).toBe(2);

    expect(await repo.vendors.consumeBundle(vendor, bundle.id)).toBe(true);
    expect((await repo.vendors.listBundles(vendor))[0]?.remaining).toBe(1);

    const expired = await repo.vendors.buyBundle(admin, {
      vendorId: RESELLER_ID,
      plan: 'premium',
      qty: 1,
      amountPaid: 90_000,
      expiresAt: new Date(Date.now() - 1000).toISOString(),
    });
    expect(await repo.vendors.consumeBundle(vendor, expired.id)).toBe(false);
  });

  it('poin: idempoten per undangan, tidak bisa negatif, saldo ikut memperbarui vendor', async () => {
    const repo = createMockRepositories();
    const first = await repo.vendors.addPoints(vendor, {
      delta: 5_000,
      reason: 'activation',
      invitationId: INVITATION_ID,
      orderId: null,
    });
    expect(first?.delta).toBe(5_000);

    // Alasan + undangan sama → tidak dobel.
    const duplicate = await repo.vendors.addPoints(vendor, {
      delta: 5_000,
      reason: 'activation',
      invitationId: INVITATION_ID,
      orderId: null,
    });
    expect(duplicate).toBeNull();
    expect(await repo.vendors.pointsBalance(vendor)).toBe(5_000);

    // Saldo tidak boleh negatif.
    await expect(
      repo.vendors.addPoints(vendor, { delta: -9_000, reason: 'redeem' }),
    ).rejects.toBeInstanceOf(RepositoryError);

    await repo.vendors.addPoints(vendor, { delta: -2_000, reason: 'redeem' });
    expect(await repo.vendors.pointsBalance(vendor)).toBe(3_000);
    expect((await repo.vendors.getOwn(vendor))?.rewardPoints).toBe(3_000);
  });

  it('aktivasi vendor menaikkan level otomatis dan hanya dihitung sekali', async () => {
    const repo = createMockRepositories();
    const admin = actor(SUPER_ADMIN_ID, 'super_admin');
    await repo.vendors.setLevels(admin, [
      { level: 'bronze', label: 'Bronze', minActive: 0, discountPct: 0 },
      { level: 'silver', label: 'Silver', minActive: 1, discountPct: 5 },
    ]);

    const before = await repo.vendors.getOwn(vendor);
    const recorded = await repo.vendors.recordActivation(vendor, {
      invitationId: INVITATION_ID,
      orderId: null,
      plan: 'premium',
      basis: 100_000,
      discountPct: 0,
      pointsUsed: 0,
      awardPoints: 2_000,
      levelBefore: 'bronze',
    });
    expect(recorded.alreadyApplied).toBe(false);
    expect(recorded.activation?.levelAfter).toBe('silver');

    const again = await repo.vendors.recordActivation(vendor, {
      invitationId: INVITATION_ID,
      orderId: null,
      plan: 'premium',
      basis: 100_000,
      discountPct: 0,
      pointsUsed: 0,
      awardPoints: 2_000,
    });
    expect(again.alreadyApplied).toBe(true);

    const after = await repo.vendors.getOwn(vendor);
    expect(after?.activeInvitations).toBe((before?.activeInvitations ?? 0) + 1);
    expect(after?.level).toBe('silver');
    expect(after?.rewardPoints).toBe(0);
  });

  it('isolasi: vendor lain tidak bisa membaca kuota, poin, atau mengaktifkan undangan vendor A', async () => {
    const repo = createMockRepositories();
    const admin = actor(SUPER_ADMIN_ID, 'super_admin');
    await repo.vendors.buyBundle(admin, {
      vendorId: RESELLER_ID,
      plan: 'premium',
      qty: 1,
      amountPaid: 0,
      expiresAt: null,
    });
    await repo.vendors.addPoints(vendor, { delta: 1_000, reason: 'activation' });

    expect(await repo.vendors.listBundles(otherVendor)).toEqual([]);
    expect(await repo.vendors.pointsBalance(otherVendor)).toBe(0);
    expect(await repo.vendors.listPoints(otherVendor)).toEqual([]);
    expect(await repo.vendors.getActivation(otherVendor, INVITATION_ID)).toBeNull();

    await expect(
      repo.vendors.recordActivation(otherVendor, {
        invitationId: INVITATION_ID,
        plan: 'premium',
        basis: 0,
        discountPct: 0,
        pointsUsed: 0,
        awardPoints: 0,
      }),
    ).rejects.toBeInstanceOf(RepositoryError);
    await expect(repo.vendors.consumeBundle(otherVendor, 'tidak-ada')).resolves.toBe(false);
  });

  it('klien tidak bisa melihat harga modal (harga jual vendor) sama sekali', async () => {
    const repo = createMockRepositories();
    const admin = actor(SUPER_ADMIN_ID, 'super_admin');
    const client = actor(CLIENT_ID, 'client');
    await repo.vendors.setPrice(vendor, 'premium', 175_000);
    await repo.vendors.buyBundle(admin, {
      vendorId: RESELLER_ID,
      plan: 'premium',
      qty: 1,
      amountPaid: 0,
      expiresAt: null,
    });
    await repo.vendors.addPoints(vendor, { delta: 1_000, reason: 'activation' });

    // Repo vendor_prices hanya untuk vendor pemilik; klien mendapat daftar kosong.
    expect(await repo.vendors.listPrices(client)).toEqual([]);
    expect(await repo.vendors.getOwn(client)).toBeNull();
    expect(await repo.vendors.pointsBalance(client)).toBe(0);
    expect(await repo.vendors.listBundles(client)).toEqual([]);
    expect(await repo.vendors.listPoints(client)).toEqual([]);
    expect(await repo.vendors.getActivation(client, INVITATION_ID)).toBeNull();
  });
});

describe('aktivasi vendor tertutup kuota/poin (Fase 19)', () => {
  const vendor = actor(RESELLER_ID, 'reseller');

  /** Undangan trial milik klien vendor (dibuat lewat jalur vendor). */
  async function draftInvitation(repo: ReturnType<typeof createMockRepositories>, slug: string) {
    return repo.invitations.create(vendor, {
      slug,
      themeSlug: 'minimal-mono',
      plan: 'premium',
      lang: 'id',
      ownerId: CLIENT_B_ID,
      content: contentSchema.parse({}),
    });
  }

  it('completeIncluded: order lunas 0, undangan aktif, ditandai dibayar vendor', async () => {
    const repo = createMockRepositories();
    const draft = await draftInvitation(repo, 'vendor-baru-1');
    expect(draft.status).not.toBe('active');

    const order = await repo.orders.completeIncluded(vendor, {
      invitationId: draft.id,
      ownerId: draft.ownerId,
      tier: 'premium',
      note: 'Aktivasi memakai kuota vendor.',
    });
    expect(order.amount).toBe(0);
    expect(order.status).toBe('approved');

    const after = await repo.invitations.get(vendor, draft.id);
    expect(after?.status).toBe('active');
    expect(after?.plan).toBe('premium');
    expect(after?.activationPaidBy).toBe('vendor');
  });

  it('aktivasi tercatat sekali walau dipanggil berulang (idempoten)', async () => {
    const repo = createMockRepositories();
    const draft = await draftInvitation(repo, 'vendor-baru-2');
    const first = await repo.vendors.recordActivation(vendor, {
      invitationId: draft.id,
      orderId: null,
      plan: 'premium',
      basis: 90_000,
      discountPct: 10,
      pointsUsed: 0,
      awardPoints: 1_800,
    });
    const second = await repo.vendors.recordActivation(vendor, {
      invitationId: draft.id,
      orderId: null,
      plan: 'premium',
      basis: 90_000,
      discountPct: 10,
      pointsUsed: 0,
      awardPoints: 1_800,
    });
    expect(first.alreadyApplied).toBe(false);
    expect(second.alreadyApplied).toBe(true);
    expect(await repo.vendors.getActivation(vendor, draft.id)).not.toBeNull();
  });
});

describe('hardening — pendaftaran vendor menaikkan peran profil (Fase 19/24)', () => {
  it('ensureProfile idempoten tetapi mengubah client → reseller saat mendaftar vendor', async () => {
    const repo = createMockRepositories();
    const id = 'abababab-1111-4111-8111-111111111111';
    await repo.profiles.ensureProfile({
      id,
      fullName: 'Calon Vendor',
      email: 'calon-vendor@undangan.test',
      role: 'client',
    });
    expect((await repo.profiles.get(id))?.role).toBe('client');

    await repo.profiles.ensureProfile({
      id,
      fullName: 'Calon Vendor',
      email: 'calon-vendor@undangan.test',
      role: 'reseller',
    });
    expect((await repo.profiles.get(id))?.role).toBe('reseller');

    // Pemanggilan ulang tidak menurunkan peran.
    await repo.profiles.ensureProfile({
      id,
      fullName: 'Calon Vendor',
      email: 'calon-vendor@undangan.test',
      role: 'client',
    });
    expect((await repo.profiles.get(id))?.role).toBe('reseller');
  });
});
