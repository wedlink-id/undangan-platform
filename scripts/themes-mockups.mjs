#!/usr/bin/env node
/* eslint-disable no-console */
/**
 * Pipa mockup kartu 3 HP (docs/12 §5, Fase 9).
 *
 * Untuk tiap keluarga × varian:
 *   /design/coba/{slug}?varian={id}&mockup=1 pada 390×844 → 3 tangkapan layar
 *   (cover, hero, galeri) → disusun jadi satu gambar 3 HP (bingkai + latar
 *   gradasi) → WebP kartu ≤60KB di public/themes/{slug}/mockups/{varian}.webp
 *
 * Pakai:
 *   pnpm build && pnpm themes:mockups
 *   THEMES_BASE_URL=http://127.0.0.1:3000 pnpm themes:mockups   # server sendiri
 */

import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const PORT = 3100;
const OWN_SERVER = !process.env.THEMES_BASE_URL;
const BASE = process.env.THEMES_BASE_URL ?? `http://127.0.0.1:${PORT}`;
const MAX_CARD_BYTES = 60 * 1024;

const SCREEN = { width: 300, height: 650 };
const PAD = 40;
const GAP = 30;
const CANVAS = {
  width: PAD * 2 + SCREEN.width * 3 + GAP * 2,
  height: PAD * 2 + SCREEN.height,
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForServer(url, timeoutMs = 120_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return true;
    } catch {
      // server belum siap
    }
    await sleep(1000);
  }
  return false;
}

