import type { InvitationContent } from '@/types/section-data';
import type { InvitationDTO } from '@/types/dto';

/** Tahapan "Persiapan undangan n/3" di Dasbor (docs/01 "Temuan"). */
export type PreparationKey = 'couple' | 'events' | 'photo';

export interface PreparationStep {
  key: PreparationKey;
  label: string;
  hint: string;
  done: boolean;
}

export interface PreparationProgress {
  done: number;
  total: number;
  percent: number;
  steps: PreparationStep[];
}

export function preparationSteps(content: InvitationContent): PreparationStep[] {
  const couple = content.couple;
  const events = content.events;
  const photos =
    content.gallery.length + (content.hero.photo ? 1 : 0) + (content.cover.backgroundImage ? 1 : 0);

  return [
    {
      key: 'couple',
      label: 'Data mempelai',
      hint: 'Nama lengkap, orang tua, dan akun Instagram.',
      done: Boolean(couple.bride.name.trim() && couple.groom.name.trim()),
    },
    {
      key: 'events',
      label: 'Detail acara',
      hint: 'Tanggal, jam, dan lokasi akad/resepsi.',
      done: events.some((event) => Boolean(event.date && event.venue.trim())),
    },
    {
      key: 'photo',
      label: 'Foto undangan',
      hint: 'Minimal satu foto untuk cover atau galeri.',
      done: photos > 0,
    },
  ];
}

export function preparationProgress(content: InvitationContent): PreparationProgress {
  const steps = preparationSteps(content);
  const done = steps.filter((step) => step.done).length;
  return {
    done,
    total: steps.length,
    percent: Math.round((done / steps.length) * 100),
    steps,
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Sisa hari masa trial (dibulatkan ke atas). `null` bila tidak ada tanggal trial. */
export function trialDaysLeft(trialEndsAt: string | null, now: Date = new Date()): number | null {
  if (!trialEndsAt) return null;
  const end = new Date(trialEndsAt);
  if (Number.isNaN(end.getTime())) return null;
  return Math.max(0, Math.ceil((end.getTime() - now.getTime()) / DAY_MS));
}

export type InvitationStatusKind = 'draft' | 'trial' | 'active' | 'expired';

export interface StatusBanner {
  kind: InvitationStatusKind;
  title: string;
  description: string;
  actionLabel: string | null;
}

export function statusBanner(invitation: InvitationDTO, now: Date = new Date()): StatusBanner {
  if (invitation.status === 'active') {
    return {
      kind: 'active',
      title: 'Undangan aktif selamanya',
      description: 'Bagikan link undangan ke tamu tanpa batas waktu.',
      actionLabel: null,
    };
  }
  if (invitation.status === 'expired') {
    return {
      kind: 'expired',
      title: 'Masa berlaku habis',
      description: 'Aktifkan undangan kembali agar tamu bisa membukanya.',
      actionLabel: 'Aktifkan',
    };
  }
  const days = trialDaysLeft(invitation.trialEndsAt, now);
  if (invitation.status === 'trial' || days !== null) {
    return {
      kind: 'trial',
      title: days === null ? 'Mode trial' : `Masa trial · sisa ${days} hari`,
      description: 'Semua fitur terbuka selama trial. Aktifkan agar undangan tidak kedaluwarsa.',
      actionLabel: 'Aktifkan',
    };
  }
  return {
    kind: 'draft',
    title: 'Undangan masih draf',
    description: 'Lengkapi data lalu aktifkan supaya bisa dibagikan ke tamu.',
    actionLabel: 'Aktifkan',
  };
}

/** Teks indikator autosave (docs/09 Fase 5). */
export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error' | 'conflict';

export function saveStatusLabel(status: SaveStatus): string {
  switch (status) {
    case 'dirty':
      return 'Belum disimpan';
    case 'saving':
      return 'Menyimpan…';
    case 'saved':
      return 'Tersimpan';
    case 'error':
      return 'Gagal menyimpan';
    case 'conflict':
      return 'Versi berubah';
    default:
      return '';
  }
}
