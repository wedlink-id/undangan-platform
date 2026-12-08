import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { InvitationContent } from '@/types/section-data';

/**
 * Foto demo Laras & Bima (docs/ASET-DEMO.md).
 *
 * Semua foto demo dibaca dari `public/demo/`. Berkas yang ada dipakai apa
 * adanya; slot yang belum diisi dibiarkan kosong sehingga komponen `Photo`
 * menampilkan seni prosedural (siluet pasangan + ornamen berwarna token tema),
 * bukan kotak abu-abu.
 *
 * Modul ini hanya untuk server (memakai `node:fs`) dan dipanggil sekali per
 * render halaman demo/pratinjau.
 */
export const DEMO_SLOTS = ['cover', 'hero', 'bride', 'groom', 'gallery-1', 'gallery-2'] as const;
export type DemoSlot = (typeof DEMO_SLOTS)[number];

const EXTENSIONS = ['webp', 'avif', 'jpg', 'jpeg', 'png'] as const;

/** Path publik foto demo bila berkasnya ada, selain itu `undefined`. */
export function demoPhotoPath(slot: DemoSlot): string | undefined {
  for (const extension of EXTENSIONS) {
    const relative = `demo/${slot}.${extension}`;
    if (existsSync(join(process.cwd(), 'public', relative))) return `/${relative}`;
  }
  return undefined;
}

/** Foto demo yang tersedia saat ini (dipakai untuk dokumentasi & uji). */
export function availableDemoPhotos(): Partial<Record<DemoSlot, string>> {
  const found: Partial<Record<DemoSlot, string>> = {};
  for (const slot of DEMO_SLOTS) {
    const path = demoPhotoPath(slot);
    if (path) found[slot] = path;
  }
  return found;
}

/**
 * Ganti foto contoh dengan berkas demo yang tersedia. Slot yang tidak ada
 * dikosongkan (`''`) supaya tema memakai seni pengganti — bukan gambar contoh
 * lama yang terlihat pucat.
 */
export function withDemoPhotos(content: InvitationContent): InvitationContent {
  const cover = demoPhotoPath('cover') ?? '';
  const hero = demoPhotoPath('hero') ?? '';
  const bride = demoPhotoPath('bride') ?? '';
  const groom = demoPhotoPath('groom') ?? '';
  const galleryPhotos = ['gallery-1', 'gallery-2'] as const;

  return {
    ...content,
    cover: { ...content.cover, backgroundImage: cover },
    hero: { ...content.hero, photo: hero },
    couple: {
      ...content.couple,
      bride: { ...content.couple.bride, photo: bride },
      groom: { ...content.couple.groom, photo: groom },
    },
    gallery: content.gallery.map((item, index) => {
      const slot = galleryPhotos[index];
      if (!slot) return item;
      return { ...item, url: demoPhotoPath(slot) ?? '' };
    }),
  };
}
