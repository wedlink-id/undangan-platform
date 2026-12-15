import { describe, expect, it } from 'vitest';
import {
  WA_STATUS_FILTERS,
  WA_STATUS_LABEL,
  buildWaQueue,
  filterByWaStatus,
  isWaSendable,
  queuePosition,
  waQueueStats,
} from '@/lib/guests/queue';
import { waTemplateVars, renderWaTemplate } from '@/lib/guests/whatsapp';
import type { GuestDTO, InvitationDTO } from '@/types/dto';

function guest(overrides: Partial<GuestDTO> = {}): GuestDTO {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    invitationId: '55555555-5555-4555-8555-555555555555',
    groupId: null,
    name: 'Tamu',
    salutation: 'Bapak',
    phone: '081200000001',
    email: null,
    code: 'kode-1',
    qrToken: 'b'.repeat(32),
    waStatus: 'belum',
    waStatusAt: null,
    paxLimit: 2,
    rsvpStatus: 'pending',
    rsvpPax: null,
    contentOverride: {},
    openedAt: null,
    openCount: 0,
    ...overrides,
  };
}

describe('antrean WhatsApp', () => {
  it('hanya memasukkan tamu bernomor yang belum terkirim', () => {
    const queue = buildWaQueue([
      guest({ id: 'a' }),
      guest({ id: 'b', phone: null }),
      guest({ id: 'c', waStatus: 'terkirim' }),
      guest({ id: 'd', waStatus: 'tidak_terkirim' }),
    ]);
    expect(queue.map((item) => item.id)).toEqual(['a', 'd']);
  });

  it('membatasi antrean ke tamu yang dipilih', () => {
    const all = [guest({ id: 'a' }), guest({ id: 'b' }), guest({ id: 'c' })];
    expect(buildWaQueue(all, { ids: ['b', 'c'] }).map((item) => item.id)).toEqual(['b', 'c']);
    expect(buildWaQueue(all, { ids: [] }).map((item) => item.id)).toEqual(['a', 'b', 'c']);
  });

  it('tidak mengirim ulang tamu yang sudah ditandai pada sesi ini', () => {
    const all = [guest({ id: 'a' }), guest({ id: 'b' })];
    expect(buildWaQueue(all, { excludeIds: new Set(['a']) }).map((item) => item.id)).toEqual(['b']);
  });

  it('menghitung status dan nomor kosong', () => {
    const stats = waQueueStats([
      guest({ waStatus: 'terkirim' }),
      guest({ waStatus: 'terkirim' }),
      guest({ waStatus: 'tidak_terkirim' }),
      guest({ waStatus: 'belum' }),
      guest({ phone: '' }),
    ]);
    expect(stats).toEqual({ terkirim: 2, belum: 1, tidakTerkirim: 1, tanpaNomor: 1 });
  });

  it('isWaSendable menolak nomor kosong dan status terkirim', () => {
    expect(isWaSendable({ phone: '0812', waStatus: 'belum' })).toBe(true);
    expect(isWaSendable({ phone: '', waStatus: 'belum' })).toBe(false);
    expect(isWaSendable({ phone: '0812', waStatus: 'terkirim' })).toBe(false);
  });

  it('label posisi antrean aman untuk indeks di luar batas', () => {
    expect(queuePosition(0, 3)).toBe('Tamu 1 dari 3');
    expect(queuePosition(9, 3)).toBe('Tamu 3 dari 3');
    expect(queuePosition(0, 0)).toBe('Antrean kosong');
  });

  it('label status berbahasa Indonesia', () => {
    expect(WA_STATUS_LABEL.terkirim).toBe('Sudah dikirim');
  });
});

describe('variabel template WhatsApp', () => {
  const invitation = {
    slug: 'laras-bima',
    content: {
      couple: { bride: { name: 'Laras' }, groom: { name: 'Bima' } },
      events: [{ date: '2026-09-12', venue: 'Gedung Melati' }],
    },
  } as unknown as InvitationDTO;

  it('mengisi variabel docs/08 termasuk {pria} {wanita} {link_personal}', () => {
    const vars = waTemplateVars(
      invitation,
      guest({ name: 'Budi', salutation: '' }),
      'https://x.id',
    );
    const message = renderWaTemplate(
      '{salutation}|{nama}|{couple}|{pria}|{wanita}|{tanggal}|{lokasi}|{link_personal}',
      vars,
    );
    expect(message).toBe(
      'Bapak/Ibu/Saudara/i|Budi|Laras & Bima|Bima|Laras|2026-09-12|Gedung Melati|https://x.id/laras-bima/kode-1',
    );
  });

  it('variabel tak dikenal dibiarkan apa adanya', () => {
    expect(renderWaTemplate('Halo {nama} {asing}', { nama: 'Budi' })).toBe('Halo Budi {asing}');
  });
});

describe('filter status kirim WhatsApp', () => {
  const list = [
    guest({ name: 'Belum', waStatus: 'belum' }),
    guest({ name: 'Sudah', waStatus: 'terkirim' }),
    guest({ name: 'Gagal', waStatus: 'tidak_terkirim' }),
    guest({ name: 'Tanpa Nomor', phone: null, waStatus: 'belum' }),
  ];

  it('semua mengembalikan daftar utuh (termasuk tanpa nomor)', () => {
    expect(filterByWaStatus(list, 'semua')).toHaveLength(4);
  });

  it('menyaring per status tanpa mencampur status lain', () => {
    expect(filterByWaStatus(list, 'terkirim').map((item) => item.name)).toEqual(['Sudah']);
    expect(filterByWaStatus(list, 'tidak_terkirim').map((item) => item.name)).toEqual(['Gagal']);
    expect(filterByWaStatus(list, 'belum').map((item) => item.name)).toEqual([
      'Belum',
      'Tanpa Nomor',
    ]);
  });

  it('label filter memakai label status yang sama dengan tabel status', () => {
    for (const item of WA_STATUS_FILTERS) {
      if (item.key === 'semua') continue;
      expect(item.label).toBe(WA_STATUS_LABEL[item.key]);
    }
  });
});
