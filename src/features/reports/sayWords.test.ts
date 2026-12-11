import { describe, expect, it } from 'vitest';

import { DEALER_LANGS } from '@dk/shared/types';

import { plainWords, sayWords, type Words } from './types';

const LINE: Words = { hi: 'आज 3:16 pm पर 4 nozzle', hl: 'Aaj 3:16 pm par 4 nozzle', en: 'Today 3:16 pm, 4 nozzles' };

describe('sayWords: direction marks on an Urdu page only', () => {
  it('adds none in any language but Urdu, and the same words as plainWords', () => {
    for (const lang of DEALER_LANGS.filter((l) => l !== 'ur')) {
      expect(sayWords(LINE, lang), lang).not.toMatch(/[⁦-⁩]/);
      expect(sayWords(LINE, lang), lang).toBe(plainWords(LINE, lang));
    }
  });

  it('adds them on an Urdu page, and plainWords never does', () => {
    expect(sayWords(LINE, 'ur')).toMatch(/⁦/);
    expect(plainWords(LINE, 'ur')).not.toMatch(/[⁦-⁩]/);
  });
});
