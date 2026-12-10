import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  assertSeedAllowed,
  confirmProduction,
  describeTarget,
  isProductionTarget,
  parseEnvText,
  prepareSeedWorkdir,
  removeSeedWorkdir,
  resolveEnvFile,
  supabaseProjectRef,
} from '../../scripts/lib/env-file.mjs';

describe('parseEnvText', () => {
  it('membaca pasangan KEY=VALUE, mengabaikan komentar, membuka kutip', () => {
    const result = parseEnvText(
      ['# komentar', 'A=1', 'B="dua kata"', "C='tiga'", 'KOSONG='].join('\n'),
    );
    expect(result).toEqual({ A: '1', B: 'dua kata', C: 'tiga', KOSONG: '' });
  });
});

describe('resolveEnvFile', () => {
  it('default .env.local', () => {
    const result = resolveEnvFile([], { env: {}, cwd: 'D:/proyek' });
    expect(result.label).toBe('.env.local');
    expect(result.args).toEqual([]);
  });

  it('mendukung --env-file=path dan membuang argumennya', () => {
    const result = resolveEnvFile(['admin@example.com', '--env-file=.env.production.local'], {
      env: {},
      cwd: 'D:/proyek',
    });
    expect(result.label).toBe('.env.production.local');
    expect(result.args).toEqual(['admin@example.com']);
  });

  it('mendukung --env-file path', () => {
    const result = resolveEnvFile(['--env-file', '.env.staging.local'], {
      env: {},
      cwd: 'D:/proyek',
    });
    expect(result.label).toBe('.env.staging.local');
    expect(result.args).toEqual([]);
  });

  it('ENV_FILE dipakai bila tidak ada argumen', () => {
    const result = resolveEnvFile([], {
      env: { ENV_FILE: '.env.production.local' },
      cwd: 'D:/proyek',
    });
    expect(result.label).toBe('.env.production.local');
  });

  it('argumen menang atas ENV_FILE', () => {
    const result = resolveEnvFile(['--env-file=.env.staging.local'], {
      env: { ENV_FILE: '.env.production.local' },
      cwd: 'D:/proyek',
    });
    expect(result.label).toBe('.env.staging.local');
  });
});

describe('isProductionTarget', () => {
  it('menghormati DEPLOY_ENV eksplisit', () => {
    expect(isProductionTarget({ DEPLOY_ENV: 'production' }, '.env.local')).toBe(true);
    expect(isProductionTarget({ DEPLOY_ENV: 'staging' }, '.env.production.local')).toBe(false);
  });

  it('mendeteksi nama berkas produksi tanpa salah menangkap "product"', () => {
    expect(isProductionTarget({}, '.env.production.local')).toBe(true);
    expect(isProductionTarget({}, 'env-prod')).toBe(true);
    expect(isProductionTarget({}, '.env.local')).toBe(false);
    expect(isProductionTarget({}, '.env.product-catalog')).toBe(false);
  });
});

describe('supabaseProjectRef', () => {
  it('mengambil ref dari URL Supabase', () => {
    expect(supabaseProjectRef({ NEXT_PUBLIC_SUPABASE_URL: 'https://abcdefgh.supabase.co' })).toBe(
      'abcdefgh',
    );
  });

  it('mengambil ref dari Session pooler tanpa membocorkan kredensial', () => {
    expect(
      supabaseProjectRef({
        DATABASE_URL:
          'postgresql://postgres.abcdefgh:rahasia@aws-1-ap-northeast-2.pooler.supabase.com:5432/postgres',
      }),
    ).toBe('abcdefgh');
  });

  it('null bila tidak ada petunjuk', () => {
    expect(supabaseProjectRef({})).toBeNull();
  });
});

describe('describeTarget', () => {
  it('tidak memuat kredensial di ringkasan', () => {
    const target = describeTarget(
      {
        NEXT_PUBLIC_APP_URL: 'https://undangan.example',
        NEXT_PUBLIC_SUPABASE_URL: 'https://abcdefgh.supabase.co',
        DATABASE_URL:
          'postgresql://postgres.abcdefgh:rahasia@aws-1-ap-northeast-2.pooler.supabase.com:5432/postgres',
        DEPLOY_PROJECT_NAME: 'Undangan Produksi',
      },
      '.env.production.local',
    );
    expect(target.isProduction).toBe(true);
    expect(target.projectName).toBe('Undangan Produksi');
    expect(target.appHost).toBe('undangan.example');
    expect(JSON.stringify(target)).not.toContain('rahasia');
  });
});

