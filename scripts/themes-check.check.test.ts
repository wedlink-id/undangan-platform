/* eslint-disable no-console */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { THEME_MANIFESTS } from '@/themes/_core/registry';
import { assetIssues, buildReport, type CheckIssue } from '@/lib/themes/check';

/**
 * `pnpm themes:check` — kontrak tema (docs/12 §6, docs/19 §B).
 * Gagal = exit code non-zero, jadi bisa dipakai di CI sebelum mockup dibuat.
 */

const manifests = Object.values(THEME_MANIFESTS);
const publicDir = join(process.cwd(), 'public');
const themesDir = join(process.cwd(), 'src', 'themes');

/** 25KB gzip per keluarga (docs/19 §1 "budget chunk"). */
const BUNDLE_BUDGET_BYTES = 25 * 1024;

function publicExists(url: string): boolean {
  if (!url.startsWith('/')) return false;
  return existsSync(join(publicDir, url.slice(1)));
}

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...sourceFiles(full));
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) out.push(full);
  }
  return out;
}

function gzippedBytes(slug: string): number {
  const dir = join(themesDir, slug);
  if (!existsSync(dir)) return 0;
  let total = 0;
  for (const file of sourceFiles(dir)) {
    total += gzipSync(readFileSync(file)).byteLength;
  }
  return total;
}

const bundleIssues: CheckIssue[] = manifests.flatMap((manifest) => {
  const bytes = gzippedBytes(manifest.slug);
  if (bytes <= BUNDLE_BUDGET_BYTES) return [];
  return [
    {
      severity: 'error',
      code: 'bundle_budget',
      theme: manifest.slug,
      message: `Bundle tema ${Math.round(bytes / 1024)}KB gzip melebihi budget ${BUNDLE_BUDGET_BYTES / 1024}KB.`,
    },
  ];
});

const assetIssueList = manifests.flatMap((manifest) => assetIssues(manifest, publicExists));
const report = buildReport(manifests, [...bundleIssues, ...assetIssueList]);

it('setiap manifest punya keluarga, varian, dan tata letak yang valid', () => {
  const structural = report.issues.filter((issue) =>
    ['family_missing', 'no_colorway', 'colorway_duplicate', 'released_at_invalid'].includes(
      issue.code,
    ),
  );
  expect(structural, formatIssues(structural)).toEqual([]);
});

it('kontras WCAG AA terpenuhi untuk semua varian warna', () => {
  const contrast = report.issues.filter((issue) => issue.code === 'contrast');
  expect(contrast, formatIssues(contrast)).toEqual([]);
});

it('keluarga tema berbeda minimal 4 dari 5 atribut (docs/19 §B)', () => {
  const distinct = report.issues.filter((issue) => issue.code === 'family_not_distinct');
  expect(distinct, formatIssues(distinct)).toEqual([]);
});

it('aset yang dideklarasikan ada di public/ dan bundle tema di bawah budget', () => {
  const assets = report.issues.filter((issue) =>
    ['mockup_missing', 'bundle_budget'].includes(issue.code),
  );
  expect(assets, formatIssues(assets)).toEqual([]);
});

it('tidak ada error pada pemeriksaan tema', () => {
  const errors = report.issues.filter((issue) => issue.severity === 'error');
  if (errors.length > 0) {
    console.error(formatIssues(errors));
  }
  expect(errors).toHaveLength(0);
});

// Ringkasan selalu tampil supaya hasil `pnpm themes:check` informatif.
console.log(
  `\nthemes: ${report.themes} tema · ${report.families} keluarga · ${report.errors} error · ${report.warnings} peringatan`,
);
if (report.warnings > 0) {
  console.log(
    report.issues
      .filter((issue) => issue.severity === 'warning')
      .map((issue) => `  ⚠ ${issue.theme}: ${issue.message}`)
      .join('\n'),
  );
}
console.log(
  manifests
    .map(
      (manifest) =>
        `  · ${manifest.slug} (${manifest.family}) — ${manifest.colorways?.length ?? 0} varian, ${gzippedBytes(
          manifest.slug,
        )} B gzip`,
    )
    .join('\n'),
);

function formatIssues(issues: CheckIssue[]): string {
  if (issues.length === 0) return '';
  return '\n' + issues.map((issue) => `  ✗ ${issue.theme}: ${issue.message}`).join('\n');
}

void relative;
void statSync;
