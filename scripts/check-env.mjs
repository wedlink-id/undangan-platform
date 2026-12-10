#!/usr/bin/env node
/**
 * Pemeriksaan env sebelum build/deploy (Fase 14, diperluas Fase 26D).
 *
 *   node scripts/check-env.mjs                 → development (berkas .env.local)
 *   node scripts/check-env.mjs --production    → aturan produksi ketat
 *   node scripts/check-env.mjs --production --env-file .env.production.local
 *
 * Keluar dengan kode 1 dan pesan jelas bila ada yang kurang. Nilai kunci tidak
 * pernah dicetak.
 */
import { loadEnv } from './lib/env-file.mjs';

const { args, env: raw, label, exists } = loadEnv();
const production = args.includes('--production');
const quiet = args.includes('--quiet');

if (!exists) {
  console.error(`✖ Berkas env tidak ditemukan: ${label}`);
  console.error('  Salin .env.example, atau pilih berkas dengan --env-file.');
  process.exit(1);
}

const required = production ? ['NEXT_PUBLIC_APP_URL'] : [];
const productionRequired = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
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
  if (raw.ALLOW_MOCK === '1') {
    missing.push('ALLOW_MOCK (tidak boleh "1" di produksi)');
  }
}

if (missing.length > 0) {
  console.error(`✖ Env belum lengkap (${production ? 'produksi' : 'development'}) — ${label}:`);
  for (const key of missing) console.error(`  - ${key}`);
  console.error('  Lihat .env.example dan docs/DEPLOY-CHECKLIST.md §4.');
  process.exit(1);
}

if (!quiet) {
  const total = required.length + (production ? productionRequired.length : 0);
  process.stdout.write(
    `✔ Env ${production ? 'produksi' : 'development'} lengkap (${total} variabel wajib) — ${label}\n`,
  );
}
