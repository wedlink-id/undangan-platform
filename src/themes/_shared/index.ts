import type { ThemeSections } from '@/themes/_core/contract';
import { Cover } from '@/themes/_shared/sections/Cover';
import { Couple, Hero, Quote } from '@/themes/_shared/sections/hero-quote-couple';
import { Countdown, Events, Location } from '@/themes/_shared/sections/events';
import { Gallery, Livestream, Story, Video } from '@/themes/_shared/sections/story-media';
import { Rsvp } from '@/themes/_shared/sections/interactions-rsvp';
import { Gift, Wishes } from '@/themes/_shared/sections/interactions-wishes';
import { Closing, Dresscode } from '@/themes/_shared/sections/closing';

/**
 * Section generik (docs/05). Semua membaca CSS variables tema + translator i18n,
 * sehingga fallback selalu tampil konsisten meski tema tidak mengimplementasikan
 * section tersebut.
 */
export const sharedSections: ThemeSections = {
  cover: Cover,
  hero: Hero,
  quote: Quote,
  couple: Couple,
  countdown: Countdown,
  events: Events,
  location: Location,
  story: Story,
  gallery: Gallery,
  video: Video,
  livestream: Livestream,
  rsvp: Rsvp,
  wishes: Wishes,
  gift: Gift,
  dresscode: Dresscode,
  closing: Closing,
};
