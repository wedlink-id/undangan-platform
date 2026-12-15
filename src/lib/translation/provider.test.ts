import { describe, expect, it, vi } from 'vitest';
import {
  TRANSLATION_DISABLED_MESSAGE,
  createMockProvider,
  mockTranslate,
  resolveTranslationProvider,
} from '@/lib/translation/provider';

describe('adapter terjemahan (Fase 17)', () => {
  it('nonaktif tanpa TRANSLATE_PROVIDER', () => {
    expect(resolveTranslationProvider({})).toBeNull();
    expect(resolveTranslationProvider({ TRANSLATE_API_KEY: 'ada-tapi-tanpa-provider' })).toBeNull();
  });

  it('provider nyata tanpa kunci tetap nonaktif (tidak memanggil jaringan)', () => {
    const fetchImpl = vi.fn();
    expect(resolveTranslationProvider({ TRANSLATE_PROVIDER: 'deepl' }, fetchImpl)).toBeNull();
    expect(resolveTranslationProvider({ TRANSLATE_PROVIDER: 'openai' }, fetchImpl)).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('provider tak dikenal diabaikan', () => {
    expect(
      resolveTranslationProvider({ TRANSLATE_PROVIDER: 'bing', TRANSLATE_API_KEY: 'x' }),
    ).toBeNull();
  });

  it('mock deterministik dan tidak menerjemahkan teks kosong', async () => {
    const provider = resolveTranslationProvider({ TRANSLATE_PROVIDER: 'mock' });
    expect(provider?.id).toBe('mock');
    const first = await provider!.translate(['Akad Nikah', '  ', 'Terima kasih'], 'en');
    const second = await provider!.translate(['Akad Nikah', '  ', 'Terima kasih'], 'en');
    expect(first).toEqual(['The Vows', '', 'Thank you']);
    expect(second).toEqual(first);
    expect(mockTranslate('Resepsi')).toBe('Reception');
  });

  it('mock mengembalikan teks tak dikenal apa adanya (bukan karangan)', async () => {
    const provider = createMockProvider();
    await expect(provider.translate(['Nama yang belum ada di glosarium'], 'en')).resolves.toEqual([
      'Nama yang belum ada di glosarium',
    ]);
  });

  it('adapter DeepL mengirim target EN dan memetakan urutan hasil', async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({ translations: [{ text: 'The Vows' }, { text: 'Reception' }] }),
    );
    const provider = resolveTranslationProvider(
      { TRANSLATE_PROVIDER: 'deepl', TRANSLATE_API_KEY: 'kunci-uji' },
      fetchImpl as unknown as typeof fetch,
    );
    expect(provider).not.toBeNull();
    const result = await provider!.translate(['Akad Nikah', 'Resepsi'], 'en');
    expect(result).toEqual(['The Vows', 'Reception']);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('deepl.com');
    expect(String(init.body)).toContain('target_lang=EN');
  });

  it('adapter DeepL melempar galat bila layanan menolak', async () => {
    const fetchImpl = vi.fn(async () => new Response('nope', { status: 401 }));
    const provider = resolveTranslationProvider(
      { TRANSLATE_PROVIDER: 'deepl', TRANSLATE_API_KEY: 'kunci-uji' },
      fetchImpl as unknown as typeof fetch,
    );
    await expect(provider!.translate(['Halo'], 'en')).rejects.toThrow(/401/);
  });

  it('pesan nonaktif menyebut env yang dibutuhkan', () => {
    expect(TRANSLATION_DISABLED_MESSAGE).toContain('TRANSLATE_PROVIDER');
    expect(TRANSLATION_DISABLED_MESSAGE).toContain('TRANSLATE_API_KEY');
  });
});
