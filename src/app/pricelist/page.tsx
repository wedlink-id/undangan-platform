import type { Metadata } from 'next';
import Link from 'next/link';
import { getRepositories } from '@/lib/repositories';
import { FEATURE_LABEL } from '@/lib/plans/gating';
import type { PlanRecord } from '@/types/dto';

export const metadata: Metadata = {
  title: 'Harga paket undangan',
  description:
    'Paket undangan digital: Basic, Premium, Eksklusif, dan Luxury. Bayar sekali, aktif selamanya.',
};

function rupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

function featureLines(plan: PlanRecord): string[] {
  const lines: string[] = [];
  lines.push(`Galeri ${plan.galleryLimit} foto`);
  lines.push(plan.guestLimit === null ? 'Tamu tanpa batas' : `Hingga ${plan.guestLimit} tamu`);
  for (const [feature, enabled] of Object.entries(plan.features)) {
    if (enabled) {
      lines.push(FEATURE_LABEL[feature as keyof typeof FEATURE_LABEL] ?? feature);
    }
  }
  lines.push('Semua tema sesuai tier paket');
  return lines;
}

export default async function PricelistPage() {
  const plans = await getRepositories().plans.listActive();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="font-script text-primary text-2xl">
          Undangan Digital
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/design" className="text-muted hover:text-ink">
            Desain
          </Link>
          <Link href="/pricelist" className="font-medium underline underline-offset-4">
            Harga
          </Link>
        </nav>
      </header>

      <div className="mt-8 space-y-2 text-center">
        <h1 className="font-display text-3xl">Paket &amp; harga</h1>
        <p className="text-muted mx-auto max-w-xl text-sm">
          Bayar sekali per undangan, aktif selamanya. Harga di bawah dibaca langsung dari
          konfigurasi paket admin.
        </p>
      </div>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-testid="plan-grid">
        {plans.map((plan) => (
          <li
            key={plan.id}
            data-testid={`plan-${plan.tier}`}
            className="bg-surface rounded-card flex flex-col gap-3 border border-black/5 p-4 shadow-sm"
          >
            <div>
              <p className="text-muted text-[0.6rem] font-semibold tracking-[0.18em] uppercase">
                {plan.name}
              </p>
              <p className="font-display mt-1 text-2xl">{rupiah(plan.price)}</p>
              {plan.priceBefore ? (
                <p className="text-muted text-xs line-through">{rupiah(plan.priceBefore)}</p>
              ) : null}
            </div>

            <ul className="text-muted flex-1 space-y-1 text-xs">
              {featureLines(plan).map((line) => (
                <li key={line} className="flex gap-1.5">
                  <span className="text-emerald-500" aria-hidden="true">
                    ✓
                  </span>
                  {line}
                </li>
              ))}
            </ul>

            <Link
              href="/configuration/new"
              className="rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-2 text-center text-xs font-semibold text-white"
            >
              Pilih {plan.name}
            </Link>
          </li>
        ))}
      </ul>

      <p className="text-muted mt-6 text-center text-xs">
        Pembayaran otomatis (Midtrans) aktif pada Fase 9. Saat ini undangan memakai masa trial 3
        hari.
      </p>
    </main>
  );
}
