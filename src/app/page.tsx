export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-8 px-6 py-16">
      <header className="space-y-3">
        <p className="text-muted text-xs font-semibold tracking-[0.2em] uppercase">
          Undangan Digital Platform
        </p>
        <h1 className="font-display text-3xl leading-tight text-balance">
          Fondasi proyek siap. Katalog, dashboard, dan undangan menyusul per fase.
        </h1>
        <p className="font-script text-primary text-3xl">Laras &amp; Bima</p>
      </header>

      <section aria-labelledby="status" className="rounded-card bg-surface p-5 shadow-sm">
        <h2 id="status" className="text-sm font-semibold">
          Status: Fase 0 — Setup
        </h2>
        <p className="text-muted mt-2 text-sm leading-relaxed">
          Next.js 15 + React 19 + TypeScript strict + Tailwind 4 sudah berjalan di atas pnpm.
          Selanjutnya Fase 1: migrasi database, RLS, skema Zod konten, dan lapisan repository.
        </p>
      </section>

      <ul className="text-muted space-y-1.5 text-sm">
        <li>Mobile-first 360–430px, animasi menghormati prefers-reduced-motion.</li>
        <li>Tema = data + komponen, konten undangan disimpan sebagai JSON.</li>
        <li>Semua input divalidasi Zod, akses data dibatasi RLS.</li>
      </ul>
    </main>
  );
}
