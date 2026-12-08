#!/usr/bin/env node
/* eslint-disable no-console */
/**
 * Pipa mockup katalog + gambar hero (docs/12 §5, revisi visual Fase 12A).
 *
 * Untuk tiap keluarga × varian:
 *   /design/coba/{slug}?varian={id}&mockup=1 pada 390×844, DSF 2 →
 *   3 tangkapan layar (cover berornamen, hero berfoto, satu bagian khas tema)
 *   → kartu 3 HP   : public/themes/{slug}/mockups/{varian}.webp  (≤60 KB)
 *   → hero 1 HP    : public/themes/{slug}/hero/{varian}.webp     (≤90 KB)
 *
 * Setiap tangkapan diperiksa otomatis: bila variasi warna terlalu rendah
 * (layar kosong / krem polos), proses dianggap gagal dan mockup tidak ditulis.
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
const MAX_HERO_BYTES = 90 * 1024;
const WEBP_QUALITY = 82;

const SCREEN = { width: 300, height: 650 };
const HERO = { width: 420, height: 747 };
const PAD = 40;
const GAP = 30;
const CANVAS = {
  width: PAD * 2 + SCREEN.width * 3 + GAP * 2,
  height: PAD * 2 + SCREEN.height,
};

/** Ambang variasi warna: di bawah ini tangkapan dianggap kosong/polos. */
const MIN_STDDEV = 16;
const MIN_COLOR_BUCKETS = 26;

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

async function roundResize(buffer, width, height, radius) {
  const screen = await sharp(buffer)
    .resize(width, height, { fit: 'cover', position: 'top' })
    .toBuffer();
  return sharp(screen)
    .composite([{ input: roundedMask(width, height, radius), blend: 'dest-in' }])
    .png()
    .toBuffer();
}

/** Kompresi WebP ke bawah batas ukuran dengan menurunkan kualitas bertahap. */
async function compressWebp(png, maxBytes) {
  let quality = WEBP_QUALITY;
  let output = await sharp(png).webp({ quality }).toBuffer();
  while (output.byteLength > maxBytes && quality > 55) {
    quality -= 6;
    output = await sharp(png).webp({ quality }).toBuffer();
  }
  return { output, quality, bytes: output.byteLength };
}

async function composeCard(shots) {
  const rounded = await Promise.all(
    shots.map((shot) => roundResize(shot, SCREEN.width, SCREEN.height, 22)),
  );
  const canvas = sharp({
    create: { width: CANVAS.width, height: CANVAS.height, channels: 3, background: '#fffcfc' },
  });

  const composites = [{ input: backgroundLayer(), left: 0, top: 0 }];
  rounded.forEach((input, index) => {
    composites.push({ input, left: PAD + index * (SCREEN.width + GAP), top: PAD });
  });
  composites.push({ input: frameOverlay(), left: 0, top: 0 });

  const composed = await canvas.composite(composites).png().toBuffer();
  return compressWebp(composed, MAX_CARD_BYTES);
}

/** Gambar hero: satu layar penuh, tajam (DSF 2 → 780×1688 lalu 420×747). */
async function composeHero(screenshot) {
  const png = await roundResize(screenshot, HERO.width, HERO.height, 26);
  return compressWebp(png, MAX_HERO_BYTES);
}

/**
 * Variasi warna sebuah tangkapan: sebaran kanal + jumlah warna terkuantisasi.
 * Menolak layar kosong, latar krem polos, dan gambar satu warna.
 */