describe('assertSeedAllowed', () => {
  it('menolak seed.dev untuk produksi', () => {
    expect(() => assertSeedAllowed('dev', { isProduction: true })).toThrow(/DITOLAK/);
  });

  it('mengizinkan seed.prod dan seed.dev non-produksi', () => {
    expect(() => assertSeedAllowed('prod', { isProduction: true })).not.toThrow();
    expect(() => assertSeedAllowed('dev', { isProduction: false })).not.toThrow();
  });
});

describe('confirmProduction', () => {
  it('langsung lolos untuk target non-produksi', async () => {
    await expect(confirmProduction({ isProduction: false }, { isTTY: false })).resolves.toBe(true);
  });

  it('menolak terminal non-interaktif untuk produksi', async () => {
    await expect(
      confirmProduction({ isProduction: true, projectName: 'X' }, { isTTY: false }),
    ).rejects.toThrow(/tidak interaktif/);
  });

  it('hanya lolos bila nama proyek diketik persis', async () => {
    const target = {
      isProduction: true,
      projectName: 'Undangan Produksi',
      envFile: '.env.production.local',
      appUrl: 'https://undangan.example',
      appHost: 'undangan.example',
      projectRef: 'abcdefgh',
      databaseHost: 'db.example:5432',
    };
    const options = { isTTY: true, log: () => {}, ask: async () => 'Undangan Produksi' };
    await expect(confirmProduction(target, options)).resolves.toBe(true);

    const wrong = { ...options, ask: async () => 'undangan produksi' };
    await expect(confirmProduction(target, wrong)).resolves.toBe(false);
  });
});

describe('prepareSeedWorkdir', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'seed-wd-'));
  const migrationsDir = join(cwd, 'supabase', 'migrations');
  const sqlFile = join(cwd, 'supabase', 'seed.prod.sql');
  mkdirSync(migrationsDir, { recursive: true });
  writeFileSync(join(migrationsDir, '20260101000000_init.sql'), 'select 1;\n');
  writeFileSync(join(migrationsDir, '.gitkeep'), '');
  writeFileSync(sqlFile, 'select 1;\n');
  writeFileSync(join(cwd, 'supabase', 'seed.dev.sql'), 'select 2;\n');

  afterAll(() => {
    removeSeedWorkdir(join(cwd, 'tmp', 'seed-workdir'));
    rmSync(cwd, { recursive: true, force: true });
  });

  it('menyalin migrasi & hanya satu berkas seed yang diminta', () => {
    const prepared = prepareSeedWorkdir({ cwd, kind: 'prod', sqlFile, migrationsDir });

    expect(prepared.seedName).toBe('seed.prod.sql');
    const supabaseDir = join(prepared.workdir, 'supabase');
    expect(existsSync(join(supabaseDir, 'migrations', '20260101000000_init.sql'))).toBe(true);
    expect(existsSync(join(supabaseDir, 'seed.prod.sql'))).toBe(true);
    // seed.dev.sql tidak boleh ikut — akun demo kata sandi publik.
    expect(existsSync(join(supabaseDir, 'seed.dev.sql'))).toBe(false);

    const config = JSON.parse(readFileSync(join(supabaseDir, 'config.jsonc'), 'utf8')) as {
      db: { seed: { enabled: boolean; sql_paths: string[] } };
    };
    expect(config.db.seed.enabled).toBe(true);
    expect(config.db.seed.sql_paths).toEqual(['./seed.prod.sql']);
    expect(config.db.seed.sql_paths.join()).not.toContain('dev');
  });

  it('membuat ulang workdir bersih pada pemanggilan kedua', () => {
    const prepared = prepareSeedWorkdir({ cwd, kind: 'dev', sqlFile, migrationsDir });
    expect(prepared.seedName).toBe('seed.dev.sql');
    const supabaseDir = join(prepared.workdir, 'supabase');
    expect(existsSync(join(supabaseDir, 'seed.prod.sql'))).toBe(false);
    expect(existsSync(join(supabaseDir, 'seed.dev.sql'))).toBe(true);
  });

  it('menghapus workdir tanpa error', () => {
    const prepared = prepareSeedWorkdir({ cwd, kind: 'prod', sqlFile, migrationsDir });
    expect(existsSync(prepared.workdir)).toBe(true);
    removeSeedWorkdir(prepared.workdir);
    expect(existsSync(prepared.workdir)).toBe(false);
    // memanggil dua kali tetap aman (force)
    expect(() => removeSeedWorkdir(prepared.workdir)).not.toThrow();
  });
});
