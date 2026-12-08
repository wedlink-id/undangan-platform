import type { ThemeModule } from '@/themes/_core/contract';
import { manifest } from './manifest';
import { Decor, sections } from './sections';

/** Javanese Batik — dimuat lazy (chunk tema sendiri, docs/06 §5). */
const theme: ThemeModule = {
  manifest,
  tokens: manifest.defaultTokens,
  sections,
  Decor,
};

export default theme;
