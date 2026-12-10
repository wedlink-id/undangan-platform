#!/usr/bin/env node
/* eslint-disable no-console -- CLI script: output to terminal is the point. */
/**
 * Buat super admin pertama untuk database produksi.
 *
 *   pnpm admin:create you@example.com
 *
 * Kenapa skrip, bukan seed SQL: kata sandi tidak boleh tertulis di repo, di
 * seed.sql, maupun di riwayat shell. Kata sandi dibaca interaktif dari terminal
 * (tanpa echo), minimal 12 karakter, dan tidak pernah menjadi argumen.
 *
 * Yang dilakukan:
 *   1. membuat user di auth.users lewat Admin API (service role, server saja),
 *   2. memastikan baris public.profiles dibuat dengan role super_admin,
 *   3. menolak bila sudah ada super admin — kecuali `--force` disertai konfirmasi.
 *
 * Yang dibutuhkan di env: NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY.
 *
 * Sejak Fase 26D, skrip menerima `--env-file` / `ENV_FILE` supaya kunci produksi
 * bisa disimpan terpisah dari `.env.local`:
 *
 *   pnpm admin:create you@example.com --env-file .env.production.local
 *
 * Target produksi mewajibkan konfirmasi mengetik nama proyek (DEPLOY_PROJECT_NAME).
 */
import { createClient } from '@supabase/supabase-js';
import { createInterface } from 'node:readline';
import { confirmProduction, describeTarget, formatTarget, loadEnv } from './lib/env-file.mjs';

const MIN_PASSWORD = 12;

const { args: argv, env: fileEnv, label: envFileLabel, exists: envFileExists } = loadEnv();
const email = argv
  .find((arg) => !arg.startsWith('-'))
  ?.trim()
  .toLowerCase();
const force = argv.includes('--force');
const dryRun = argv.includes('--dry-run');

/** Baca baris dari terminal tanpa menampilkan karakter (kata sandi). */
function askHidden(prompt) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    const output = process.stdout;

    if (!input.isTTY) {
      reject(
        new Error(
          'Kata sandi harus diketik di terminal interaktif. Skrip ini menolak membaca kata sandi dari pipe atau argumen.',
        ),
      );
      return;
    }

    output.write(prompt);
    input.setRawMode?.(true);
    input.resume();
    input.setEncoding('utf8');

    let value = '';
    const onData = (char) => {
      switch (char) {
        case '\u0003': // Ctrl+C
          input.setRawMode?.(false);
          input.pause();
          output.write('\n');
          reject(new Error('Dibatalkan.'));
          return;
        case '\r':
        case '\n':
          input.setRawMode?.(false);
          input.pause();
          input.removeListener('data', onData);
          output.write('\n');
          resolve(value);
          return;
        case '\u007f': // Backspace
        case '\b':
          value = value.slice(0, -1);
          return;
        default:
          value += char;
      }
    };
    input.on('data', onData);
  });
}

/** Baca baris biasa (untuk konfirmasi ya/tidak). */
function askLine(prompt) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      rl.close();
      resolve(answer.trim().toLowerCase());
    });
  });
}

function fail(message, hint) {
  console.error(`✖ ${message}`);
  if (hint) console.error(`  ${hint}`);
  process.exit(1);
}

function readEnv(name) {
  const value = fileEnv[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

async function main() {
  if (!email) {
    fail(
      'Email wajib: pnpm admin:create you@example.com [--env-file <berkas>]',
      'Lihat docs/DEPLOY-CHECKLIST.md §3.',
    );
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    fail(`Email tidak valid: ${email}`);
  }
  if (!envFileExists) {
    fail(
      `Berkas env tidak ditemukan: ${envFileLabel}`,
      'Salin .env.example atau pakai --env-file.',
    );
  }

  const url = readEnv('NEXT_PUBLIC_SUPABASE_URL');
  const serviceKey = readEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    fail(
      'NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi.',
      'Ambil dari Supabase → Project Settings → API. Jangan pernah memakai kunci ini di klien.',
    );
  }

  const target = describeTarget(fileEnv, envFileLabel);

  if (!dryRun) {
    try {
      const confirmed = await confirmProduction(target);
      if (!confirmed) {
        fail('Dibatalkan: nama proyek tidak cocok. Tidak ada akun yang dibuat.');
      }
    } catch (error) {
      fail(error instanceof Error ? error.message : String(error));
    }
  }

  if (dryRun) {
    console.log('Mode kering (--dry-run): tidak ada perubahan pada database.');
    console.log(formatTarget(target));
    console.log(`  email         : ${email}`);
    console.log(`  service role  : ${serviceKey.slice(0, 4)}… (tidak ditampilkan)`);
    console.log(
      '  langkah       : cek super admin → buat auth user → upsert profiles.role=super_admin',
    );
    return;
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Tolak bila sudah ada super admin, kecuali --force + konfirmasi.
  const { data: existingAdmins, error: adminError } = await supabase
    .from('profiles')
    .select('id, full_name')
    .eq('role', 'super_admin');

  if (adminError) {
    fail(`Gagal membaca tabel profiles: ${adminError.message}`);
  }

  if ((existingAdmins ?? []).length > 0) {
    if (!force) {
      fail(
        `Sudah ada ${existingAdmins.length} super admin (${existingAdmins
          .map((row) => row.full_name ?? row.id)
          .join(', ')}).`,
        'Bila memang ingin menambah super admin lain, jalankan ulang dengan --force.',
      );
    }
    const answer = await askLine(
      `Sudah ada ${existingAdmins.length} super admin. Tetap buat super admin baru untuk ${email}? (ketik "ya") `,
    );
    if (answer !== 'ya') {
      fail('Dibatalkan oleh pengguna.');
    }
  }

  // 2. Kata sandi interaktif.
  const password = await askHidden(
    `Kata sandi untuk ${email} (minimal ${MIN_PASSWORD} karakter): `,
  );
  if (password.length < MIN_PASSWORD) {
    fail(`Kata sandi minimal ${MIN_PASSWORD} karakter (yang diketik: ${password.length}).`);
  }
  const repeat = await askHidden('Ulangi kata sandi: ');
  if (password !== repeat) {
    fail('Kata sandi tidak sama.');
  }

  // 3. Buat auth user (email langsung terverifikasi: ini akun operator).
  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: 'Super Admin' },
  });

  if (createError || !created?.user) {
    fail(
      `Gagal membuat auth user: ${createError?.message ?? 'tidak diketahui'}`,
      'Bila email sudah terdaftar, gunakan fitur "jadikan super admin" lewat SQL atau hapus user lama lebih dulu.',
    );
  }

  // 4. Pastikan profil ada dan berperan super_admin. Trigger auth.users →
  //    profiles biasanya sudah membuat baris 'client', jadi ini upsert.
  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: created.user.id,
      full_name: 'Super Admin',
      role: 'super_admin',
      reseller_id: null,
    },
    { onConflict: 'id' },
  );

  if (profileError) {
    fail(
      `Auth user dibuat (${created.user.id}) tetapi profil gagal disimpan: ${profileError.message}`,
      'Perbaiki baris profiles secara manual sebelum memakai akun ini.',
    );
  }

  console.log(`✔ Super admin siap: ${email}`);
  console.log(
    '  Masuk di /login, lalu buka /admin. Hapus kata sandi ini dari ingatan/terminal Anda.',
  );
}

main().catch((error) => {
  console.error(`✖ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
