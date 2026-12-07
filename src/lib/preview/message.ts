import { z } from 'zod';
import { contentSchema } from '@/lib/zod-schemas/content';
import { designSchema } from '@/lib/zod-schemas/design';

/**
 * Protokol live preview (parent dashboard ⇄ iframe /preview/[inv]).
 * Validasi ganda: origin harus sama DAN payload harus lolos Zod, supaya skrip
 * lain tidak bisa menyuntikkan konten/CSS ke iframe.
 */
export const PREVIEW_CHANNEL = 'ud:preview';
export const PREVIEW_READY = 'ud:preview:ready';
export const PREVIEW_VERSION = 1;

export const previewMessageSchema = z.object({
  type: z.literal(PREVIEW_CHANNEL),
  version: z.literal(PREVIEW_VERSION),
  content: contentSchema,
  design: designSchema.optional(),
  themeSlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{2,40}$/)
    .optional(),
  sectionOrder: z.array(z.string().trim().max(40)).max(30).optional(),
  sectionVisible: z.record(z.string().max(40), z.boolean()).optional(),
});

export type PreviewMessage = z.infer<typeof previewMessageSchema>;

export function parsePreviewMessage(
  data: unknown,
  origin: string,
  allowedOrigin: string,
): PreviewMessage | null {
  if (!allowedOrigin || origin !== allowedOrigin) return null;
  const parsed = previewMessageSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}

export function isPreviewReadyMessage(data: unknown): boolean {
  return (
    typeof data === 'object' &&
    data !== null &&
    'type' in data &&
    (data as { type?: unknown }).type === PREVIEW_READY
  );
}

export function buildPreviewMessage(
  input: Omit<PreviewMessage, 'type' | 'version'>,
): PreviewMessage {
  return { type: PREVIEW_CHANNEL, version: PREVIEW_VERSION, ...input };
}
