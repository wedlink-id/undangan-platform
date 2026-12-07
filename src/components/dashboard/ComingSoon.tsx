import Link from 'next/link';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';

/** Kartu "segera hadir" untuk sub-halaman dashboard yang diisi fase berikutnya. */
export function ComingSoon({
  title,
  description,
  items,
  invitationId,
}: {
  title: string;
  description: string;
  items: string[];
  invitationId: string;
}): ReactNode {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-muted text-xs">
          <Link href={`/configuration/${invitationId}`} className="underline underline-offset-4">
            Dasbor
          </Link>{' '}
          / {title}
        </p>
        <h1 className="font-display text-2xl">{title}</h1>
        <p className="text-muted mt-1 text-sm">{description}</p>
      </div>

      <Card className="space-y-3">
        <p className="text-xs font-semibold tracking-[0.14em] uppercase">Akan tersedia</p>
        <ul className="text-muted list-inside list-disc space-y-1 text-sm">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="text-muted text-xs">
          Halaman ini sudah terhubung ke sidebar; isinya dilengkapi pada fase berikutnya sesuai
          docs/09.
        </p>
      </Card>
    </div>
  );
}
