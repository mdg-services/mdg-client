import { describe, expect, it } from 'vitest';

import type { GuideVideoListItem } from '@dk/shared/types';

import { durationLabel, narrationNote, playableSrc, playableVideos, videoSummary, videoTitle } from './helpView';

function item(over: Partial<GuideVideoListItem> = {}): GuideVideoListItem {
  return {
    id: 'app_tour',
    title: { hi: 'ऐप कैसे चलाएं', en: 'How the app works' },
    summary: { hi: 'चैट, रिपोर्ट और सेटिंग', en: 'Chat, reports and settings' },
    durationMs: 94_900,
    service: null,
    available: true,
    ...over,
  };
}

describe('playableVideos', () => {
  it('keeps the order the server sent and drops a video with no file yet', () => {
    const list = [
      item({ id: 'a' }),
      item({ id: 'b', available: false }),
      item({ id: 'c' }),
    ];
    expect(playableVideos(list).map((v) => v.id)).toEqual(['a', 'c']);
  });

  it('is an empty list before anything has loaded', () => {
    expect(playableVideos(undefined)).toEqual([]);
  });
});

describe('words', () => {
  it('follow the dealer\'s language', () => {
    expect(videoTitle(item(), 'hi')).toBe('ऐप कैसे चलाएं');
    expect(videoTitle(item(), 'en')).toBe('How the app works');
    expect(videoSummary(item(), 'en')).toBe('Chat, reports and settings');
  });

  it('fall back to the other language rather than show a blank row', () => {
    const v = item({ title: { hi: 'सिर्फ़ हिंदी', en: '' } });
    expect(videoTitle(v, 'en')).toBe('सिर्फ़ हिंदी');
  });
});

describe('durationLabel', () => {
  it('writes minutes and seconds', () => {
    expect(durationLabel(94_900)).toBe('1:35');
    expect(durationLabel(49_800)).toBe('0:50');
  });

  it('writes nothing when the length is not known', () => {
    expect(durationLabel(0)).toBe('');
    expect(durationLabel(undefined)).toBe('');
    expect(durationLabel(Number.NaN)).toBe('');
  });
});

describe('playableSrc', () => {
  it('shows the first frame when there is no start second', () => {
    expect(playableSrc('https://x.test/v.mp4?sig=1', 0)).toBe('https://x.test/v.mp4?sig=1#t=0.1');
  });

  it('starts at the chapter when there is one', () => {
    expect(playableSrc('https://x.test/v.mp4?sig=1', 46)).toBe('https://x.test/v.mp4?sig=1#t=46');
  });

  it('leaves a link that already carries a fragment alone', () => {
    expect(playableSrc('https://x.test/v.mp4#t=5', 46)).toBe('https://x.test/v.mp4#t=5');
  });
});

describe('words in a language the library has written', () => {
  it('read the reader’s own line, and English where the video has none for them', () => {
    const v = item({ title: { hi: 'हिंदी', en: 'Words only in English', bn: 'বাংলা শিরোনাম' }, summary: { hi: 'सार', en: 'Summary', bn: 'সারাংশ' } });
    expect(videoTitle(v, 'bn')).toBe('বাংলা শিরোনাম');
    expect(videoSummary(v, 'bn')).toBe('সারাংশ');
    // Marathi has no line: its fallback is the English one.
    expect(videoTitle(v, 'mr')).toBe('Words only in English');
    expect(videoTitle(v, 'hi')).toBe('हिंदी');
  });
});

describe('narrationNote', () => {
  it('says nothing to a Hindi or Hinglish reader, whatever cuts the video has', () => {
    for (const lang of ['hi', 'hl'] as const) {
      expect(narrationNote(undefined, lang)).toBeNull();
      expect(narrationNote([], lang)).toBeNull();
      expect(narrationNote(['bn', 'mr'], lang)).toBeNull();
    }
  });

  it('names the reader’s own language, in its own script, when the video has that cut', () => {
    expect(narrationNote(['bn'], 'bn')).toEqual({ kind: 'own', label: 'In বাংলা' });
    expect(narrationNote(['mr', 'bn'], 'mr')).toEqual({ kind: 'own', label: 'In मराठी' });
    expect(narrationNote(['ur'], 'ur')).toEqual({ kind: 'own', label: 'In اردو' });
  });

  it('says Hindi when the reader reads another language and the video has no cut of theirs', () => {
    expect(narrationNote(['bn'], 'mr')).toEqual({ kind: 'hindi' });
    expect(narrationNote(['bn'], 'en')).toEqual({ kind: 'hindi' });
    expect(narrationNote([], 'bn')).toEqual({ kind: 'hindi' });
    // A video with no cuts, or a server that does not say: Hindi only.
    expect(narrationNote(undefined, 'ta')).toEqual({ kind: 'hindi' });
  });
});
