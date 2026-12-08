import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const revalidate = 3600;

const SIZES = { width: 1200, height: 630 };

/**
 * OG image marketing 1200×630 (docs/14 §7). Dibuat dari teks saja — tanpa
 * mengambil gambar eksternal — sehingga cepat, stabil, dan tidak pernah
 * menampilkan foto yang belum tentu boleh dipakai.
 */
export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get('title') ?? 'Undangan Digital').slice(0, 90);
  const subtitle = (searchParams.get('subtitle') ?? 'Undangan pernikahan digital beranimasi').slice(
    0,
    140,
  );
  const kind = (searchParams.get('kind') ?? 'umum').slice(0, 24);

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '72px 80px',
        backgroundColor: '#fffcfc',
        backgroundImage:
          'radial-gradient(90% 70% at 12% 0%, rgba(225,29,72,0.18) 0%, transparent 60%), radial-gradient(80% 60% at 100% 100%, rgba(201,162,75,0.22) 0%, transparent 55%)',
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 18,
            backgroundColor: '#e11d48',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            fontSize: 34,
            fontWeight: 700,
          }}
        >
          U
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span
            style={{ fontSize: 24, letterSpacing: 8, color: '#7a6a70', textTransform: 'uppercase' }}
          >
            {kind}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <span style={{ fontSize: 62, lineHeight: 1.12, color: '#2a1f23', fontWeight: 700 }}>
          {title}
        </span>
        <span style={{ fontSize: 30, lineHeight: 1.35, color: '#7a6a70' }}>{subtitle}</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <span
          style={{
            display: 'flex',
            padding: '12px 26px',
            borderRadius: 999,
            backgroundColor: '#e11d48',
            color: '#fff',
            fontSize: 26,
            fontWeight: 600,
          }}
        >
          undangandigital.id
        </span>
        <span style={{ fontSize: 24, color: '#7a6a70' }}>Tema beranimasi · tautan tamu · RSVP</span>
      </div>
    </div>,
    SIZES,
  );
}
