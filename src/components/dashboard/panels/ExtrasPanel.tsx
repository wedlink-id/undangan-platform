import Link from 'next/link';
import { DomainForm } from '@/components/dashboard/panels/DomainForm';
import { FeatureSoon } from '@/components/dashboard/panels/FeatureCard';
import { DASHBOARD_MENUS, isFormLocked, planLabelOf } from '@/lib/dashboard/menu';
import type { InvitationDTO, PlanFeatures } from '@/types/dto';

const EXTRAS = DASHBOARD_MENUS.find((menu) => menu.key === 'extras');

const INTRO: Record<string, { title: string; description: string; bullets: string[] }> = {
  reveal: {
    title: 'Reveal Date',
    description: 'Umumkan tanggal pernikahan lewat video vertikal yang siap dibagikan.',
    bullets: [
      'Nama dan tanggal terisi otomatis dari undangan.',
      'Pratinjau gratis; bayar hanya saat mengunduh video.',
      'Rasio 9:16 untuk WhatsApp, Instagram Story, dan TikTok.',
    ],
  },
  domain: {
    title: 'Custom domain',
    description: 'Pakai domain sendiri, mis. undangan-namakami.com, dengan SSL otomatis.',
    bullets: [
      'Instruksi DNS ditampilkan langkah demi langkah.',
      'Status verifikasi dan SSL terlihat di dashboard.',
      'Tautan lama tetap berfungsi setelah domain aktif.',
    ],
  },
  'filter-ig': {
    title: 'Filter Instagram',
    description: 'Frame dan filter story bertema undangan Anda.',
    bullets: [
      'Pilih bingkai sesuai tema undangan.',
      'Tautan filter bisa dibagikan ke tamu.',
      'Masuk daftar tunggu lebih dulu lewat WhatsApp.',
    ],
  },
  affiliate: {
    title: 'Join Affiliate',
    description: 'Dapat komisi dari setiap undangan yang dibuat lewat kode Anda.',
    bullets: [
      'Kode referral dan tautan pelacakan.',
      'Statistik klik dan konversi per bulan.',
      'Pembayaran komisi setelah pesanan terverifikasi.',
    ],
  },
};

/**
 * Panel Ekstra (docs/15 §6): empat kartu sesuai dokumen. Semuanya belum
 * dibangun, jadi ditandai "Segera hadir" dengan penjelasan — bukan tautan mati.
 */
export function ExtrasPanel({
  invitation,
  formKey,
  features,
  planLabel,
}: {
  invitation: InvitationDTO;
  formKey: string;
  features?: PlanFeatures;
  planLabel?: string;
}) {
  const forms = EXTRAS?.forms ?? [];
  const active = forms.find((item) => item.key === formKey) ?? forms[0];

  return (
    <div className="space-y-3" data-testid="extras-panel">
      <header>
        <h1 className="font-display text-2xl">Ekstra</h1>
        <p className="text-muted text-sm">Tambahan di luar undangan inti.</p>
      </header>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {forms.map((form) => {
          const locked = isFormLocked(form, invitation.plan);
          const isActive = form.key === active?.key;
          return (
            <li key={form.key}>
              <Link
                href={`?menu=extras&form=${form.key}`}
                data-testid={`extra-card-${form.key}`}
                data-locked={locked ? 'true' : undefined}
                className={
                  'flex h-full flex-col justify-between gap-1 rounded-2xl border p-3 text-xs ' +
                  (isActive
                    ? 'border-[#e11d48]/30 bg-[#e11d48]/10 text-[#be123c]'
                    : 'text-ink/75 border-black/5 bg-white')
                }
              >
                <span className="font-semibold">{INTRO[form.key]?.title ?? form.key}</span>
                <span className="text-[0.6rem] text-[#5f5055]">
                  {locked ? `🔒 ${planLabelOf(form.minPlan as never)}` : 'Segera hadir'}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {active?.key === 'domain' ? (
        <DomainForm
          invitationId={invitation.id}
          domain={invitation.customDomain}
          status={invitation.domainStatus}
          checkedAt={invitation.domainCheckedAt}
          error={invitation.domainError}
          allowed={features?.customDomain === true}
          planLabel={planLabel ?? planLabelOf(invitation.plan)}
          publicPath={`/${invitation.slug}`}
        />
      ) : active ? (
        <FeatureSoon
          testId={`extra-feature-${active.key}`}
          title={INTRO[active.key]?.title ?? active.key}
          description={INTRO[active.key]?.description ?? ''}
          bullets={INTRO[active.key]?.bullets ?? []}
          requiredPlan={
            isFormLocked(active, invitation.plan) ? planLabelOf(active.minPlan as never) : undefined
          }
          planLabel={planLabelOf(invitation.plan)}
        />
      ) : null}
    </div>
  );
}
