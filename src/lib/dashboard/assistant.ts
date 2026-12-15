/**
 * Status asisten bantuan per pengguna (Fase 13C).
 *
 * Dua hal yang harus diingat: tombol "Diam dulu" (agar asisten tidak mengganggu)
 * dan balon sapaan (muncul sekali, lalu tidak lagi). Keduanya per akun supaya
 * perilakunya konsisten di semua undangan, dan tetap bisa dipulihkan.
 */

export interface AssistantState {
  muted: boolean;
  greeted: boolean;
}

export const ASSISTANT_DEFAULT: AssistantState = { muted: false, greeted: false };

export function assistantStorageKey(userId: string): string {
  return `ud:assistant:${userId || 'anon'}:v1`;
}

export function parseAssistantState(raw: string | null | undefined): AssistantState {
  if (!raw) return { ...ASSISTANT_DEFAULT };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return { ...ASSISTANT_DEFAULT };
    const candidate = parsed as { muted?: unknown; greeted?: unknown };
    return {
      muted: candidate.muted === true,
      greeted: candidate.greeted === true,
    };
  } catch {
    return { ...ASSISTANT_DEFAULT };
  }
}

export function serializeAssistantState(state: AssistantState): string {
  return JSON.stringify({ muted: state.muted === true, greeted: state.greeted === true });
}

/** Id tips untuk area dashboard yang sedang dibuka (dipakai untuk i18n). */
export type AssistantTipId =
  | 'guestsImport'
  | 'guestsQueue'
  | 'contentCore'
  | 'contentSave'
  | 'appearanceTheme'
  | 'appearanceUndo'
  | 'settingsVersion'
  | 'settingsPrivacy'
  | 'genericTour'
  | 'genericHelp';

export function assistantTipsFor(
  menuKey: string,
  formKey: string,
  pathname: string,
): AssistantTipId[] {
  const inGuests =
    menuKey === 'guests' || pathname.includes('/guests') || pathname.includes('/wishes');
  const inContent =
    pathname.includes('/content') ||
    pathname.includes('/gallery') ||
    (menuKey === 'appearance' && (formKey === 'content' || formKey === 'gallery'));
  const inAppearance = !inContent && (menuKey === 'appearance' || pathname.includes('/appearance'));
  const inSettings = menuKey === 'settings' || pathname.includes('/settings');

  if (inGuests) return ['guestsImport', 'guestsQueue'];
  if (inContent) return ['contentCore', 'contentSave'];
  if (inAppearance) return ['appearanceTheme', 'appearanceUndo'];
  if (inSettings) return ['settingsVersion', 'settingsPrivacy'];
  return ['genericTour', 'genericHelp'];
}
