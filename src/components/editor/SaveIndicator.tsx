'use client';

import { saveStatusLabel } from '@/lib/invitations/draft';
import { cn } from '@/lib/utils';
import { useDraftStore } from '@/stores/draft-store';

const TONE: Record<string, string> = {
  idle: 'text-muted',
  dirty: 'text-amber-600',
  saving: 'text-amber-600',
  saved: 'text-emerald-600',
  error: 'text-red-600',
  conflict: 'text-red-600',
};

export function SaveIndicator({
  className,
  testId = 'save-indicator',
}: {
  className?: string;
  testId?: string;
}) {
  const status = useDraftStore((state) => state.status);
  const label = saveStatusLabel(status);
  if (!label) return null;

  return (
    <p
      data-testid={testId}
      data-status={status}
      className={cn('flex items-center gap-1.5 text-xs font-medium', TONE[status], className)}
      role="status"
      aria-live="polite"
    >
      <span
        aria-hidden="true"
        className={cn(
          'inline-block h-1.5 w-1.5 rounded-full bg-current',
          status === 'saving' && 'animate-pulse',
        )}
      />
      {label}
    </p>
  );
}
