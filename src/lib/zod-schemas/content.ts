import { z } from 'zod';

/**
 * Skema konten undangan — 16 section (docs/05) + override per grup tamu.
 * Aturan: SEMUA field opsional dengan default aman, supaya tema apa pun tidak
 * pernah error karena data kosong (Q7). Tipe TS diturunkan dari sini
 * (`src/types/section-data.ts`), jadi schema ini satu-satunya sumber kebenaran.
 */

const text = (max: number) => z.string().trim().max(max).default('');
const isoDate = z
  .union([
    z.literal(''),
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD'),
  ])
  .default('');
const time = z
  .union([z.literal(''), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format jam harus HH:MM')])
  .default('');
const assetPath = z.string().trim().max(500).default('');
const url = z.union([z.literal(''), z.string().trim().max(500).url('URL tidak valid')]).default('');

// --- 1. Cover --------------------------------------------------------------
export const coverSchema = z.object({
  label: text(60),
  backgroundImage: assetPath,
  showGuestName: z.boolean().default(true),
});

// --- 2. Hero ---------------------------------------------------------------
export const heroSchema = z.object({
  photo: assetPath,
  tagline: text(120),
});

// --- 3. Quote / Ayat -------------------------------------------------------
export const quoteSchema = z.object({
  text: z.string().trim().max(1000).default(''),
  source: text(120),
  /** Versi Inggris (opsional). Kosong → pakai versi Indonesia. */
  textEn: z.string().trim().max(1000).default(''),
  sourceEn: text(120),
  arabic: z.string().trim().max(1000).default(''),
  rtl: z.boolean().default(false),
});

// --- 4. Couple -------------------------------------------------------------
export const personSchema = z.object({
  name: text(60),
  full: text(120),
  /** Versi Inggris (opsional). Kosong → fallback ke versi Indonesia. */
  nameEn: text(60),
  fullEn: text(120),
  father: text(120),
  mother: text(120),
  birthOrder: text(80),
  photo: assetPath,
  instagram: z
    .union([
      z.literal(''),
      z
        .string()
        .trim()
        .max(60)
        .regex(/^[A-Za-z0-9._]+$/, 'Username IG tidak valid'),
    ])
    .default(''),
});

export const coupleSchema = z.object({
  groom: personSchema.default(() => personSchema.parse({})),
  bride: personSchema.default(() => personSchema.parse({})),
});

// --- 5. Countdown ----------------------------------------------------------
export const countdownSchema = z.object({
  eventKey: text(40),
  timezone: text(60),
  label: text(80),
  expiredText: text(120),
});

// --- 6. Events -------------------------------------------------------------
export const eventSchema = z.object({
  key: z.string().trim().min(1).max(40),
  title: text(80),
  titleEn: text(80),
  venueEn: text(120),
  addressEn: text(300),
  date: isoDate,
  start: time,
  end: time,
  tz: z.enum(['WIB', 'WITA', 'WIT']).default('WIB'),
  venue: text(120),
  address: text(300),
  mapUrl: url,
  lat: z.number().min(-90).max(90).nullable().default(null),
  lng: z.number().min(-180).max(180).nullable().default(null),
  visibleForGroups: z.array(z.string().max(60)).max(20).default([]),
});

/** Batas aman (bukan batas produk): list acara praktis tak terbatas. */
export const eventListSchema = z.array(eventSchema).max(30);

// --- 7. Location -----------------------------------------------------------
export const locationSchema = z.object({
  venue: text(120),
  address: text(300),
  lat: z.number().min(-90).max(90).nullable().default(null),
  lng: z.number().min(-180).max(180).nullable().default(null),
  mapEmbedUrl: url,
  note: z.string().trim().max(500).default(''),
  parkingNote: z.string().trim().max(500).default(''),
});

// --- 8. Love story ---------------------------------------------------------
export const storyItemSchema = z.object({
  date: text(40),
  title: text(80),
  titleEn: text(80),
  textEn: z.string().trim().max(600).default(''),
  text: z.string().trim().max(600).default(''),
  photo: assetPath,
});

export const storyListSchema = z.array(storyItemSchema).max(12);

// --- 9. Gallery ------------------------------------------------------------
export const galleryItemSchema = z.object({
  url: assetPath,
  alt: text(160),
});

export const galleryListSchema = z.array(galleryItemSchema).max(20);

// --- 10. Video -------------------------------------------------------------
export const videoSchema = z.object({
  url,
  provider: z.enum(['youtube', 'vimeo', 'file']).default('youtube'),
  title: text(120),
});

// --- 11. Live streaming ----------------------------------------------------
export const livestreamSchema = z.object({
  url,
  title: text(120),
  note: text(200),
});

// --- 12. RSVP --------------------------------------------------------------
export const rsvpSchema = z.object({
  enabled: z.boolean().default(true),
  askMeal: z.boolean().default(false),
  mealOptions: z.array(z.string().trim().max(60)).max(10).default([]),
  askNote: z.boolean().default(true),
  closedMessage: text(200),
});

// --- 13. Wishes ------------------------------------------------------------
export const wishesSchema = z.object({
  enabled: z.boolean().default(true),
  intro: z.string().trim().max(300).default(''),
  maxLength: z.number().int().min(50).max(500).default(500),
});

// --- 14. Gift --------------------------------------------------------------
export const bankAccountSchema = z.object({
  bank: text(60),
  number: text(40),
  holder: text(120),
});

export const ewalletSchema = z.object({
  name: text(60),
  number: text(40),
  holder: text(120),
});

export const giftSchema = z.object({
  banks: z.array(bankAccountSchema).max(6).default([]),
  ewallets: z.array(ewalletSchema).max(6).default([]),
  qrisImage: assetPath,
  address: z.string().trim().max(300).default(''),
  addressName: text(120),
  addressPhone: z
    .union([
      z.literal(''),
      z
        .string()
        .trim()
        .max(20)
        .regex(/^[+0-9 -]{6,20}$/, 'Nomor tidak valid'),
    ])
    .default(''),
  note: z.string().trim().max(500).default(''),
});

// --- 15. Dresscode ---------------------------------------------------------
export const dresscodeSchema = z.object({
  palette: z
    .array(z.string().regex(/^#([0-9a-fA-F]{6})$/, 'Warna harus hex #rrggbb'))
    .max(8)
    .default([]),
  note: z.string().trim().max(300).default(''),
  protocol: z.string().trim().max(300).default(''),
});

// --- 16. Closing -----------------------------------------------------------
export const closingSchema = z.object({
  text: z.string().trim().max(1000).default(''),
  textEn: z.string().trim().max(1000).default(''),
  family: text(160),
  signature: text(120),
});

// Semua schema objek diberi default dari hasil `.parse({})` agar nilai default
// identik dengan hasil parsing field-nya sendiri (semua field punya default aman).
export const contentSchema = z.object({
  cover: coverSchema.default(() => coverSchema.parse({})),
  hero: heroSchema.default(() => heroSchema.parse({})),
  quote: quoteSchema.default(() => quoteSchema.parse({})),
  couple: coupleSchema.default(() => coupleSchema.parse({})),
  countdown: countdownSchema.default(() => countdownSchema.parse({})),
  events: eventListSchema.default([]),
  location: locationSchema.default(() => locationSchema.parse({})),
  story: storyListSchema.default([]),
  gallery: galleryListSchema.default([]),
  video: videoSchema.default(() => videoSchema.parse({})),
  livestream: livestreamSchema.default(() => livestreamSchema.parse({})),
  rsvp: rsvpSchema.default(() => rsvpSchema.parse({})),
  wishes: wishesSchema.default(() => wishesSchema.parse({})),
  gift: giftSchema.default(() => giftSchema.parse({})),
  dresscode: dresscodeSchema.default(() => dresscodeSchema.parse({})),
  closing: closingSchema.default(() => closingSchema.parse({})),
});

/** Override per grup tamu: tiap section boleh sebagian (partial) atau tidak ada. */
export const contentOverrideSchema = z
  .object({
    /** Meta per kelompok: bahasa + visibilitas section (Fase 16). */
    lang: z.enum(['id', 'en']).optional(),
    sectionVisible: z.record(z.string(), z.boolean()).optional(),
    cover: coverSchema.partial(),
    hero: heroSchema.partial(),
    quote: quoteSchema.partial(),
    couple: coupleSchema.partial(),
    countdown: countdownSchema.partial(),
    events: eventListSchema,
    location: locationSchema.partial(),
    story: storyListSchema,
    gallery: galleryListSchema,
    video: videoSchema.partial(),
    livestream: livestreamSchema.partial(),
    rsvp: rsvpSchema.partial(),
    wishes: wishesSchema.partial(),
    gift: giftSchema.partial(),
    dresscode: dresscodeSchema.partial(),
    closing: closingSchema.partial(),
  })
  .partial()
  .default({});

export type Content = z.infer<typeof contentSchema>;
/** Hasil parse override (field yang tidak dikirim terisi default — hanya untuk VALIDASI). */
export type ValidatedContentOverride = z.infer<typeof contentOverrideSchema>;
export type EventData = z.infer<typeof eventSchema>;
export type GalleryItem = z.infer<typeof galleryItemSchema>;
export type StoryItem = z.infer<typeof storyItemSchema>;
export type PersonData = z.infer<typeof personSchema>;
export type BankAccount = z.infer<typeof bankAccountSchema>;
