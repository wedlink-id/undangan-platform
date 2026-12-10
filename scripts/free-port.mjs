#!/usr/bin/env node
/**
 * Jalankan proses bersama port bersih (dipakai sebelum e2e / Lighthouse).
 *
 * Kenapa ada: `next start` yang tertinggal dari run sebelumnya membuat
 * Playwright memakai ulang server lama (`reuseExistingServer`) atau Lighthouse
 * mengukur build basi (CSS 404 → halaman tanpa gaya → skor palsu). Skrip ini
 * memastikan port benar-benar kosong sebelum dipakai.
 *
 * Pakai:
 *   node scripts/free-port.mjs            # default 3000
 *   node scripts/free-port.mjs 3100 3200  # beberapa port
 *   node scripts/free-port.mjs --pick     # cetak satu port acak yang bebas
 */
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:net';
import { platform } from 'node:process';

/** PID yang sedang LISTEN pada port (Windows: netstat, lain: lsof). */
function listenerPids(port) {
  try {
    if (platform === 'win32') {
      const out = execFileSync('netstat', ['-ano'], { encoding: 'utf8' });
      return [
        ...new Set(
          out
            .split(/\r?\n/)
            .filter((line) => line.includes(`:${port}`) && /LISTENING/i.test(line))
            .map((line) => line.trim().split(/\s+/).pop())
            .filter((pid) => pid && pid !== '0'),
        ),
      ];
    }
    const out = execFileSync('lsof', ['-ti', `tcp:${port}`, '-sTCP:LISTEN'], { encoding: 'utf8' });
    return [...new Set(out.split(/\s+/).filter(Boolean))];
  } catch {
    // netstat/lsof tidak ada atau tidak ada baris yang cocok → dianggap bebas.
    return [];
  }
}

function kill(pid) {
  try {
    if (platform === 'win32')
      execFileSync('taskkill', ['/PID', String(pid), '/F'], { stdio: 'ignore' });
    else execFileSync('kill', ['-9', String(pid)], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Port benar-benar bisa di-bind? (menangkap listener yang tidak terlihat netstat) */
function canBind(port) {
  return new Promise((resolve) => {
    const server = createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => server.close(() => resolve(true)));
    server.listen(port, '0.0.0.0');
  });
}

export async function freePort(port) {
  const killed = [];
  for (const pid of listenerPids(port)) {
    if (kill(pid)) killed.push(pid);
  }
  for (let attempt = 0; attempt < 20; attempt += 1) {
    if (await canBind(port)) return { port, killed, free: true };
    await sleep(250);
  }
  return { port, killed, free: false };
}

/** Cari port acak yang bebas (menghindari 3000 yang sering dipegang zombie). */
export async function pickFreePort(start = 4200, end = 4900) {
  for (let port = start; port <= end; port += 1) {
    if (await canBind(port)) return port;
  }
  throw new Error(`Tidak ada port bebas di ${start}-${end}`);
}

const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/free-port.mjs');

if (invokedDirectly) {
  const args = process.argv.slice(2);
  if (args.includes('--pick')) {
    const port = await pickFreePort(
      Number(process.env.PORT_START ?? 4200),
      Number(process.env.PORT_END ?? 4900),
    );
    // eslint-disable-next-line no-console
    console.log(port);
  } else {
    const ports = args.length > 0 ? args.map(Number) : [3000];
    let ok = true;
    for (const port of ports) {
      const result = await freePort(port);
      const suffix = result.killed.length > 0 ? ` (mematikan PID ${result.killed.join(', ')})` : '';
      // eslint-disable-next-line no-console
      console.log(`port ${port}: ${result.free ? 'bebas' : 'MASIH DIPAKAI'}${suffix}`);
      if (!result.free) ok = false;
    }
    process.exit(ok ? 0 : 1);
  }
}