function startServer() {
  const command = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
  const child = spawn(command, ['start', '--port', String(PORT)], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  return child;
}

/** Latar gradasi hangat kanvas (dipasang PALING BAWAH, sebelum screenshot). */
function backgroundLayer() {
  return Buffer.from(
    `<svg width="${CANVAS.width}" height="${CANVAS.height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fdf2f4"/>
          <stop offset="0.5" stop-color="#fffcfc"/>
          <stop offset="1" stop-color="#f6efe8"/>
        </linearGradient>
      </defs>
      <rect width="${CANVAS.width}" height="${CANVAS.height}" fill="url(#bg)"/>
    </svg>`,
  );
}

/**
 * Bingkai HP transparan (dipasang PALING ATAS). Jangan pernah menggambar latar
 * di sini: dulu latar gradasi ikut di layer atas sehingga semua tangkapan layar
 * tertutup dan mockup keluar kosong.
 */
function frameOverlay() {
  const phones = Array.from({ length: 3 }).map((_, index) => {
    const x = PAD + index * (SCREEN.width + GAP) - 10;
    const y = PAD - 10;
    return `<rect x="${x}" y="${y}" width="${SCREEN.width + 20}" height="${SCREEN.height + 20}" rx="30" fill="none" stroke="#1b1418" stroke-opacity="0.18" stroke-width="2"/>`;
  });

  return Buffer.from(
    `<svg width="${CANVAS.width}" height="${CANVAS.height}" xmlns="http://www.w3.org/2000/svg">
      ${phones.join('\n')}
    </svg>`,
  );
}

function roundedMask(width, height, radius) {
  return Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${width}" height="${height}" rx="${radius}" fill="#fff"/>
    </svg>`,
  );
}

async function roundScreenshot(buffer) {
  const screen = await sharp(buffer)
    .resize(SCREEN.width, SCREEN.height, { fit: 'cover', position: 'top' })
    .toBuffer();
  return sharp(screen)
    .composite([{ input: roundedMask(SCREEN.width, SCREEN.height, 22), blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function composeCard(shots) {
  const rounded = await Promise.all(shots.map(roundScreenshot));
  const canvas = sharp({
    create: {
      width: CANVAS.width,
      height: CANVAS.height,
      channels: 3,
      background: '#fffcfc',
    },
  });

  // Urutan penting: latar → screenshot HP → bingkai transparan.
  const composites = [{ input: backgroundLayer(), left: 0, top: 0 }];
  rounded.forEach((input, index) => {
    composites.push({
      input,
      left: PAD + index * (SCREEN.width + GAP),
      top: PAD,
    });
  });
  composites.push({ input: frameOverlay(), left: 0, top: 0 });

  const composed = await canvas.composite(composites).png().toBuffer();

  let quality = 82;
  let output = await sharp(composed).webp({ quality }).toBuffer();
  while (output.byteLength > MAX_CARD_BYTES && quality > 40) {
    quality -= 8;
    output = await sharp(composed).webp({ quality }).toBuffer();
  }
  return { output, quality, bytes: output.byteLength };
}

async function captureVariant(browser, theme, colorway) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const url = `${BASE}/design/coba/${theme.slug}?varian=${colorway.id}&mockup=1`;
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.getByTestId('cover-layer').waitFor({ state: 'visible', timeout: 20_000 });
  // Tunggu font & ornamen siap supaya tangkapan layar tidak setengah jadi.
  await page.waitForTimeout(1200);

  const cover = await page.screenshot();
  await assertNotBlank(cover, `${theme.slug}/${colorway.id} cover`);

  // Tombol buka berdenyut (pulse-soft) sehingga "stable" tidak pernah tercapai:
  // klik paksa, lalu tunggu animasi opening selesai.
  await page.getByTestId('open-invitation').click({ force: true });
  await page.waitForTimeout(2600);

  const hero = await page.screenshot();
  await page
    .locator('#gallery')
    .scrollIntoViewIfNeeded()
    .catch(() => undefined);
  await page.waitForTimeout(900);
  const gallery = await page.screenshot();

  await context.close();
  return [cover, hero, gallery];
}

/** Jaga-jaga: mockup kosong lebih buruk daripada gagal, jadi kami gagal terang-terangan. */
async function assertNotBlank(buffer, label) {
  const stats = await sharp(buffer).stats();
  const spread = Math.max(...stats.channels.map((channel) => channel.stdev));
  if (spread < 8) {
    throw new Error(`tangkapan layar kosong (stddev ${spread.toFixed(1)}): ${label}`);
  }
}

async function main() {
  const manifestUrl = `${BASE}/api/themes/manifest`;
  let server = null;

  if (OWN_SERVER) {
    console.log(`Menjalankan server sementara di port ${PORT} (butuh \`pnpm build\` dulu)…`);
    server = startServer();
  }

  const ready = await waitForServer(manifestUrl, OWN_SERVER ? 90_000 : 15_000);
  if (!ready) {
    server?.kill();
    throw new Error(
      `Server tidak siap di ${BASE}. Jalankan \`pnpm build\` lalu ulangi, atau set THEMES_BASE_URL.`,
    );
  }

  const response = await fetch(manifestUrl);
  const { themes } = await response.json();
  const browser = await chromium.launch();
  let total = 0;
  let failures = 0;

  try {
    for (const theme of themes) {
      if (!theme.colorways || theme.colorways.length === 0) continue;
      const dir = join(process.cwd(), 'public', 'themes', theme.slug, 'mockups');
      await mkdir(dir, { recursive: true });

      for (const colorway of theme.colorways) {
        try {
          const shots = await captureVariant(browser, theme, colorway);
          const card = await composeCard(shots);
          await writeFile(join(dir, `${colorway.id}.webp`), card.output);
          total += 1;
          console.log(
            `✓ ${theme.slug}/${colorway.id} → ${Math.round(card.bytes / 1024)} KB (q${card.quality})`,
          );
        } catch (error) {
          failures += 1;
          console.error(`✗ ${theme.slug}/${colorway.id}: ${error.message}`);
        }
      }
    }
  } finally {
    await browser.close();
    server?.kill();
  }

  console.log(`\nSelesai: ${total} mockup dibuat, ${failures} gagal.`);
  if (failures > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
