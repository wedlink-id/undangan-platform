import type { ThemeModule } from '@/themes/_core/contract';
import { manifest } from './manifest';
import { sections } from './sections';

/** Entry keluarga tema. Opening/Decor opsional: import dari `_core/openings`. */
const theme: ThemeModule = {
  manifest,
  tokens: manifest.defaultTokens,
  sections,
};

export default theme;
