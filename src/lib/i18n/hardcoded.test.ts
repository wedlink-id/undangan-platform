import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

interface ScanResult {
  total: number;
  counts: Record<string, number>;
}

/** Jalankan pemindai (satu proses) — dipakai sebagai ratchet Fase 17 bagian 1. */
function scan(): ScanResult {
  const output = execFileSync(process.execPath, ['scripts/i18n-scan.mjs', '--json'], {
    cwd: process.cwd(),
    encoding: 'utf8',
    maxBuffer: 4 * 1024 * 1024,
  });
  return JSON.parse(output) as ScanResult;
}

const baseline = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'src/lib/i18n/hardcoded-baseline.json'), 'utf8'),
) as ScanResult;

describe('i18n UI: string Indonesia yang masih hardcode (Fase 17)', () => {
  const result = scan();

  it('jumlah total tidak bertambah dibanding baseline', () => {
    const regressions = Object.entries(result.counts)
      .filter(([file, count]) => count > (baseline.counts[file] ?? 0))
      .map(([file, count]) => `${file}: ${baseline.counts[file] ?? 0} → ${count}`);
    expect(
      regressions,
      `String Indonesia baru harus lewat kunci i18n:\n${regressions.join('\n')}`,
    ).toEqual([]);
    expect(result.total).toBeLessThanOrEqual(baseline.total);
  });

  it('jalur tampilan undangan (tema) sudah bebas string hardcode', () => {
    const themeFiles = Object.entries(result.counts).filter(([file]) => file.startsWith('themes/'));
    expect(themeFiles).toEqual([]);
  });
});
