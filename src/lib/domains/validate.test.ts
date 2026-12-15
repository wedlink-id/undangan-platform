import { describe, expect, it } from 'vitest';
import {
  isIpAddress,
  normalizeDomainInput,
  platformHostsFrom,
  validateDomain,
} from '@/lib/domains/validate';

const platformHosts = ['undangan.test', 'www.undangan.test', 'localhost'];

describe('validasi domain kustom (Fase 18)', () => {
  it('menerima domain wajar dan menormalkan huruf besar', () => {
    expect(validateDomain('Undangan-NamaKami.com')).toEqual({
      ok: true,
      host: 'undangan-namakami.com',
    });
    expect(validateDomain('  undangan.namakami.co.id  ')).toEqual({
      ok: true,
      host: 'undangan.namakami.co.id',
    });
  });

  it('menolak domain kosong', () => {
    const result = validateDomain('   ');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('empty');
  });

  it('menolak skema dan path', () => {
    const withScheme = validateDomain('https://undangan-namakami.com');
    expect(withScheme.ok).toBe(false);
    if (!withScheme.ok) expect(withScheme.code).toBe('scheme');

    // Path dibuang saat normalisasi, jadi yang divalidasi hanya host-nya.
    expect(normalizeDomainInput('https://undangan-namakami.com/undangan')).toBe(
      'undangan-namakami.com',
    );
  });

  it('menolak alamat IP dan localhost', () => {
    for (const value of ['76.76.21.21', '192.168.1.10', '::1']) {
      const result = validateDomain(value);
      expect(result.ok, value).toBe(false);
      if (!result.ok) expect(['ip', 'no-dot', 'format']).toContain(result.code);
    }
    expect(isIpAddress('76.76.21.21')).toBe(true);
    expect(isIpAddress('undangan-namakami.com')).toBe(false);

    const local = validateDomain('localhost');
    expect(local.ok).toBe(false);
    const subLocal = validateDomain('undangan.localhost');
    expect(subLocal.ok).toBe(false);
  });

  it('menolak domain platform sendiri dan subdomainnya', () => {
    expect(validateDomain('undangan.test', { platformHosts }).ok).toBe(false);
    const sub = validateDomain('demo.undangan.test', { platformHosts });
    expect(sub.ok).toBe(false);
    if (!sub.ok) expect(sub.code).toBe('platform');
  });

  it('menolak format tidak valid', () => {
    for (const value of ['tanpa-titik', 'spasi di domain.com', 'garis_bawah.com', 'a..b.com']) {
      expect(validateDomain(value).ok, value).toBe(false);
    }
    expect(validateDomain('undangan.123').ok).toBe(false);
    expect(validateDomain(`${'a'.repeat(64)}.com`).ok).toBe(false);
  });

  it('mengambil daftar host platform dari URL aplikasi', () => {
    const hosts = platformHostsFrom('https://undangan.test', ['domain-lain.test']);
    expect(hosts).toContain('undangan.test');
    expect(hosts).toContain('www.undangan.test');
    expect(hosts).toContain('localhost');
    expect(hosts).toContain('domain-lain.test');
  });
});
