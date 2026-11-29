import { describe, expect, it } from 'vitest';

import { videoCutFor, videoLangsOf, type GuideVideoVariant } from '@dk/shared';

const variant = (lang: string): GuideVideoVariant => ({
  storageKey: `guides/app_tour-${lang}-v1.mp4`,
  posterKey: `guides/app_tour-${lang}-v1.webp`,
  filename: `app_tour-${lang}.mp4`,
  durationMs: 100_000,
  title: `title ${lang}`,
  summary: `summary ${lang}`,
  chapters: [],
  ui: 'hi',
  storageVersion: 1,
});

const entry = {
  storageKey: 'guides/app_tour-hi-v1.mp4',
  posterKey: 'guides/app_tour-hi-v1.webp',
  filename: 'app_tour.mp4',
  durationMs: 120_000,
  chapters: [],
  variants: { bn: variant('bn'), ta: variant('ta') },
};

describe('which cut of a guide video a reader plays', () => {
  it('plays the reader\'s own cut when the library has one', () => {
    const cut = videoCutFor(entry, 'bn');
    expect(cut.lang).toBe('bn');
    expect(cut.isDefault).toBe(false);
    expect(cut.storageKey).toBe('guides/app_tour-bn-v1.mp4');
    expect(cut.durationMs).toBe(100_000);
  });

  it('falls back to the Hindi cut for a language with no cut of its own', () => {
    const cut = videoCutFor(entry, 'mr');
    expect(cut.lang).toBe('hi');
    expect(cut.isDefault).toBe(true);
    expect(cut.storageKey).toBe(entry.storageKey);
  });

  it('plays Hindi for Hindi and for Hinglish even if a cut exists for them', () => {
    expect(videoCutFor({ ...entry, variants: { ...entry.variants, hl: variant('hl') } }, 'hl').isDefault).toBe(true);
    expect(videoCutFor(entry, 'hi').isDefault).toBe(true);
  });

  it('uses the Hindi cut while the reader\'s own cut is not uploaded yet', () => {
    const cut = videoCutFor(entry, 'bn', (key) => key !== 'guides/app_tour-bn-v1.mp4');
    expect(cut.isDefault).toBe(true);
    expect(videoCutFor(entry, 'ta', (key) => key !== 'guides/app_tour-bn-v1.mp4').lang).toBe('ta');
  });

  it('lists the languages a video has a cut in, and none when it has no variants', () => {
    expect(videoLangsOf(entry)).toEqual(['bn', 'ta']);
    expect(videoLangsOf({})).toEqual([]);
  });
});
