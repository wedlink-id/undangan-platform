import { describe, expect, it } from 'vitest';
import {
  ASSISTANT_DEFAULT,
  assistantStorageKey,
  assistantTipsFor,
  parseAssistantState,
  serializeAssistantState,
} from '@/lib/dashboard/assistant';

describe('asisten bantuan: status per pengguna', () => {
  it('memakai kunci penyimpanan per akun', () => {
    expect(assistantStorageKey('user-1')).toBe('ud:assistant:user-1:v1');
    expect(assistantStorageKey('user-1')).not.toBe(assistantStorageKey('user-2'));
    expect(assistantStorageKey('')).toBe('ud:assistant:anon:v1');
  });

  it('membaca data kosong atau rusak sebagai bawaan', () => {
    expect(parseAssistantState(null)).toEqual(ASSISTANT_DEFAULT);
    expect(parseAssistantState('bukan json')).toEqual(ASSISTANT_DEFAULT);
    expect(parseAssistantState('{"muted":"ya","greeted":1}')).toEqual({
      muted: false,
      greeted: false,
    });
  });

  it('mengingat "diam dulu" dan balon sapaan yang sudah tampil', () => {
    const raw = serializeAssistantState({ muted: true, greeted: true });
    expect(parseAssistantState(raw)).toEqual({ muted: true, greeted: true });
    expect(parseAssistantState(serializeAssistantState({ muted: false, greeted: true }))).toEqual({
      muted: false,
      greeted: true,
    });
  });

  it('memilih tips sesuai menu, form, atau rute lama', () => {
    expect(assistantTipsFor('guests', 'daftar', '/configuration/x')).toEqual([
      'guestsImport',
      'guestsQueue',
    ]);
    expect(assistantTipsFor('appearance', 'content', '/configuration/x')).toEqual([
      'contentCore',
      'contentSave',
    ]);
    expect(assistantTipsFor('', '', '/configuration/x/content')).toEqual([
      'contentCore',
      'contentSave',
    ]);
    expect(assistantTipsFor('appearance', 'edit', '/configuration/x')).toEqual([
      'appearanceTheme',
      'appearanceUndo',
    ]);
    expect(assistantTipsFor('settings', 'lainnya', '/configuration/x')).toEqual([
      'settingsVersion',
      'settingsPrivacy',
    ]);
    expect(assistantTipsFor('help', 'faq', '/configuration/x')).toEqual([
      'genericTour',
      'genericHelp',
    ]);
  });
});
