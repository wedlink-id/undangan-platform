import { checkPalette } from '@/lib/color/contrast';
import type { ThemeManifest } from '@/themes/_core/contract';
import { LAYOUT_CATALOG } from '@/themes/_core/layouts';
import { ornamentForKind } from '@/themes/_shared/ornaments/kinds';
import type { SectionKey } from '@/types/section-data';

/**
 * Validasi manifest keluarga tema (Fase 9, docs/12 §6 & docs/19 §B).
 * Logika murni (tanpa fs) supaya bisa diuji unit; skrip `themes:check`
 * menambahkan pemeriksaan berkas aset di disk.
 */

export type CheckSeverity = 'error' | 'warning';

export interface CheckIssue {
  severity: CheckSeverity;
  code: string;
  theme: string;
  message: string;
}

/** Atribut pembeda antar keluarga (docs/19 §B). */
export interface FamilySignature {
  opening: string;
  fontPair: string;
  ornament: string;
  motion: string;
  layouts: string;
}

export function familySignature(manifest: ThemeManifest): FamilySignature {
  const sections = Object.keys(manifest.layouts ?? {}).sort() as SectionKey[];
  return {
    opening: manifest.opening,
    fontPair: `${manifest.defaultTokens.fonts.display}|${manifest.defaultTokens.fonts.body}`,
    ornament: manifest.ornamentKind ?? '',
    motion: manifest.motionSignature ?? '',
    layouts: sections
      .map((section) => `${section}:${manifest.layouts?.[section]?.[0] ?? '-'}`)
      .join(','),
  };
}

const SIGNATURE_LABEL: Record<keyof FamilySignature, string> = {
  opening: 'opening',
  fontPair: 'pasangan font',
  ornament: 'bentuk ornamen',
  motion: 'gaya gerak',
  layouts: 'tata letak default',
};

/** Dua keluarga gagal bila sama pada ≥3 dari 5 atribut (docs/19 §B). */
export function distinctnessIssues(manifests: ThemeManifest[]): CheckIssue[] {
  const issues: CheckIssue[] = [];
  for (let i = 0; i < manifests.length; i += 1) {
    for (let j = i + 1; j < manifests.length; j += 1) {
      const a = manifests[i];
      const b = manifests[j];
      if (!a || !b) continue;
      if (a.family === b.family) continue; // varian dalam keluarga yang sama
      const sigA = familySignature(a);
      const sigB = familySignature(b);
      const same = (Object.keys(sigA) as Array<keyof FamilySignature>).filter(
        (key) => sigA[key] !== '' && sigA[key] === sigB[key],
      );
      if (same.length >= 3) {
        issues.push({
          severity: 'error',
          code: 'family_not_distinct',
          theme: `${a.slug} vs ${b.slug}`,
          message: `Keluarga terlalu mirip (${same.length}/5 sama: ${same
            .map((key) => SIGNATURE_LABEL[key])
            .join(', ')}). Ubah minimal 3 atribut agar berbeda.`,
        });
      }
    }
  }
  return issues;
}

const MIN_CONTRAST = 4.5;

/** Kontras WCAG AA untuk setiap varian warna. */
export function contrastIssues(manifest: ThemeManifest): CheckIssue[] {
  const colorways = manifest.colorways ?? [];
  if (colorways.length === 0) {
    return [
      {
        severity: 'error',
        code: 'no_colorway',
        theme: manifest.slug,
        message: 'Manifest belum punya varian warna (colorways).',
      },
    ];
  }

  const issues: CheckIssue[] = [];
  for (const colorway of colorways) {
    const checks = checkPalette(colorway.tokens.colors);
    for (const check of checks) {
      if (check.ratio !== null && check.ratio >= MIN_CONTRAST) continue;
      // Pasangan "teks / aksen utama" hanya perlu 3:1 bila dipakai teks besar.
      const isAccentPair = check.pair === 'Teks / aksen utama';
      if (isAccentPair && check.ratio !== null && check.ratio >= 3) continue;
      issues.push({
        severity: 'error',
        code: 'contrast',
        theme: `${manifest.slug}/${colorway.id}`,
        message: `Kontras ${check.pair} hanya ${check.ratio ?? 0}:1 (butuh ≥${MIN_CONTRAST}:1).`,
      });
    }
  }
  return issues;
}

