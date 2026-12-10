#!/usr/bin/env node
/**
 * Lighthouse terkontrol untuk halaman yang tersentuh sebuah fase.
 *
 * Selalu memakai port bersih (scripts/free-port.mjs) dan server yang baru
 * dijalankan, sehingga tidak pernah mengukur `next start` basi — masalah yang
 * dulu membuat skor a11y/BP terlihat gagal padahal CSS-nya saja yang 404.
 *
 * Pakai:
 *   node scripts/lighthouse.mjs /design/rose-garden /design/vintage-letter
 * Hasil JSON di tmp/lh/<slug-rute>.json; ringkasan dicetak di akhir.
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { freePort, pickFreePort } from './free-port.mjs';

const LIGHTHOUSE_CLI =
  process.env.LIGHTHOUSE_CLI ??
  'D:/npm-cache/_npx/0f94ee7615faf582/node_modules/lighthouse/cli/index.js';
const CHROME_PATH =
  process.env.CHROME_PATH ?? 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe';

/**
 * Git Bash mengubah argumen yang diawali "/" menjadi path Windows
 * ("C:/Program Files/Git/design/x"). Normalisasi supaya rute bisa ditulis
 * `design/x` maupun `/design/x` tanpa perlu MSYS_NO_PATHCONV.
 */
function normalizeRoute(arg) {
  let value = arg.replace(/\\/g, '/');
  const gitPrefix = value.indexOf('Program Files/Git');
  if (gitPrefix >= 0) value = value.slice(gitPrefix + 'Program Files/Git'.length);
  if (!value.startsWith('/')) value = `/${value}`;
  return value;
}

const routes = process.argv.slice(2).filter((arg) => !arg.startsWith('-'));
if (routes.length === 0) {
  console.error('Pakai: node scripts/lighthouse.mjs design/rose-garden [design/buat/rose-garden]');
  process.exit(1);
}

const port = await pickFreePort();
// eslint-disable-next-line no-console
console.log(`Port bersih: ${port}`);

// Build dulu supaya yang diukur benar-benar kode terbaru (bukan .next lama).
// Set LH_SKIP_BUILD=1 hanya bila baru saja build sendiri.
if (process.env.LH_SKIP_BUILD !== '1') {
  const build = spawnSync(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', ['build'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (build.status !== 0) {
    console.error('Build gagal; pengukuran dibatalkan.');
    process.exit(1);
  }
}

// Pastikan tidak ada listener lama (termasuk yang hanya di IPv6) di port ini:
// kalau tidak, browser bisa mendarat di server build lama dan semua angka palsu.
await freePort(port);

const server = spawn(
  process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
  ['start', '--port', String(port)],
  {
    stdio: 'ignore',
    shell: process.platform === 'win32',
    env: { ...process.env, PORT: String(port) },
  },
);

const base = `http://127.0.0.1:${port}`;
let ready = false;
for (let attempt = 0; attempt < 40; attempt += 1) {
  try {
    const response = await fetch(`${base}/`);
    if (response.ok) {
      ready = true;
      break;
    }
  } catch {
    /* server belum siap */
  }
  await new Promise((resolve) => setTimeout(resolve, 500));
}
if (!ready) {
  console.error('Server tidak siap; batalkan pengukuran.');
  server.kill();
  process.exit(1);
}

mkdirSync(join(process.cwd(), 'tmp', 'lh'), { recursive: true });
const rows = [];

try {
  for (const rawRoute of routes) {
    const route = normalizeRoute(rawRoute);
    const slug = route.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
    const outPath = join(process.cwd(), 'tmp', 'lh', `${slug}.json`);
    const result = spawnSync(
      process.execPath,
      [
        LIGHTHOUSE_CLI,
        `${base}${route}`,
        '--form-factor=mobile',
        '--screenEmulation.mobile',
        '--throttling-method=simulate',
        '--only-categories=performance,accessibility,best-practices,seo',
        '--chrome-flags=--headless=new --no-sandbox --disable-gpu',
        '--output=json',
        `--output-path=${outPath}`,
        '--quiet',
      ],
      { stdio: 'inherit', env: { ...process.env, CHROME_PATH } },
    );
    if (result.status !== 0) {
      console.error(`GAGAL ${route} (exit ${result.status})`);
      rows.push({ route, error: true });
      continue;
    }
    const report = JSON.parse(readFileSync(outPath, 'utf8'));
    const score = (key) => Math.round((report.categories[key]?.score ?? 0) * 100);
    rows.push({
      route,
      perf: score('performance'),
      a11y: score('accessibility'),
      bp: score('best-practices'),
      seo: score('seo'),
      lcp: report.audits['largest-contentful-paint'].numericValue / 1000,
      cls: report.audits['cumulative-layout-shift'].numericValue,
    });
  }
} finally {
  server.kill();
}

// eslint-disable-next-line no-console
console.log('\n| Rute | Perf | A11y | BP | SEO | LCP | CLS |');

// eslint-disable-next-line no-console
console.log('|---|---|---|---|---|---|---|');
for (const row of rows) {
  if (row.error) {
    // eslint-disable-next-line no-console
    console.log(`| ${row.route} | gagal | | | | | |`);
    continue;
  }
  // eslint-disable-next-line no-console
  console.log(
    `| ${row.route} | ${row.perf} | ${row.a11y} | ${row.bp} | ${row.seo} | ${row.lcp.toFixed(2)} s | ${row.cls.toFixed(3)} |`,
  );
}

const below = rows.filter((row) => !row.error && row.perf < 85);
if (below.length > 0) {
  console.error(`\nDi bawah ambang 85: ${below.map((row) => row.route).join(', ')}`);
  process.exit(1);
}
