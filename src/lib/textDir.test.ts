import { describe, expect, it } from 'vitest';

import { textDirOf } from './textDir';

describe('textDirOf', () => {
  it('reads the first letter', () => {
    expect(textDirOf('Please send the photo.')).toBe('ltr');
    expect(textDirOf('براہ کرم فوٹو بھیجیں۔')).toBe('rtl');
    expect(textDirOf('6 to do today')).toBe('ltr');
    expect(textDirOf('۶ کام باقی ہیں')).toBe('rtl');
    expect(textDirOf('कृपया फ़ोटो भेजिए')).toBe('ltr');
  });
  it('has no opinion about text with no letter', () => {
    expect(textDirOf('12:30')).toBeUndefined();
    expect(textDirOf('👍')).toBeUndefined();
    expect(textDirOf('')).toBeUndefined();
    expect(textDirOf(undefined)).toBeUndefined();
  });
});
