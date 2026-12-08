import { FEATURE_LABEL } from '@/lib/plans/gating';
import type { PlanFeatures, PlanRecord } from '@/types/dto';

/** Semua fitur yang ditampilkan di modal "Lihat semua fitur". */
export function planFeatureLines(plan: PlanRecord): string[] {
  const lines: string[] = [];
  lines.push(`Galeri ${plan.galleryLimit} foto`);
  lines.push(
    plan.guestLimit === null
      ? 'Tamu tanpa batas'
      : plan.guestLimit === 0
        ? 'Tanpa link nama tamu'
        : `Hingga ${plan.guestLimit} tamu`,
  );
  lines.push('Semua tema sesuai tier paket');
  lines.push('RSVP, petunjuk arah, dan simpan ke kalender');

  for (const [feature, enabled] of Object.entries(plan.features)) {
    if (enabled) lines.push(FEATURE_LABEL[feature as keyof PlanFeatures] ?? feature);
  }
  return lines;
}

/** Tiga baris ringkas untuk kartu paket di beranda. */
export function planHighlights(plan: PlanRecord): string[] {
  const lines: string[] = [];
  lines.push(
    plan.guestLimit === null
      ? 'Tamu tanpa batas'
      : plan.guestLimit === 0
        ? 'Tanpa link nama tamu'
        : `Hingga ${plan.guestLimit} link tamu`,
  );
  lines.push(`Galeri ${plan.galleryLimit} foto`);
  if (plan.features.gift) lines.push('Amplop digital');
  if (plan.features.story) lines.push('Love story');
  if (plan.features.bilingual) lines.push('Dua bahasa ID/EN');
  if (plan.features.livestream) lines.push('Siaran langsung');
  if (plan.features.customDomain) lines.push('Domain sendiri');
  if (plan.features.groupVersions) lines.push('Versi per kelompok tamu');
  return lines.slice(0, 3);
}

/** Berapa banyak fitur per paket (dipakai label tombol modal). */
export function planFeatureCount(plan: PlanRecord): number {
  return planFeatureLines(plan).length;
}
