import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SCRIPT = join(ROOT, 'scripts', 'create-admin.mjs');

function run(args: string[], env: Record<string, string> = {}) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
}

describe('pnpm admin:create', () => {
  it('menolak tanpa argumen email dengan pesan yang jelas', () => {
    const result = run([]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Email wajib');
  });

  it('menolak email tidak valid', () => {
    const result = run(['bukan-email']);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Email tidak valid');
  });

  it('menolak bila env Supabase tidak diisi', () => {
    const result = run(['admin@contoh.id'], {
      NEXT_PUBLIC_SUPABASE_URL: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('NEXT_PUBLIC_SUPABASE_URL');
  });

  it('mode kering berhenti tanpa menyentuh database', () => {
    const result = run(['admin@contoh.id', '--dry-run'], {
      NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'service-role-palsu-1234',
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Mode kering');
    expect(result.stdout).toContain('admin@contoh.id');
    // Rahasia tidak boleh dicetak utuh.
    expect(result.stdout).not.toContain('service-role-palsu-1234');
  });

  it('kata sandi tidak pernah diterima lewat argumen', () => {
    const source = readFileSync(SCRIPT, 'utf8');
    // Skrip hanya mengambil argumen pertama sebagai email; kata sandi interaktif.
    expect(source).toMatch(/askHidden/);
    expect(source).toMatch(/isTTY/);
    expect(source).toContain('MIN_PASSWORD = 12');
  });
});

describe('service role tidak pernah masuk bundel klien', () => {
  function walk(dir: string, out: string[] = []): string[] {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      const stats = statSync(full);
      if (stats.isDirectory()) walk(full, out);
      else if (/\.(ts|tsx)$/.test(entry)) out.push(full);
    }
    return out;
  }

  const clientFiles = walk(join(ROOT, 'src', 'components')).concat(
    walk(join(ROOT, 'src', 'app')).filter((file) =>
      // Hanya berkas klien yang benar-benar dijalankan di browser.
      /['"]use client['"]/.test(readFileSync(file, 'utf8').slice(0, 200)),
    ),
  );

  it('tidak ada berkas "use client" yang mengimpor klien admin/service role', () => {
    const offenders = clientFiles.filter((file) => {
      const source = readFileSync(file, 'utf8');
      return (
        /from ['"]@\/lib\/auth\/admin-user['"]/.test(source) ||
        /SUPABASE_SERVICE_ROLE_KEY/.test(source) ||
        /getSupabaseAdminClient/.test(source)
      );
    });
    expect(offenders).toEqual([]);
  });

  it('service role hanya dibaca dari modul server (env, admin-user, storage)', () => {
    const allowed = new Set([
      join('src', 'lib', 'env.ts'),
      join('src', 'lib', 'auth', 'admin-user.ts'),
      join('src', 'lib', 'storage', 'index.ts'),
    ]);
    const offenders: string[] = [];

    for (const file of walk(join(ROOT, 'src'))) {
      // Berkas test boleh menyebut nama variabel; yang penting bukan kode runtime.
      if (/\.test\.tsx?$/.test(file)) continue;
      if (!/SUPABASE_SERVICE_ROLE_KEY/.test(readFileSync(file, 'utf8'))) continue;
      const relative = file.slice(ROOT.length + 1);
      if (![...allowed].some((suffix) => relative.endsWith(suffix))) {
        offenders.push(relative);
      }
    }
    expect(offenders).toEqual([]);
  });
});
