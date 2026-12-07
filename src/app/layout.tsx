import type { Metadata, Viewport } from 'next';
import { Great_Vibes, Inter, Playfair_Display } from 'next/font/google';
import './globals.css';

const body = Inter({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

const display = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const script = Great_Vibes({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-script',
  display: 'swap',
});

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
    <html lang="id" className={`${body.variable} ${display.variable} ${script.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
