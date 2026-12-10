import { z } from 'zod';

/**
 * Skema token desain undangan (warna/font/background).
 * Dipakai untuk memvalidasi payload preview (postMessage) dan simpan desain,
 * supaya iframe tidak pernah menerima CSS sembarang.
 */
const hexColor = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, 'Warna harus format hex.');

const colorKeys = ['primary', 'accent', 'bg', 'surface', 'text', 'muted'] as const;
const fontKeys = ['display', 'body', 'script'] as const;

export const designSchema = z
  .object({
    colors: z
      .object(
        {
          primary: hexColor.optional(),
          accent: hexColor.optional(),
          bg: hexColor.optional(),
          surface: hexColor.optional(),
          text: hexColor.optional(),
          muted: hexColor.optional(),
        },
        { message: 'Objek warna tidak valid.' },
      )
      .partial()
      .optional(),
    fonts: z
      .object(
        {
          display: z.string().trim().max(80).optional(),
          body: z.string().trim().max(80).optional(),
          script: z.string().trim().max(80).optional(),
        },
        { message: 'Objek font tidak valid.' },
      )
      .partial()
      .optional(),
    background: z.string().trim().max(500).optional(),
    motion: z.enum(['low', 'medium', 'high']).optional(),
    /** Varian warna keluarga tema (Fase 9). Opsional → data lama tetap valid. */
    colorwayId: z
      .string()
      .trim()
      .regex(/^[a-z0-9-]{2,40}$/, 'Id varian tidak valid.')
      .optional(),
    /** Preset tata letak per section; id divalidasi ulang terhadap manifest. */
    layouts: z.record(z.string().trim().max(40), z.string().trim().max(40)).optional(),
    /**
     * Opsi tampilan per tema (Fase 25C, docs/21 §2). Nilai mentah dibiarkan
     * longgar di sini; validasi sebenarnya terhadap manifest aktif dilakukan
     * oleh `resolveThemeOptions` (kunci asing dibuang, nilai dijepit).
     */
    options: z
      .record(z.string().trim().max(40), z.union([z.string().max(40), z.number(), z.boolean()]))
      .optional(),
  })
  .strict()
  .default({});

export type DesignInput = z.infer<typeof designSchema>;
export { colorKeys, fontKeys };
