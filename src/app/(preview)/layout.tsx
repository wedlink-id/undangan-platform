import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Pratinjau undangan',
  robots: { index: false, follow: false },
};

/** Layout polos untuk iframe pratinjau (tanpa sidebar dashboard). */
export default function PreviewLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh bg-white">{children}</div>;
}
