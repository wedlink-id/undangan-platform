#!/usr/bin/env node
/* eslint-disable no-console -- CLI script: ringkasan ke terminal adalah intinya. */
/**
 * Dorong migrasi Supabase ke database target (Fase 26D).
 *
 *   pnpm db:push
 *   pnpm db:push --env-file .env.production.local
 *   ENV_FILE=.env.production.local pnpm db:push
 *
 * Kenapa skrip ini, bukan `supabase db push` langsung: aplikasi memakai dua
 * lingkungan (staging & produksi) dan `.env.local` tidak boleh ditimpa. Skrip
 * membaca DATABASE_URL dari berkas yang dipilih, menampilkan target tanpa
 * membocorkan kredensial, dan mewajibkan mengetik nama proyek bila target
 * terdeteksi produksi.
 *
 * DATABASE_URL di sini adalah **Session pooler, port 5432** (bukan port 5433
 * transaction pooler): migrasi butuh sesi panjang untuk DDL. Aplikasi di Vercel
 * TIDAK memakai DATABASE_URL (lihat docs/DEPLOY-CHECKLIST.md §4).
 */
import { spawnSync } from 'node:child_process';
import {
  confirmProduction,
  describeTarget,
  formatTarget,
  loadEnv,
  supabaseCli,
} from './lib/env-file.mjs';

const { args, env, label, exists } = loadEnv();

if (args.includes('--help') || args.includes('-h')) {
  console.log(
    'Penggunaan: pnpm db:push [--env-file <berkas>]\n' +
      '  --env-file  Berkas env target (default .env.local atau ENV_FILE).\n' +
      '  DATABASE_URL wajib ada di berkas itu (Session pooler port 5432).',
  );
  process.exit(0);
}

if (!exists) {
  console.error(`✖ Berkas env tidak ditemukan: ${label}`);
  process.exit(1);
}

const databaseUrl = String(env.DATABASE_URL ?? '').trim();
if (!databaseUrl) {
  console.error(`✖ DATABASE_URL kosong di ${label}.`);
  console.error(
    '  Ambil dari Supabase → Project Settings → Database → Connection string (Session pooler).',
  );
  process.exit(1);
}

const target = describeTarget(env, label);
console.log('Target migrasi:');
console.log(formatTarget(target));

try {
  const confirmed = await confirmProduction(target);
  if (!confirmed) {
    console.error('✖ Dibatalkan: nama proyek tidak cocok. Tidak ada perubahan database.');
    process.exit(1);
  }
} catch (error) {
  console.error(`✖ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

const command = supabaseCli(['db', 'push', `--remote=${databaseUrl}`, '--yes']);
console.log('\n→ supabase db push (semua berkas supabase/migrations)');
const result = spawnSync(command.command, command.args, {
  stdio: 'inherit',
  env: { ...process.env, SUPABASE_YES: 'true' },
});
if (result.error) {
  console.error(`✖ Gagal menjalankan Supabase CLI: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
