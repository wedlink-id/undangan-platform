#!/usr/bin/env node
/* eslint-disable no-console -- CLI script: ringkasan ke terminal adalah intinya. */
/**
 * Isi data awal database target (Fase 26D).
 *
 *   pnpm db:seed:prod --env-file .env.production.local
 *   pnpm db:seed:dev  --env-file .env.staging.local
 *
 * Aturan keamanan:
 *   - `seed.dev.sql` (akun demo kata sandi publik) DITOLAK bila target produksi.
 *   - `seed.prod.sql` (tanpa akun) mewajibkan konfirmasi mengetik nama proyek
 *     bila target produksi.
 *   - SQL dijalankan lewat `supabase db push --include-seed` dengan workdir
 *     sementara berisi satu berkas seed saja, jadi tidak perlu `psql` terpasang
 *     di Windows dan seed.dev tidak pernah ikut terbawa.
 *
 * Pakai `--dry-run` untuk melihat target dan berkas tanpa menyentuh database.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  assertSeedAllowed,
  confirmProduction,
  describeTarget,
  formatTarget,
  loadEnv,
  prepareSeedWorkdir,
  removeSeedWorkdir,
  supabaseCli,
} from './lib/env-file.mjs';

const { args, env, label, exists } = loadEnv();
const dryRun = args.includes('--dry-run');
const wantsProd = args.includes('--prod');
const wantsDev = args.includes('--dev');

if (args.includes('--help') || args.includes('-h') || (!wantsProd && !wantsDev)) {
  console.log(
    'Penggunaan: node scripts/db-seed.mjs (--prod|--dev) [--env-file <berkas>] [--dry-run]\n' +
      '  --prod      Jalankan supabase/seed.prod.sql (plans, themes, kata terlarang; tanpa akun).\n' +
      '  --dev       Jalankan supabase/seed.dev.sql (akun demo) — DITOLAK untuk produksi.\n' +
      '  --env-file  Berkas env target (default .env.local atau ENV_FILE).\n' +
      '  --dry-run   Tampilkan target & berkas SQL tanpa mengeksekusi apa pun.',
  );
  process.exit(wantsProd || wantsDev ? 0 : 1);
}

if (wantsProd && wantsDev) {
  console.error('✖ Pilih salah satu: --prod atau --dev, bukan keduanya.');
  process.exit(1);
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

const kind = wantsProd ? 'prod' : 'dev';
const target = describeTarget(env, label);

try {
  assertSeedAllowed(kind, target);
} catch (error) {
  console.error(`✖ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

const sqlFile = path.resolve(process.cwd(), 'supabase', `seed.${kind}.sql`);
if (!existsSync(sqlFile)) {
  console.error(`✖ Berkas SQL tidak ditemukan: ${path.relative(process.cwd(), sqlFile)}`);
  process.exit(1);
}

console.log(`Target seed.${kind}:`);
console.log(formatTarget(target));
console.log(`  berkas SQL   : ${path.relative(process.cwd(), sqlFile)}`);

if (dryRun) {
  console.log('\nMode kering (--dry-run): tidak ada perubahan database.');
  process.exit(0);
}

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

/**
 * Supabase CLI tidak bisa menjalankan satu berkas SQL di database remote.
 * Solusinya: workdir sementara yang memuat salinan migrasi (supaya CLI tahu
 * skema sudah mutakhir) + satu berkas seed di `db.seed.sql_paths`, lalu
 * `db push --include-seed`. `--yes` melewati prompt CLI setelah konfirmasi kita.
 */
const prepared = prepareSeedWorkdir({ kind, sqlFile });
let status = 1;
try {
  const command = supabaseCli([
    'db',
    'push',
    '--include-seed',
    `--remote=${databaseUrl}`,
    `--workdir=${prepared.workdir}`,
    '--yes',
  ]);
  console.log(`\n→ supabase db push --include-seed (${prepared.seedName})`);
  const result = spawnSync(command.command, command.args, {
    stdio: 'inherit',
    env: { ...process.env, SUPABASE_YES: 'true' },
  });
  if (result.error) {
    console.error(`✖ Gagal menjalankan Supabase CLI: ${result.error.message}`);
  } else {
    status = result.status ?? 1;
  }
} finally {
  removeSeedWorkdir(prepared.workdir);
}
process.exit(status);
