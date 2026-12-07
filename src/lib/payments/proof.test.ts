import { describe, expect, it } from 'vitest';
import { buildProofKey, validateProofFile } from '@/lib/payments/proof';

describe('validateProofFile', () => {
  it('menerima JPG, PNG, dan PDF yang wajar', () => {
    expect(validateProofFile({ mime: 'image/jpeg', size: 1000, filename: 'bukti.jpg' })).toEqual({
      ok: true,
      extension: 'jpg',
      isImage: true,
    });
    expect(validateProofFile({ mime: 'image/png', size: 1000, filename: 'bukti.png' })).toEqual({
      ok: true,
      extension: 'png',
      isImage: true,
    });
    expect(
      validateProofFile({ mime: 'application/pdf', size: 1000, filename: 'bukti.pdf' }),
    ).toEqual({
      ok: true,
      extension: 'pdf',
      isImage: false,
    });
  });

  it('menolak berkas kosong dan yang lebih dari 5 MB', () => {
    expect(validateProofFile({ mime: 'image/png', size: 0, filename: 'a.png' }).ok).toBe(false);
    expect(
      validateProofFile({ mime: 'image/png', size: 5 * 1024 * 1024 + 1, filename: 'a.png' }).ok,
    ).toBe(false);
  });

  it('menolak format berbahaya walau mime dipalsukan', () => {
    expect(validateProofFile({ mime: 'image/svg+xml', size: 100, filename: 'x.svg' }).ok).toBe(
      false,
    );
    expect(validateProofFile({ mime: 'text/html', size: 100, filename: 'x.html' }).ok).toBe(false);
    expect(validateProofFile({ mime: 'application/zip', size: 100, filename: 'x.zip' }).ok).toBe(
      false,
    );
  });

  it('menolak ekstensi yang tidak sesuai jenis berkas', () => {
    const result = validateProofFile({ mime: 'image/png', size: 100, filename: 'bukti.pdf' });
    expect(result.ok).toBe(false);
  });
});

describe('buildProofKey', () => {
  it('membuang karakter berbahaya dari id', () => {
    const key = buildProofKey('../inv/../x', 'order/1', 'id<script>', 'png');
    expect(key).toBe('proofs/invx/order1/idscript.png');
  });
});
