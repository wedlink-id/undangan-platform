/* eslint-disable no-console -- helper CLI: prompt konfirmasi produksi dicetak ke terminal. */
/**
 * Helper bersama untuk skrip CLI deploy (Fase 26D).
 *
 * Tujuan: skrip bisa diarahkan ke berkas env lain tanpa menimpa `.env.local`,
 * mis. `.env.production.local`. Semua keputusan berbahaya (menulis ke database
 * produksi) wajib melewati konfirmasi interaktif di sini — bukan di masing-masing
 * skrip — supaya perilakunya konsisten.
 *
 * Berkas ini murni Node (tanpa dependency) agar bisa diuji unit dan dipakai
 * `create-admin`, `db-push`, `db-seed`, dan `check-env`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';

export const DEFAULT_ENV_FILE = '.env.local';

/** Baca teks env sederhana (KEY=VALUE, komentar #, kutip tunggal/ganda). */
export function parseEnvText(text) {
  const result = {};
  for (const line of String(text).split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    if (!key) continue;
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

/**
 * Tentukan berkas env dari `--env-file=path`, `--env-file path`, atau `ENV_FILE`.
 * Argumen yang dikenali dibuang dari daftar supaya bisa diteruskan ke pemanggil.
 */
export function resolveEnvFile(
  argv = process.argv.slice(2),
  { env = process.env, cwd = process.cwd() } = {},
) {
  const args = [...argv];
  let file = env.ENV_FILE?.trim();

  const inline = args.findIndex((arg) => arg.startsWith('--env-file='));
  if (inline !== -1) {
    file = args[inline].slice('--env-file='.length).trim();
    args.splice(inline, 1);
  } else {
    const index = args.indexOf('--env-file');
    if (index !== -1) {
      file = String(args[index + 1] ?? '').trim();
      args.splice(index, 2);
    }
  }

  const label = file || DEFAULT_ENV_FILE;
  return { file: path.resolve(cwd, label), label, args };
}

/** Muat env: nilai dari berkas MENANG atas process.env (berkas = niat eksplisit). */
export function loadEnv({ argv, env = process.env, cwd = process.cwd() } = {}) {
  const resolved = resolveEnvFile(argv, { env, cwd });
  const exists = fs.existsSync(resolved.file);
  const fromFile = exists ? parseEnvText(fs.readFileSync(resolved.file, 'utf8')) : {};
  return { ...resolved, exists, env: { ...env, ...fromFile } };
}

/** Ambil project ref dari URL Supabase atau connection string, tanpa membocorkan kredensial. */
export function supabaseProjectRef(env) {
  const url = String(env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim();
  if (url) {
    try {
      const host = new URL(url).hostname;
      const match = host.match(/^([a-z0-9-]+)\.supabase\.(co|in)$/i);
      if (match) return match[1];
    } catch {
      // bukan URL valid — coba connection string di bawah
    }
  }

  const databaseUrl = String(env.DATABASE_URL ?? '').trim();
  if (databaseUrl) {
    // Pooler: postgresql://postgres.<ref>:password@host:5432/postgres
    const pooler = databaseUrl.match(/\/\/postgres\.([a-z0-9-]+):/i);
    if (pooler) return pooler[1];
    // Langsung: postgresql://postgres:...@db.<ref>.supabase.co:5432/postgres
    const direct = databaseUrl.match(/@db\.([a-z0-9-]+)\.supabase\.(co|in)/i);
    if (direct) return direct[1];
  }
  return null;
}

/** Host database saja (tanpa user/password) untuk ditampilkan ke terminal. */
export function databaseHost(env) {
  const databaseUrl = String(env.DATABASE_URL ?? '').trim();
  if (!databaseUrl) return null;
  try {
    return new URL(databaseUrl).host;
  } catch {
    return null;
  }
}

/** True bila nilai env menandai produksi (eksplisit atau dari nama berkas). */
export function isProductionTarget(env, envFileLabel = '') {
  const declared = String(env.DEPLOY_ENV ?? '')
    .trim()
    .toLowerCase();
  if (declared === 'production' || declared === 'prod') return true;
  if (declared === 'staging' || declared === 'development' || declared === 'dev') return false;
  if (String(env.VERCEL_ENV ?? '').toLowerCase() === 'production') return true;

  const base = path.basename(String(envFileLabel)).toLowerCase();
  // Cocokkan .env.production.local, .env.prod, env-production, dst — bukan "product".
  return /(^|[._-])prod(uction)?([._-]|$)/.test(base);
}

/**
 * Ringkasan target yang aman ditampilkan (tanpa kunci/password).
 * `projectName` dipakai sebagai frasa konfirmasi; isi `DEPLOY_PROJECT_NAME`.
 */
export function describeTarget(env, envFileLabel = '') {
  const appUrl = String(env.NEXT_PUBLIC_APP_URL ?? '').trim() || null;
  let appHost = null;
  if (appUrl) {
    try {
      appHost = new URL(appUrl).host;
    } catch {
      appHost = null;
    }
  }
  const projectRef = supabaseProjectRef(env);
  return {
    envFile: envFileLabel || DEFAULT_ENV_FILE,
    appUrl,
    appHost,
    projectRef,
    projectName: String(env.DEPLOY_PROJECT_NAME ?? '').trim() || projectRef,
    databaseHost: databaseHost(env),
    isProduction: isProductionTarget(env, envFileLabel),
  };
}

/** Ringkasan satu blok untuk terminal. Tidak pernah memuat nilai rahasia. */
export function formatTarget(target) {
  return [
    `  berkas env   : ${target.envFile}`,
    `  aplikasi     : ${target.appHost ?? '(tidak diisi)'}`,
    `  project ref  : ${target.projectRef ?? '(tidak diketahui)'}`,
    `  host database: ${target.databaseHost ?? '(tidak diisi)'}`,
    `  mode         : ${target.isProduction ? 'PRODUKSI' : 'non-produksi'}`,
  ].join('\n');
}

/** Baca satu baris dari terminal. */
export function askLine(prompt) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

/**
 * Konfirmasi wajib sebelum menyentuh database produksi: pengguna harus mengetik
 * nama proyek persis. Menolak di terminal non-interaktif (CI/pipe).
 *
 * @returns {Promise<boolean>} true bila boleh lanjut.
 */
export async function confirmProduction(target, options = {}) {
  const log = options.log ?? console.log;
  const ask = options.ask ?? askLine;
  const isTTY = options.isTTY ?? Boolean(process.stdin.isTTY);

  if (!target.isProduction) return true;

  if (!isTTY) {
    throw new Error(
      'Target terdeteksi PRODUKSI, tetapi terminal tidak interaktif (CI/pipe). ' +
        'Konfirmasi mengetik nama proyek hanya bisa dilakukan di terminal sungguhan.',
    );
  }

  if (!target.projectName) {
    throw new Error(
      'Target PRODUKSI tetapi nama proyek tidak diketahui. Isi DEPLOY_PROJECT_NAME di berkas env produksi.',
    );
  }

  log('\n⚠  TARGET PRODUKSI');
  log(formatTarget(target));
  const answer = await ask(
    `Ketik nama proyek "${target.projectName}" untuk melanjutkan (selain itu dibatalkan): `,
  );
  return answer === target.projectName;
}

/**
 * Tolak seed.dev terhadap produksi. Dipakai `scripts/db-seed.mjs`; diekspor agar
 * bisa diuji tanpa menjalankan database.
 */
export function assertSeedAllowed(kind, target) {
  if (kind !== 'prod' && kind !== 'dev') {
    throw new Error(`Jenis seed tidak dikenal: ${kind}. Gunakan "prod" atau "dev".`);
  }
  if (kind === 'dev' && target.isProduction) {
    throw new Error(
      'DITOLAK: seed.dev.sql berisi akun demo berkata sandi publik dan tidak boleh dijalankan ke produksi. ' +
        'Gunakan seed.prod.sql (tanpa akun).',
    );
  }
}

/**
 * Siapkan workdir sementara untuk menjalankan `seed.prod.sql` di database remote.
 *
 * Kenapa perlu: Supabase CLI tidak punya perintah "jalankan berkas SQL" untuk
 * database remote (`db push` hanya menjalankan migrasi + seed yang terdaftar di
 * config). Karena `supabase/config.jsonc` memuat **dua** seed (prod + dev), kita
 * membuat workdir kecil berisi salinan migrasi + satu berkas seed saja, lalu
 * memakai `db push --include-seed`. Workdir dibuat di `tmp/` (gitignored) agar
 * tidak pernah menyentuh konfigurasi proyek.
 */
export function prepareSeedWorkdir({
  cwd = process.cwd(),
  kind,
  sqlFile,
  migrationsDir = path.join(cwd, 'supabase', 'migrations'),
}) {
  const root = path.join(cwd, 'tmp', 'seed-workdir');
  const supabaseDir = path.join(root, 'supabase');
  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(path.join(supabaseDir, 'migrations'), { recursive: true });
  if (fs.existsSync(migrationsDir)) {
    fs.cpSync(migrationsDir, path.join(supabaseDir, 'migrations'), { recursive: true });
  }

  const seedName = `seed.${kind}.sql`;
  fs.copyFileSync(sqlFile, path.join(supabaseDir, seedName));
  fs.writeFileSync(
    path.join(supabaseDir, 'config.jsonc'),
    JSON.stringify(
      {
        project_id: 'undangan_seed',
        db: { seed: { enabled: true, sql_paths: [`./${seedName}`] } },
      },
      null,
      2,
    ) + '\n',
  );

  return { workdir: root, supabaseDir, seedName };
}

/** Hapus workdir seed sementara (dipanggil di blok finally). */
export function removeSeedWorkdir(workdir) {
  fs.rmSync(workdir, { recursive: true, force: true });
}

/**
 * Perintah Supabase CLI lokal. Memakai Node untuk menjalankan JS CLI agar aman di
 * Windows (argumen tidak di-escape oleh shell) dan tidak bergantung pada PATH.
 */
export function supabaseCli(args, { cwd = process.cwd() } = {}) {
  const local = path.join(cwd, 'node_modules', 'supabase', 'dist', 'supabase.js');
  if (fs.existsSync(local)) {
    return { command: process.execPath, args: [local, ...args] };
  }
  return { command: process.platform === 'win32' ? 'supabase.cmd' : 'supabase', args };
}
