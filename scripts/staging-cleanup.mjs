#!/usr/bin/env node
/* eslint-disable no-console -- CLI script: ringkasan ke terminal adalah intinya. */
/**
 * Bersihkan data uji staging (`tests/e2e/staging-real.spec.ts`).
 *
 *   node scripts/staging-cleanup.mjs            # hapus data uji di staging
 *   node scripts/staging-cleanup.mjs --dry-run  # lihat apa yang akan dihapus
 *
 * Yang dihapus:
 *   1. Akun uji `stg-*@example.com` dan `integration-check-*@example.com`
 *      (beserta profil, undangan, tamu, ucapan, order, check-in lewat cascade FK).
 *   2. Berkas storage milik undangan uji: `public-media/<invitationId>/…` dan
 *      `private-media/proofs/<invitationId>/…` (storage tidak ikut cascade).
 *
 * Pengaman: skrip MENOLAK berjalan bila project ref Supabase bukan staging
 * (`paksqeozpqruxzjosqff`). Tidak ada perintah ke produksi.
 *
 * Kredensial dibaca dari `.env.local` (NEXT_PUBLIC_SUPABASE_URL +
 * SUPABASE_SERVICE_ROLE_KEY) atau environment. Nilai rahasia tidak pernah dicetak.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const STAGING_REF = 'paksqeozpqruxzjosqff';
const DRY_RUN = process.argv.includes('--dry-run');

const RESET = '\u001b[0m';
const GREEN = '\u001b[32m';
const RED = '\u001b[31m';
const YELLOW = '\u001b[33m';
const DIM = '\u001b[2m';

/** Akun yang dibuat oleh uji staging/manual. */
const TEST_EMAIL = /^(stg-|integration-check-)[a-z0-9-]*@example\.com$/i;

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return {};
  const result = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index === -1) continue;
    let value = trimmed.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[trimmed.slice(0, index).trim()] = value;
  }
  return result;
}

const env = {
  ...loadEnvFile(path.join(process.cwd(), '.env.local')),
  ...process.env,
};
const url = (env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim();
const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();

function stop(message) {
  console.error(`${RED}✖ ${message}${RESET}`);
  process.exit(1);
}

if (!url || !serviceKey) {
  stop('NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY tidak ada di .env.local.');
}

const ref = (url.match(/^https?:\/\/([a-z0-9]+)\.supabase\.co/) ?? [])[1] ?? '';
if (ref !== STAGING_REF) {
  stop(`DITOLAK: project ref "${ref || '?'}" bukan staging (${STAGING_REF}).`);
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** Semua user uji (paginated). */
async function findTestUsers() {
  const users = [];
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    const batch = data?.users ?? [];
    users.push(...batch.filter((user) => TEST_EMAIL.test(user.email ?? '')));
    if (batch.length < 200) break;
  }
  return users;
}

/** Hapus seluruh isi folder di satu bucket (list → remove per 100). */
async function emptyPrefix(bucket, prefix) {
  let removed = 0;
  const { data: listing, error } = await admin.storage
    .from(bucket)
    .list(prefix, { limit: 100, sortBy: { column: 'name', order: 'asc' } });
  if (error) throw new Error(`storage list ${bucket}/${prefix}: ${error.message}`);

  // Folder bisa bersarang; telusuri rekursif.
  for (const item of listing ?? []) {
    const childPath = `${prefix}/${item.name}`;
    if (item.id === null) {
      removed += await emptyPrefix(bucket, childPath);
      continue;
    }
    if (DRY_RUN) {
      removed += 1;
      continue;
    }
    const { error: removeError } = await admin.storage.from(bucket).remove([childPath]);
    if (removeError) throw new Error(`storage remove ${childPath}: ${removeError.message}`);
    removed += 1;
  }
  return removed;
}

async function main() {
  console.log(`${DIM}Target: ${url} (staging)${RESET}`);
  console.log(`${DIM}Mode: ${DRY_RUN ? 'dry-run' : 'hapus'}${RESET}\n`);

  const users = await findTestUsers();
  console.log(`· akun uji ditemukan: ${users.length}`);

  let invitations = 0;
  let files = 0;

  for (const user of users) {
    const { data: rows, error } = await admin
      .from('invitations')
      .select('id, slug')
      .eq('owner_id', user.id);
    if (error) throw new Error(`invitations ${user.email}: ${error.message}`);

    for (const invitation of rows ?? []) {
      invitations += 1;
      files += await emptyPrefix('public-media', invitation.id);
      files += await emptyPrefix('private-media', `proofs/${invitation.id}`);
    }

    if (DRY_RUN) continue;
    // Cascade FK: profiles → invitations → guests/orders/checkin_events.
    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) throw new Error(`deleteUser ${user.email}: ${deleteError.message}`);
  }

  // Sisa berkas uji bersufiks waktu (mis. integration-check-*) di bucket privat.
  const { data: privateRoot } = await admin.storage.from('private-media').list('', { limit: 100 });
  if (privateRoot?.length) {
    console.log(
      `${YELLOW}!${RESET} ${privateRoot.length} entri lain tersisa di private-media ` +
        '(tidak dihapus otomatis; bukan milik akun uji).',
    );
  }

  console.log('');
  console.log(
    `${GREEN}✔${RESET} ringkasan: ${users.length} akun, ${invitations} undangan, ` +
      `${files} berkas storage ${DRY_RUN ? 'akan dihapus' : 'dihapus'}.`,
  );

  // Verifikasi akhir: tidak ada akun uji tersisa.
  if (!DRY_RUN) {
    const remaining = await findTestUsers();
    if (remaining.length > 0) {
      stop(`${remaining.length} akun uji masih tersisa setelah pembersihan.`);
    }
    console.log(`${GREEN}✔${RESET} verifikasi: 0 akun uji tersisa.`);
  }
}

main().catch((error) => {
  stop(error instanceof Error ? error.message : String(error));
});
