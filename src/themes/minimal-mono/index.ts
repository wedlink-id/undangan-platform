import type { ThemeModule } from '@/themes/_core/contract';
import { manifest } from './manifest';
import { sections } from './sections';

const theme: ThemeModule = {
  manifest,
  tokens: manifest.defaultTokens,
  sections,
};

export default theme;
