/**
 * Adapter penyedia domain (Fase 18, docs/11 §3).
 *
 * - `vercel`: Vercel Domains API, **nonaktif** tanpa `VERCEL_API_TOKEN` dan
 *   `VERCEL_PROJECT_ID`. Tanpa keduanya tidak ada panggilan keluar sama sekali.
 * - `mock`: deterministik untuk tes/e2e (tanpa jaringan).
 */

export type DomainProviderStatus = 'pending' | 'verified' | 'active' | 'failed';

export interface DomainCheckResult {
  status: DomainProviderStatus;
  /** Pesan galat penyedia (bila ada) untuk ditampilkan ke pemilik. */
  error?: string | null;
}

export interface DomainProvider {
  id: string;
  /** Daftarkan domain ke proyek (Vercel: POST /v10/projects/{id}/domains). */
  add(host: string): Promise<DomainCheckResult>;
  /** Cek status DNS/SSL (Vercel: GET /v9/projects/{id}/domains/{domain}). */
  check(host: string): Promise<DomainCheckResult>;
  /** Lepas domain dari proyek. */
  remove(host: string): Promise<void>;
}

export interface DomainEnv {
  VERCEL_API_TOKEN?: string;
  VERCEL_PROJECT_ID?: string;
  DOMAIN_PROVIDER?: string;
}

export const DOMAIN_DISABLED_MESSAGE =
  'Pengaturan domain otomatis belum aktif. Isi VERCEL_API_TOKEN dan VERCEL_PROJECT_ID di server; tanpa itu domain tidak bisa didaftarkan atau dicek.';

/** Provider aktif, atau `null` bila nonaktif (tanpa kredensial). */
export function resolveDomainProvider(
  env: DomainEnv,
  fetchImpl?: typeof fetch,
): DomainProvider | null {
  const requested = (env.DOMAIN_PROVIDER ?? '').trim().toLowerCase();
  if (requested === 'mock') return createMockDomainProvider();
  const token = (env.VERCEL_API_TOKEN ?? '').trim();
  const projectId = (env.VERCEL_PROJECT_ID ?? '').trim();
  if (!token || !projectId) return null;
  if (requested && requested !== 'vercel') return null;
  return createVercelProvider(token, projectId, fetchImpl ?? fetch);
}

interface VercelDomainResponse {
  name?: string;
  verified?: boolean;
  error?: { code?: string; message?: string };
}

/** Petakan balasan Vercel ke status internal. */
export function mapVercelStatus(payload: VercelDomainResponse): DomainCheckResult {
  if (payload.error?.message) {
    return { status: 'failed', error: payload.error.message };
  }
  if (payload.verified === true) return { status: 'active', error: null };
  if (payload.verified === false) return { status: 'pending', error: null };
  return { status: 'pending', error: null };
}

function createVercelProvider(
  token: string,
  projectId: string,
  fetchImpl: typeof fetch,
): DomainProvider {
  const base = `https://api.vercel.com/v10/projects/${encodeURIComponent(projectId)}/domains`;
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  const readJson = async (response: Response): Promise<VercelDomainResponse> => {
    try {
      return (await response.json()) as VercelDomainResponse;
    } catch {
      return {};
    }
  };

  return {
    id: 'vercel',
    async add(host) {
      const response = await fetchImpl(base, {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: host }),
      });
      const payload = await readJson(response);
      if (response.status === 409) {
        return { status: 'failed', error: 'Domain sudah terdaftar di proyek lain.' };
      }
      if (!response.ok) {
        return {
          status: 'failed',
          error: payload.error?.message ?? `Vercel menolak permintaan (${response.status}).`,
        };
      }
      const mapped = mapVercelStatus(payload);
      // Baru ditambahkan: DNS hampir selalu belum mengarah.
      return { status: mapped.status === 'active' ? 'active' : 'pending', error: mapped.error };
    },
    async check(host) {
      const response = await fetchImpl(
        `https://api.vercel.com/v9/projects/${encodeURIComponent(projectId)}/domains/${encodeURIComponent(host)}`,
        { method: 'GET', headers },
      );
      const payload = await readJson(response);
      if (!response.ok) {
        return {
          status: 'failed',
          error: payload.error?.message ?? `Vercel menolak permintaan (${response.status}).`,
        };
      }
      return mapVercelStatus(payload);
    },
    async remove(host) {
      await fetchImpl(
        `https://api.vercel.com/v9/projects/${encodeURIComponent(projectId)}/domains/${encodeURIComponent(host)}`,
        { method: 'DELETE', headers },
      );
    },
  };
}

/**
 * Mock deterministik: `add` selalu `pending`; `check` memakai aturan nama —
 * host yang mengandung `gagal`/`invalid` → `failed`, selain itu `active`
 * (mensimulasikan DNS yang sudah benar + SSL terbit).
 */
export function createMockDomainProvider(): DomainProvider {
  const registered = new Set<string>();
  return {
    id: 'mock',
    async add(host) {
      registered.add(host);
      return { status: 'pending', error: null };
    },
    async check(host) {
      if (!registered.has(host)) registered.add(host);
      if (/gagal|invalid/.test(host)) {
        return { status: 'failed', error: 'DNS belum mengarah ke Vercel.' };
      }
      return { status: 'active', error: null };
    },
    async remove(host) {
      registered.delete(host);
    },
  };
}
