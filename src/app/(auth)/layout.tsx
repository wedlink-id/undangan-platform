import type { ReactNode } from 'react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center gap-6 px-6 py-12">
      <div className="space-y-1.5">
        <p className="text-primary font-script text-3xl">Undangan Digital</p>
        <p className="text-muted text-sm">Platform undangan pernikahan beranimasi.</p>
      </div>
      {children}
    </main>
  );
}