async function analyze(buffer, label) {
  const stats = await sharp(buffer).stats();
  const spread = Math.max(...stats.channels.map((channel) => channel.stdev));

  const { data, info } = await sharp(buffer)
    .resize(160, 320, { fit: 'inside' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const buckets = new Set();
  for (let index = 0; index < data.length; index += info.channels) {
    const r = data[index] >> 4;
    const g = data[index + 1] >> 4;
    const b = data[index + 2] >> 4;
    buckets.add((r << 8) | (g << 4) | b);
  }

  if (spread < MIN_STDDEV || buckets.size < MIN_COLOR_BUCKETS) {
    throw new Error(
      `tangkap layar terlalu polos (stddev ${spread.toFixed(1)}, ${buckets.size} warna): ${label}`,
    );
  }
  return { spread, colors: buckets.size };
}

/**
 * Tunggu sampai tidak ada animasi berjalan dan semua elemen reveal sudah
 * opasitas penuh. Tanpa ini, tangkapan layar bisa menangkap fade 45%.
 */
async function waitForSettled(page, timeoutMs = 6000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const settled = await page.evaluate(() => {
      const running = document.getAnimations().filter((a) => a.playState === 'running').length;
      const faded = [...document.querySelectorAll('[style*="opacity"]')].filter((element) => {
        const value = Number(getComputedStyle(element).opacity);
        return Number.isFinite(value) && value < 0.98;
      }).length;
      return running === 0 && faded === 0;
    });
    if (settled) {
      await page.waitForTimeout(180);
      return;
    }
    await page.waitForTimeout(200);
  }
}

/**
 * Picu semua animasi reveal dengan menggulir cepat sampai bawah lalu kembali.
 * Tanpa ini, section yang belum pernah masuk viewport masih opasitas ~0
 * sehingga tangkapan layar tampak pucat (bukan masalah pada temanya).
 */
async function primeReveals(page) {
  await page.evaluate(async () => {
    const step = Math.round(window.innerHeight * 0.75);
    const total = document.body.scrollHeight;
    for (let y = 0; y <= total; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 90));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(700);
}

/**
 * Normalkan sisa reveal yang tertahan di opasitas rendah. Motion kadang
 * meninggalkan wrapper di ~0.001 saat halaman dirender di balik overlay cover;
 * untuk aset tangkapan layar kita tampilkan versi finalnya (opasitas penuh).
 */
async function normalizeReveals(page) {
  await page.evaluate(() => {
    for (const element of document.querySelectorAll('[style*="opacity"]')) {
      if (Number(getComputedStyle(element).opacity) < 0.98) {
        element.style.opacity = '1';
        element.style.transform = 'none';
      }
    }
  });
  await page.waitForTimeout(120);
}

/** Tunggu semua gambar di layar selesai didekode (foto demo & ornamen). */
async function settleImages(page) {
  await page.evaluate(async () => {
    const images = [...document.querySelectorAll('img')];
    await Promise.all(
      images.map((image) =>
        image.decode ? image.decode().catch(() => undefined) : Promise.resolve(undefined),
      ),
    );
  });
  await page.waitForTimeout(500);
}

/** Bagian "khas" tiap tema: galeri bila ada, jika tidak acara, jika tidak amplop. */
async function scrollToSignatureSection(page) {
  for (const id of ['gallery', 'events', 'gift']) {
    const section = page.locator(`#${id}`);
    if ((await section.count()) > 0) {
      await section
        .first()
        .scrollIntoViewIfNeeded()
        .catch(() => undefined);
      await waitForSettled(page);
      return id;
    }
  }
  await page.mouse.wheel(0, 1200);
  await waitForSettled(page);
  return 'scroll';
}

async function captureVariant(browser, theme, colorway) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    // Reveal-on-scroll membuat tangkapan setengah transparan bila diambil di
    // tengah animasi. Mode reduced-motion membuat semua reveal selesai cepat
    // (0.3 dtk) sehingga hasilnya konsisten dan tidak pucat.
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const url = `${BASE}/design/coba/${theme.slug}?varian=${colorway.id}&mockup=1`;
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.getByTestId('cover-layer').waitFor({ state: 'visible', timeout: 20_000 });
  await settleImages(page);
  await waitForSettled(page);

  const label = `${theme.slug}/${colorway.id}`;
  const cover = await page.screenshot();
  const coverStats = await analyze(cover, `${label} cover`);

  // Tombol buka berdenyut (pulse-soft) → klik paksa, lalu tunggu animasi
  // pembuka benar-benar selesai (cover-layer hilang) atau lewati.
  await page.getByTestId('open-invitation').click({ force: true });
  try {
    await page.getByTestId('cover-layer').waitFor({ state: 'detached', timeout: 6000 });
  } catch {
    const skip = page.getByTestId('skip-opening');
    if (await skip.isVisible().catch(() => false)) await skip.click({ force: true });
    await page.getByTestId('cover-layer').waitFor({ state: 'detached', timeout: 6000 });
  }
  // Setelah dibuka: picu seluruh reveal, normalkan opasitas, lalu kembali ke
  // atas untuk gambar hero (tanpa ini wrapper reveal bisa tertahan ~0.001).
  await primeReveals(page);
  await normalizeReveals(page);
  await settleImages(page);
  await waitForSettled(page);

  const hero = await page.screenshot();
  const heroStats = await analyze(hero, `${label} hero`);

  const signatureId = await scrollToSignatureSection(page);
  await normalizeReveals(page);
  await settleImages(page);
  await waitForSettled(page);
  const signature = await page.screenshot();
  const signatureStats = await analyze(signature, `${label} ${signatureId}`);

  await context.close();
  return { shots: [cover, hero, signature], stats: [coverStats, heroStats, signatureStats] };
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
  let biggestCard = 0;
  let biggestHero = 0;

  try {
    for (const theme of themes) {
      if (!theme.colorways || theme.colorways.length === 0) continue;
      const cardDir = join(process.cwd(), 'public', 'themes', theme.slug, 'mockups');
      const heroDir = join(process.cwd(), 'public', 'themes', theme.slug, 'hero');
      await mkdir(cardDir, { recursive: true });
      await mkdir(heroDir, { recursive: true });

      for (const colorway of theme.colorways) {
        try {
          const { shots } = await captureVariant(browser, theme, colorway);
          const card = await composeCard(shots);
          const heroImage = await composeHero(shots[1]);
          await writeFile(join(cardDir, `${colorway.id}.webp`), card.output);
          await writeFile(join(heroDir, `${colorway.id}.webp`), heroImage.output);
          biggestCard = Math.max(biggestCard, card.bytes);
          biggestHero = Math.max(biggestHero, heroImage.bytes);
          total += 1;
          console.log(
            `✓ ${theme.slug}/${colorway.id} → kartu ${Math.round(card.bytes / 1024)} KB (q${card.quality}) · hero ${Math.round(heroImage.bytes / 1024)} KB (q${heroImage.quality})`,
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

  console.log(
    `\nSelesai: ${total} varian dibuat, ${failures} gagal. Terbesar: kartu ${Math.round(biggestCard / 1024)} KB (≤60), hero ${Math.round(biggestHero / 1024)} KB (≤90).`,
  );
  if (failures > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
