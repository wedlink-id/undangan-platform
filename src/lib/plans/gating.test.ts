import { describe, expect, it } from 'vitest';
import { findQuotePreset } from '@/lib/content/quote-presets';
import { canUploadOwnMusic, findMusicTrack, musicAllowedForPlan } from '@/lib/music/library';
import {
  SECTION_FEATURE,
  lockedSections,
  sanitizeContentForPlan,
  themeAllowedForPlan,
} from '@/lib/plans/gating';
import { contentSchema } from '@/lib/zod-schemas/content';
import { MOCK_RAW_CONTENT_A } from '@/lib/repositories/mock/data';

const content = contentSchema.parse(MOCK_RAW_CONTENT_A);
const basicFeatures = {
  gift: false,
  story: false,
  bilingual: false,
  coverVideo: false,
  livestream: false,
};

describe('gating paket', () => {
  it('menandai section terkunci sesuai fitur paket', () => {
    expect(lockedSections(basicFeatures)).toEqual(
      expect.arrayContaining(['story', 'gift', 'livestream', 'video']),
    );
    expect(SECTION_FEATURE.story).toBe('story');
  });

  it('paket premium membuka love story & amplop, luxury membuka video', () => {
    const premium = { story: true, gift: true };
    expect(lockedSections(premium)).toContain('video');
    expect(lockedSections(premium)).not.toContain('story');
    expect(lockedSections({ coverVideo: true, livestream: true, story: true, gift: true })).toEqual(
      [],
    );
  });

  it('membuang data section terkunci di server (anti bypass)', () => {
    const withStory = contentSchema.parse({
      ...content,
      story: [{ date: '2024', title: 'Pertemuan', text: 'Kisah', photo: '' }],
      gift: { banks: [{ bank: 'BCA', number: '123', holder: 'A' }] },
      video: { url: 'https://youtu.be/x', title: 'Video' },
    });

    const result = sanitizeContentForPlan(withStory, basicFeatures);
    expect(result.content.story).toHaveLength(0);
    expect(result.content.gift.banks).toHaveLength(0);
    expect(result.content.video.url).toBe('');
    expect(result.stripped).toEqual(expect.arrayContaining(['story', 'gift', 'video']));
  });

  it('tidak mengubah konten paket yang mengizinkan', () => {
    const result = sanitizeContentForPlan(content, {
      story: true,
      gift: true,
      coverVideo: true,
      livestream: true,
    });
    expect(result.stripped).toHaveLength(0);
    expect(result.content.story).toEqual(content.story);
  });

  it('tema mengikuti tier paket', () => {
    expect(themeAllowedForPlan('basic', 'premium')).toBe(true);
    expect(themeAllowedForPlan('luxury', 'basic')).toBe(false);
    expect(themeAllowedForPlan('premium', 'premium')).toBe(true);
  });
});

describe('pustaka musik', () => {
  it('track basic bisa dipakai semua paket, premium butuh premium+', () => {
    const basic = findMusicTrack('sunset-romance');
    const premium = findMusicTrack('wedding-strings');
    expect(basic).not.toBeNull();
    expect(premium).not.toBeNull();
    if (basic && premium) {
      expect(musicAllowedForPlan(basic, 'basic')).toBe(true);
      expect(musicAllowedForPlan(premium, 'basic')).toBe(false);
      expect(musicAllowedForPlan(premium, 'premium')).toBe(true);
    }
  });

  it('upload musik sendiri hanya Premium+', () => {
    expect(canUploadOwnMusic('basic')).toBe(false);
    expect(canUploadOwnMusic('premium')).toBe(true);
    expect(canUploadOwnMusic('luxury')).toBe(true);
  });
});

describe('preset kutipan', () => {
  it('menyediakan preset Ar-Rum 21 dengan teks Arab', () => {
    const preset = findQuotePreset('ar-rum-21');
    expect(preset?.source).toContain('Ar-Rum');
    expect(preset?.arabic?.length ?? 0).toBeGreaterThan(10);
    expect(preset?.rtl).toBe(true);
  });

  it('mengembalikan null untuk preset tak dikenal', () => {
    expect(findQuotePreset('tidak-ada')).toBeNull();
  });
});