/** Kelengkapan metadata yang dibutuhkan katalog & dashboard. */
export function manifestIssues(manifest: ThemeManifest): CheckIssue[] {
  const issues: CheckIssue[] = [];
  const theme = manifest.slug;

  if (!manifest.family) {
    issues.push({
      severity: 'error',
      code: 'family_missing',
      theme,
      message: 'Field `family` wajib diisi.',
    });
  }
  if (!manifest.tags || manifest.tags.length === 0) {
    issues.push({
      severity: 'warning',
      code: 'tags_missing',
      theme,
      message: 'Tambahkan `tags` (gaya, warna dominan, suasana) untuk pencarian katalog.',
    });
  }
  if (manifest.releasedAt && Number.isNaN(Date.parse(manifest.releasedAt))) {
    issues.push({
      severity: 'error',
      code: 'released_at_invalid',
      theme,
      message: `releasedAt bukan tanggal ISO: ${manifest.releasedAt}`,
    });
  }
  if (manifest.colorways && manifest.colorways.length > 0) {
    const ids = new Set<string>();
    for (const colorway of manifest.colorways) {
      if (ids.has(colorway.id)) {
        issues.push({
          severity: 'error',
          code: 'colorway_duplicate',
          theme,
          message: `Id varian duplikat: ${colorway.id}`,
        });
      }
      ids.add(colorway.id);
    }
  }

  // Ornamen prosedural (docs/19 §A): manifest harus menunjuk ornamen yang ada.
  if (manifest.ornamentKind && !ornamentForKind(manifest.ornamentKind)) {
    issues.push({
      severity: 'warning',
      code: 'ornament_unknown',
      theme,
      message: `ornamentKind "${manifest.ornamentKind}" belum punya ornamen di themes/_shared/ornaments.`,
    });
  }

  for (const [section, ids] of Object.entries(manifest.layouts ?? {})) {
    const known = new Set((LAYOUT_CATALOG[section as SectionKey] ?? []).map((item) => item.id));
    for (const id of ids) {
      if (!known.has(id)) {
        issues.push({
          severity: 'warning',
          code: 'layout_unknown',
          theme,
          message: `Preset tata letak "${id}" tidak ada di katalog section ${section}.`,
        });
      }
    }
  }

  return issues;
}

/**
 * Kelengkapan aset di disk. `exists` disuntikkan agar mudah diuji.
 * - previewImage hilang → peringatan (mockup resmi dibuat di Fase 10D).
 * - mockup yang sudah dideklarasikan hilang → error (katalog akan rusak).
 */
export function assetIssues(
  manifest: ThemeManifest,
  exists: (path: string) => boolean,
): CheckIssue[] {
  const issues: CheckIssue[] = [];
  if (manifest.previewImage && !exists(manifest.previewImage)) {
    issues.push({
      severity: 'warning',
      code: 'preview_missing',
      theme: manifest.slug,
      message: `previewImage belum ada di disk: ${manifest.previewImage}`,
    });
  }
  for (const mockup of manifest.mockups ?? []) {
    for (const image of mockup.images) {
      if (!exists(image)) {
        issues.push({
          severity: 'error',
          code: 'mockup_missing',
          theme: manifest.slug,
          message: `Mockup varian ${mockup.colorwayId} tidak ditemukan: ${image}`,
        });
      }
    }
  }
  return issues;
}

export interface CheckReport {
  themes: number;
  families: number;
  issues: CheckIssue[];
  errors: number;
  warnings: number;
}

export function buildReport(
  manifests: ThemeManifest[],
  extraIssues: CheckIssue[] = [],
): CheckReport {
  const issues = [
    ...manifests.flatMap((manifest) => [...manifestIssues(manifest), ...contrastIssues(manifest)]),
    ...distinctnessIssues(manifests),
    ...extraIssues,
  ];
  return {
    themes: manifests.length,
    families: new Set(manifests.map((manifest) => manifest.family)).size,
    issues,
    errors: issues.filter((issue) => issue.severity === 'error').length,
    warnings: issues.filter((issue) => issue.severity === 'warning').length,
  };
}
