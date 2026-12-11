'use client';

import { Button } from '@/components/ui/button';

/** Tombol cetak (Ctrl/Cmd+P) untuk kartu QR massal — tanpa library PDF baru. */
export function PrintButton({ label = 'Cetak kartu QR' }: { label?: string }) {
  return (
    <Button size="sm" onClick={() => window.print()} data-testid="print-tickets">
      {label}
    </Button>
  );
}
