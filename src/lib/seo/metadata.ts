import type { Metadata } from 'next';
import type { PublicInvitationDTO } from '@/types/dto';
import { formatEventDate } from '@/lib/date';

export interface InvitationMetadataOptions {
  slug: string;
  appUrl: string;
  guestCode?: string;
}

/**
 * Metadata + OG untuk halaman undangan.
 * Preview WhatsApp memakai `openGraph.images` → /api/og (1200×630).
 * `robots` mengikuti pengaturan privasi undangan (`is_indexable`).
 */
export function buildInvitationMetadata(
  invitation: PublicInvitationDTO,
  options: InvitationMetadataOptions,
): Metadata {
  const { bride, groom } = invitation.content.couple;
  const brideName = bride.name || 'Mempelai';
  const groomName = groom.name || 'Mempelai';
  const title = `The Wedding of ${brideName} & ${groomName}`;
  const event = invitation.content.events[0];

  const description =
    [
      event ? [formatEventDate(event), event.venue, event.address].filter(Boolean).join(' · ') : '',
      invitation.content.quote.text,
    ]
      .filter(Boolean)
      .join(' — ')
      .slice(0, 200) || `Undangan pernikahan ${brideName} & ${groomName}.`;

  const base = options.appUrl.replace(/\/$/, '');
  const canonicalPath = options.guestCode
    ? `/${options.slug}/${options.guestCode}`
    : `/${options.slug}`;
  const ogImage = `${base}/api/og?slug=${encodeURIComponent(options.slug)}`;

  return {
    //  agar template root layout tidak menambahkan suffix di judul undangan.
    title: { absolute: title },
    description,
    alternates: { canonical: `${base}${canonicalPath}` },
    robots: invitation.isIndexable
      ? { index: true, follow: true }
      : { index: false, follow: false, nocache: true },
    openGraph: {
      type: 'website',
      locale: invitation.lang === 'en' ? 'en_US' : 'id_ID',
      siteName: 'Undangan Digital',
      title,
      description,
      url: `${base}${canonicalPath}`,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}
