import type { Metadata } from 'next';
import type { PublicInvitationDTO } from '@/types/dto';
import { formatEventDate } from '@/lib/date';
import { localizeContent } from '@/lib/content/localize';

export interface InvitationMetadataOptions {
  slug: string;
  appUrl: string;
  guestCode?: string;
  /**
   * Host publik yang dipakai di canonical/OG (Fase 18). Diisi domain kustom
   * bila aktif, sehingga tautan yang dibagikan memakai domain pemilik.
   */
  host?: string | null;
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
  // Judul/deskripsi mengikuti bahasa undangan (Fase 17): field EN bila ada.
  const lang = invitation.lang ?? 'id';
  const content = localizeContent(invitation.content, lang);
  const { bride, groom } = content.couple;
  const brideName = bride.name || (lang === 'en' ? 'Bride' : 'Mempelai');
  const groomName = groom.name || (lang === 'en' ? 'Groom' : 'Mempelai');
  const title = `The Wedding of ${brideName} & ${groomName}`;
  const event = content.events[0];

  const description =
    [
      event ? [formatEventDate(event), event.venue, event.address].filter(Boolean).join(' · ') : '',
      content.quote.text,
    ]
      .filter(Boolean)
      .join(' — ')
      .slice(0, 200) ||
    (lang === 'en'
      ? `Wedding invitation of ${brideName} & ${groomName}.`
      : `Undangan pernikahan ${brideName} & ${groomName}.`);

  // Domain kustom yang aktif menang atas domain platform (Fase 18).
  const base = options.host ? `https://${options.host}` : options.appUrl.replace(/\/$/, '');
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
      locale: lang === 'en' ? 'en_US' : 'id_ID',
      // Hanya satu bahasa yang disajikan per URL; locale menandai versi aktif.
      alternateLocale: [lang === 'en' ? 'id_ID' : 'en_US'],
      siteName: 'Undangan Digital',
      title,
      description,
      url: `${base}${canonicalPath}`,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    other: { 'content-language': lang },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}
