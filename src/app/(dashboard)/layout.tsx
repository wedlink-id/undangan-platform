import type { ReactNode } from 'react';
import { requireSession } from '@/lib/auth/session';

/** Semua route dashboard wajib login; tata letak (sidebar/tab) ada di tiap segmen. */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  await requireSession();
  return <>{children}</>;
}
