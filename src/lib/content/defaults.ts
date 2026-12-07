import { contentSchema } from '@/lib/zod-schemas/content';
import type { InvitationContent } from '@/types/section-data';

/** Isi awal undangan baru (hasil "Buat undangan" di dashboard). */
export function buildDefaultContent(params: {
  brideName: string;
  groomName: string;
  date?: string;
}): InvitationContent {
  const { brideName, groomName, date = '' } = params;
  return contentSchema.parse({
    cover: { label: 'The Wedding Of', showGuestName: true },
    hero: { tagline: 'We are getting married' },
    quote: { text: '', source: '', arabic: '', rtl: false },
    couple: {
      groom: { name: groomName.trim(), full: groomName.trim() },
      bride: { name: brideName.trim(), full: brideName.trim() },
    },
    events: date
      ? [
          {
            key: 'akad',
            title: 'Akad Nikah',
            date,
            start: '08:00',
            end: '10:00',
            tz: 'WIB',
            venue: '',
            address: '',
            visibleForGroups: [],
          },
          {
            key: 'resepsi',
            title: 'Resepsi',
            date,
            start: '11:00',
            end: '14:00',
            tz: 'WIB',
            venue: '',
            address: '',
            visibleForGroups: [],
          },
        ]
      : [],
    closing: {
      text: 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.',
    },
  });
}

/** Judul pasangan untuk kartu dashboard. */
export function coupleTitle(content: InvitationContent): string {
  const bride = content.couple.bride.name.trim();
  const groom = content.couple.groom.name.trim();
  if (!bride && !groom) return 'Undangan baru';
  return `${bride || 'Mempelai'} & ${groom || 'Mempelai'}`;
}
