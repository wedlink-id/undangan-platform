import type { Metadata, Viewport } from 'next';
import { Analytics } from '@/components/analytics/Analytics';
import { FONT_CLASS_NAMES } from '@/themes/_core/fonts';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Undangan Digital — Platform Undangan Pernikahan',
    template: '%s · Undangan Digital',
  },
  description:
    'Buat undangan pernikahan digital dengan tema beranimasi, link personal per tamu, RSVP, ucapan, dan amplop digital.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#e11d48',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={FONT_CLASS_NAMES}>
      <body className="min-h-dvh antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
