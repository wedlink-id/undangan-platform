import type { ReactNode } from 'react';
import Link from 'next/link';

/**
 * Kartu fitur yang belum dibangun (docs/15 §4–§7). Bukan tautan mati: kartu
 * menjelaskan apa yang akan ada, sejak kapan, dan apa yang bisa dilakukan
 * sekarang. Tidak ada tombol palsu atau angka karangan.
 */
export function FeatureSoon({
  title,
  description,
  bullets,
  requiredPlan,
  planLabel,
  testId,
}: {
  title: string;
  description: string;
  bullets: string[];
  requiredPlan?: string;
  planLabel?: string;
  testId?: string;
}) {
  return (
    <section
      data-testid={testId}
      className="rounded-card border border-black/5 bg-white p-4 shadow-sm"
      aria-labelledby={`${testId ?? 'soon'}-title`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 id={`${testId ?? 'soon'}-title`} className="font-display text-lg leading-tight">
          {title}
        </h2>
        <span className="rounded-full bg-black/[0.06] px-2 py-0.5 text-[0.55rem] font-semibold tracking-[0.12em] uppercase">
          Segera hadir
        </span>
        {requiredPlan ? (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[0.55rem] font-semibold tracking-[0.12em] text-amber-800 uppercase">
            🔒 {requiredPlan}
          </span>
        ) : null}
      </div>
      <p className="text-muted mt-1.5 text-sm leading-relaxed">{description}</p>
      <ul className="mt-3 space-y-1.5 text-xs">
        {bullets.map((item) => (
          <li key={item} className="flex gap-2">
            <span aria-hidden="true" className="text-primary">
              •
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <p className="text-muted mt-3 rounded-xl bg-black/[0.03] px-3 py-2 text-[0.68rem] leading-relaxed">
        Fitur ini belum aktif, jadi belum ada yang bisa diatur di sini. Paket Anda sekarang:{' '}
        <strong>{planLabel ?? '-'}</strong>. Kami tidak menampilkan data contoh agar tidak
        menyesatkan.
      </p>
    </section>
  );
}

/** Kartu ringkas untuk sub-menu yang tautannya mengarah ke halaman lain. */
export function FeatureLinkCard({
  title,
  description,
  href,
  cta,
  children,
}: {
  title: string;
  description: string;
  href: string;
  cta: string;
  children?: ReactNode;
}) {
  return (
    <section className="rounded-card border border-black/5 bg-white p-4 shadow-sm">
      <h2 className="font-display text-lg leading-tight">{title}</h2>
      <p className="text-muted mt-1.5 text-sm leading-relaxed">{description}</p>
      {children}
      <Link
        href={href}
        className="mt-3 inline-flex rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-xs font-semibold text-white"
      >
        {cta}
      </Link>
    </section>
  );
}
