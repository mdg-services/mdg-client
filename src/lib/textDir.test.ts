import { describe, expect, it } from 'vitest';

import { dirFor, textDirOf } from './textDir';

describe('textDirOf: the majority of the letters decides, not the first one', () => {
  it('reads Urdu lines that start with a Latin word as right to left', () => {
    for (const line of [
      'MDG ٹیم آپ کو کال کرے گی۔',
      'WhatsApp پر کوڈ بھیجا جا رہا ہے…',
      'SAP کوڈ',
      'Type A یا Type B منتخب کریں',
    ]) {
      expect(textDirOf(line), line).toBe('rtl');
    }
  });

  it('reads a pure Urdu line as right to left and a really English one as left to right', () => {
    expect(textDirOf('براہ کرم فوٹو بھیجیں۔')).toBe('rtl');
    expect(textDirOf('۶ کام باقی ہیں')).toBe('rtl');
    expect(textDirOf('Please send the photo of the forecourt.')).toBe('ltr');
    expect(textDirOf('6 to do today')).toBe('ltr');
  });

  it('has no opinion about text with no letter, or letters of another script', () => {
    expect(textDirOf('12:30')).toBeUndefined();
    expect(textDirOf('👍')).toBeUndefined();
    expect(textDirOf('')).toBeUndefined();
    expect(textDirOf(undefined)).toBeUndefined();
    expect(textDirOf('कृपया फ़ोटो भेजिए')).toBeUndefined();
  });
});

describe('dirFor: only an Urdu page, and only for really Latin text', () => {
  it('draws no attribute on any other page, whatever the text says', () => {
    expect(dirFor(false, 'Please send the photo.')).toBeUndefined();
    expect(dirFor(false, 'براہ کرم')).toBeUndefined();
  });
  it('on an Urdu page sets left to right for English and leaves Urdu to the page', () => {
    expect(dirFor(true, 'Please send the photo.')).toBe('ltr');
    expect(dirFor(true, '6:45 pm')).toBe('ltr'); // a clock in an Urdu row keeps its own order
    expect(dirFor(true, 'MDG ٹیم آپ کو کال کرے گی۔')).toBeUndefined();
    expect(dirFor(true, 'براہ کرم فوٹو بھیجیں۔')).toBeUndefined();
  });
});
