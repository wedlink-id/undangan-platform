#!/usr/bin/env node
/**
 * Pemeriksaan env sebelum build/deploy (Fase 14).
 *   node scripts/check-env.mjs            → memeriksa sebagai produksi bila NODE_ENV=production
 *   node scripts/check-env.mjs --production → paksa mode produksi
 * Keluar dengan kode 1 dan pesan jelas bila ada yang kurang.
 */
import fs from 'node:fs';
import path from 'node:path';

const forced = process.argv.includes('--production');
const production = forced || process.env.NODE_ENV === 'production';

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return {};
  const result = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

const raw = {
  ...loadEnvFile(path.join(process.cwd(), '.env')),
  ...loadEnvFile(path.join(process.cwd(), '.env.local')),
  ...process.env,
};

const required = production ? ['NEXT_PUBLIC_APP_URL'] : [];
const productionRequired = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'AUTH_SECRET',
];

const missing = required.filter((key) => !raw[key]);
if (production) {
  for (const key of productionRequired) {
    if (!raw[key]) missing.push(key);
  }
  if (raw.AUTH_SECRET && raw.AUTH_SECRET.length < 32) {
    missing.push('AUTH_SECRET (minimal 32 karakter)');
  }
  if (raw.NEXT_PUBLIC_APP_URL && !raw.NEXT_PUBLIC_APP_URL.startsWith('https://')) {
    missing.push('NEXT_PUBLIC_APP_URL (harus https:// di produksi)');
  }
  if (raw.RESEND_API_KEY && !raw.RESEND_FROM) {
    missing.push('RESEND_FROM (diperlukan bila RESEND_API_KEY diisi)');
  }
}

if (missing.length > 0) {
  console.error(`✖ Env belum lengkap (${production ? 'produksi' : 'development'}):`);
  for (const key of missing) console.error(`  - ${key}`);
  console.error('  Lihat .env.example dan docs/DEPLOY-CHECKLIST.md.');
  process.exit(1);
}

process.stdout
  .write(`✔ Env ${production ? 'produksi' : 'development'} lengkap (${required.length + (production ? productionRequired.length : 0)} variabel wajib).
`);
