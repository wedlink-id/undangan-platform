import { describe, expect, it } from 'vitest';
import {
  domainRewritePath,
  isPlatformHost,
  isRewriteExempt,
  normalizeHost,
  publicHostFor,
} from '@/lib/domains/host';

const context = { platformHosts: ['undangan.test', 'localhost', '127.0.0.1'] };

describe('pemetaan host → undangan (Fase 18)', () => {
  it('menormalkan port, huruf besar, dan titik akhir', () => {
    expect(normalizeHost('Undangan-NamaKami.COM:443')).toBe('undangan-namakami.com');
    expect(normalizeHost('contoh.com.')).toBe('contoh.com');
    expect(normalizeHost(null)).toBe('');
  });

  it('mengenali host platform termasuk subdomainnya', () => {
    expect(isPlatformHost('undangan.test', context)).toBe(true);
    expect(isPlatformHost('www.undangan.test', context)).toBe(true);
    expect(isPlatformHost('localhost:3000', context)).toBe(true);
    expect(isPlatformHost('undangan-namakami.com', context)).toBe(false);
    // Domain yang kebetulan berakhiran mirip platform bukan milik platform.
    expect(isPlatformHost('bukanundangan.test', context)).toBe(false);
  });

  it('host kosong dianggap platform (jangan rewrite permintaan tanpa Host)', () => {
    expect(isPlatformHost('', context)).toBe(true);
  });

  it('rewrite mempertahankan path, termasuk kode tamu', () => {
    expect(domainRewritePath('undangan-namakami.com', '/')).toBe('/domain/undangan-namakami.com');
    expect(domainRewritePath('undangan-namakami.com', '/budi-x5')).toBe(
      '/domain/undangan-namakami.com/budi-x5',
    );
    expect(domainRewritePath('undangan-namakami.com:443', '/a/b')).toBe(
      '/domain/undangan-namakami.com/a/b',
    );
  });

  it('aset, API, dan rute internal tidak ikut di-rewrite', () => {
    for (const path of [
      '/_next/static/app.js',
      '/api/og?slug=laras-bima',
      '/favicon.ico',
      '/logo.svg',
      '/domain/undangan-namakami.com',
    ]) {
      expect(isRewriteExempt(path)).toBe(true);
    }
    expect(isRewriteExempt('/')).toBe(false);
    expect(isRewriteExempt('/laras-bima')).toBe(false);
  });

  it('canonical memakai domain kustom hanya bila aktif/terverifikasi', () => {
    expect(publicHostFor('undangan-namakami.com', 'active', 'https://undangan.test')).toBe(
      'undangan-namakami.com',
    );
    expect(publicHostFor('undangan-namakami.com', 'verified', 'https://undangan.test')).toBe(
      'undangan-namakami.com',
    );
    // Domain mati (pending/failed/none) → kembali ke domain platform.
    for (const status of ['pending', 'failed', 'none', null]) {
      expect(publicHostFor('undangan-namakami.com', status, 'https://undangan.test')).toBe(
        'undangan.test',
      );
    }
  });
});
