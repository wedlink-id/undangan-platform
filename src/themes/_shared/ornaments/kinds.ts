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
  // Kertas, vintage, surat
  'paper-envelope': 'paper-texture',
  'paper-linen': 'paper-texture',
  // Adat: batik, arabesque, ukiran
  'batik-parang': 'batik-parang',
  arabesque: 'arabesque',
  'geometric-arabesque': 'arabesque',
  carving: 'carving',
  'gebyok-carving': 'carving',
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
