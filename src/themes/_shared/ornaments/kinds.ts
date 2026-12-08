import { ORNAMENTS, type OrnamentName } from '@/themes/_shared/ornaments';

/**
 * Pemetaan `manifest.ornamentKind` → ornamen prosedural (docs/19 §A/§B).
 * Tema lama/manifest tanpa ornamen mengembalikan `undefined` (tanpa lapisan).
 * Nilai yang tidak dikenal juga `undefined`: manifest baru tidak boleh merusak render.
 */
const KIND_TO_ORNAMENT: Record<string, OrnamentName> = {
  // Minimalis / editorial
  'hairline-none': 'grain',
  // Floral & taman
  'floral-arch': 'floral-spray',
  'leaf-botanical': 'leaf-vine',
  // Kertas, vintage, surat (Fase 10A: vintage-letter)
  'paper-envelope': 'paper-texture',
  'paper-linen': 'paper-texture',
  'letter-stamp': 'postmark',
  'wax-seal': 'wax-seal',
  // Adat: batik, arabesque, ukiran
  'batik-parang': 'batik-parang',
  'batik-kawung': 'batik-kawung',
  'gebyok-gunungan': 'gunungan',
  arabesque: 'arabesque',
  'arabesque-geometric': 'arabesque',
  'geometric-arabesque': 'arabesque',
  'mihrab-arch': 'mihrab-arch',
  'crescent-star': 'crescent-star',
  carving: 'carving',
  'gebyok-carving': 'carving',
  // Bali (Fase 10B)
  'candi-bentar': 'candi-bentar',
  'bali-carving': 'karang-bentulu',
  'penjor-offering': 'penjor',
  'kamboja-petal': 'kamboja',
  // Royal & sinematik (Fase 10B)
  'velvet-curtain': 'curtain',
  'gold-frame': 'gold-frame',
  spotlight: 'spotlight',
  'film-strip': 'film-strip',
  // Korea, bintang, pantai (Fase 10C)
  'polaroid-stack': 'polaroid-stack',
  'moon-stars': 'crescent-star',
  'ocean-wave': 'ocean-wave',
  'kraft-wood': 'wood-texture',
  // Kayu & gelap
  'wood-grain': 'wood-texture',
  'film-grain': 'grain',
  // Kerangka
  'template-ornament': 'carving',
};

export function ornamentForKind(kind: string | undefined): OrnamentName | undefined {
  if (!kind) return undefined;
  return KIND_TO_ORNAMENT[kind];
}

/** True bila nama ornamen dikenal (dipakai `themes:check`). */
export function isKnownOrnament(name: string): name is OrnamentName {
  return name in ORNAMENTS;
}
