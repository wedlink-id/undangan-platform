import { ImageResponse } from 'next/og';
import { getCachedPublicInvitation } from '@/features/invitations/public-data';
import { formatEventDate } from '@/lib/date';
import { localizeContent } from '@/lib/content/localize';
import { getThemeManifest } from '@/themes/_core/registry';

export const runtime = 'nodejs';

/**
 * OG image dinamis 1200×630 untuk preview WhatsApp/sosial media.
 * Warna mengikuti token tema; tidak memuat foto eksternal agar selalu cepat
 * dan tidak bergantung pada host gambar.
 */
export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug') ?? '';
  const invitation = slug ? await getCachedPublicInvitation(slug) : null;

  if (!invitation) {
    return new Response('Not found', { status: 404 });
  }

  const tokens = getThemeManifest(invitation.themeSlug).defaultTokens;
  // OG mengikuti bahasa undangan, sama seperti halaman (Fase 17).
  const content = localizeContent(invitation.content, invitation.lang ?? 'id');
  const { bride, groom } = content.couple;
  const brideName = bride.name || 'Mempelai';
  const groomName = groom.name || 'Mempelai';
  const event = content.events[0];
  const dateLabel = event ? formatEventDate(event) : '';
  const venue = event?.venue ?? '';

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        backgroundColor: tokens.colors.bg,
        backgroundImage: `radial-gradient(120% 90% at 15% 0%, ${tokens.colors.accent}55 0%, transparent 60%), radial-gradient(100% 80% at 100% 100%, ${tokens.colors.primary}33 0%, transparent 55%)`,
        color: tokens.colors.text,
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 22, letterSpacing: 8, textTransform: 'uppercase', opacity: 0.7 }}>
          The Wedding Of
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 72,
            height: 72,
            borderRadius: 999,
            border: `2px solid ${tokens.colors.accent}`,
            color: tokens.colors.primary,
            fontSize: 26,
            letterSpacing: 2,
          }}
        >
          {brideName.slice(0, 1)}
          {groomName.slice(0, 1)}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            gap: 18,
            fontSize: 96,
            lineHeight: 1,
            color: tokens.colors.primary,
          }}
        >
          <span>{brideName}</span>
          <span style={{ fontSize: 48, color: tokens.colors.accent }}>&amp;</span>
          <span>{groomName}</span>
        </div>
        <div
          style={{ display: 'flex', height: 3, width: 180, backgroundColor: tokens.colors.accent }}
        />
        <div style={{ fontSize: 30, opacity: 0.85 }}>{dateLabel}</div>
        <div style={{ fontSize: 26, opacity: 0.65 }}>{venue}</div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 20,
          letterSpacing: 4,
          textTransform: 'uppercase',
          opacity: 0.5,
        }}
      >
        <span>Undangan Digital</span>
        <span>{invitation.slug}</span>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
