/**
 * Validasi domain kustom (Fase 18, docs/11 §3).
 *
 * Aturan ketat, sengaja menolak:
 * - IP address (v4/v6) dan `localhost`,
 * - skema/path (mis. `https://contoh.com/undangan`),
 * - domain platform sendiri (dan subdomainnya) supaya tidak menabrak routing,
 * - label tidak valid, terlalu panjang, atau tanpa titik.
 */

export interface DomainValidationOk {
  ok: true;
  host: string;
}
export interface DomainValidationFail {
  ok: false;
  code: 'empty' | 'scheme' | 'ip' | 'localhost' | 'platform' | 'format' | 'length' | 'no-dot';
  message: string;
}
export type DomainValidation = DomainValidationOk | DomainValidationFail;

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const IPV4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;

/** Buang skema, port, path, dan huruf besar — semua yang tidak boleh dipakai. */
export function normalizeDomainInput(input: string): string {
  let value = input.trim().toLowerCase();
  value = value.replace(/^[a-z]+:\/\//, '');
  value = value.split('/')[0] ?? '';
  value = value.replace(/:\d+$/, '');
  value = value.replace(/\.$/, '');
  return value;
}

/** Domain platform (dan `www.`-nya) tidak boleh dipakai sebagai domain kustom. */
export function platformHostsFrom(appUrl: string | undefined, extra: string[] = []): string[] {
  const hosts = new Set<string>(['localhost', '127.0.0.1', '0.0.0.0']);
  if (appUrl) {
    try {
      const parsed = new URL(appUrl);
      const host = parsed.hostname.toLowerCase();
      hosts.add(host);
      hosts.add(`www.${host.replace(/^www\./, '')}`);
    } catch {
      // URL tidak valid: abaikan, bukan alasan menolak domain.
    }
  }
  for (const item of extra) hosts.add(item.toLowerCase());
  return [...hosts];
}

export function isIpAddress(host: string): boolean {
  if (IPV4.test(host)) {
    return host.split('.').every((part) => {
      const octet = Number(part);
      return Number.isInteger(octet) && octet >= 0 && octet <= 255;
    });
  }
  // IPv6 dalam bentuk apa pun (mengandung ':').
  return host.includes(':');
}

export function validateDomain(
  input: string,
  options: { platformHosts?: string[]; allowReservedTld?: boolean } = {},
): DomainValidation {
  const raw = input.trim();
  if (!raw) return { ok: false, code: 'empty', message: 'Domain wajib diisi.' };
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    return {
      ok: false,
      code: 'scheme',
      message: 'Tulis domain saja, tanpa http:// atau https:// (mis. undangan-namakami.com).',
    };
  }

  const host = normalizeDomainInput(raw);
  if (!host) return { ok: false, code: 'format', message: 'Format domain tidak valid.' };
  if (host.length > 253) return { ok: false, code: 'length', message: 'Domain terlalu panjang.' };
  if (host === 'localhost' || host.endsWith('.localhost')) {
    return { ok: false, code: 'localhost', message: 'localhost tidak bisa dipakai.' };
  }
  if (!host.includes('.')) {
    return {
      ok: false,
      code: 'no-dot',
      message: 'Domain harus memakai titik, mis. undangan-namakami.com.',
    };
  }
  if (isIpAddress(host)) {
    return { ok: false, code: 'ip', message: 'Alamat IP tidak bisa dipakai sebagai domain.' };
  }
  const platformHosts = options.platformHosts ?? [];
  if (
    platformHosts.some(
      (platform) =>
        host === platform || host.endsWith(`.${platform}`) || platform.endsWith(`.${host}`),
    )
  ) {
    return {
      ok: false,
      code: 'platform',
      message: 'Domain platform sendiri tidak bisa dipakai sebagai domain undangan.',
    };
  }

  const labels = host.split('.');
  if (labels.some((label) => !LABEL.test(label))) {
    return {
      ok: false,
      code: 'format',
      message: 'Gunakan huruf, angka, dan tanda hubung saja (tanpa spasi atau garis bawah).',
    };
  }
  const tld = labels[labels.length - 1] ?? '';
  if (tld.length < 2 || /^\d+$/.test(tld)) {
    return { ok: false, code: 'format', message: 'Akhiran domain tidak valid.' };
  }

  return { ok: true, host };
}

/** Instruksi DNS yang ditampilkan di dashboard (docs/11 §3). */
export const DNS_RECORDS = {
  a: { type: 'A', name: '@', value: '76.76.21.21' },
  cname: { type: 'CNAME', name: 'www', value: 'cname.vercel-dns.com' },
} as const;
