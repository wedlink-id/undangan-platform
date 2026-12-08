'use client';

import type { InvitationStatusKind } from '@/lib/invitations/draft';
import { cn } from '@/lib/utils';

const LABEL: Record<InvitationStatusKind, string> = {
  draft: 'DRAF',
  trial: 'TRIAL',
  active: 'AKTIF',
  expired: 'KEDALUWARSA',
};

const TONE: Record<InvitationStatusKind, string> = {
  draft: 'bg-black/[0.06] text-ink/70',
  trial: 'bg-amber-100 text-amber-800',
  active: 'bg-emerald-100 text-emerald-800',
  expired: 'bg-red-100 text-red-700',
};

/** Badge status undangan di header (docs/15 §1). */
export function StatusBadge({ kind }: { kind: InvitationStatusKind }) {
  return (
    <span
      data-testid="status-badge"
      data-status={kind}
      className={cn(
        'rounded-full px-2 py-0.5 text-[0.55rem] font-semibold tracking-[0.12em] uppercase',
        TONE[kind],
      )}
    >
      {LABEL[kind]}
    </span>
  );
}
