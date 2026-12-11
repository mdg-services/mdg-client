import { afterEach, describe, expect, it } from 'vitest';

import {
  BASE_DEALER_LANGS,
  DEALER_LANGS,
  DEALER_LANGUAGES,
  MORE_DEALER_LANGS,
  dirOf,
  effectiveDealerLang,
  enabledDealerLangs,
  hasOwnWords,
  isBaseLang,
  isRtl,
  langEntry,
  overlayWord,
  registerWords,
  sayIn,
  unregisterWords,
  type DealerLang,
  type DealerScript,
  type PerLang,
} from '@dk/shared/types';
import { dayPartName, monthName, monthNames, spelledClock, spelledDate, weekdayName, weekdayNames } from '@dk/shared';

import { messages, pick, registerCatalog, translate, useT, catalogOf, catalogLangs, isCatalogLoaded, loadCatalog } from './i18n';

const SCRIPT_RANGE: Record<DealerScript, RegExp> = {
  deva: /[ऀ-ॿ]/,
  latn: /[A-Za-z]/,
  orya: /[଀-୿]/,
  beng: /[ঀ-৿]/,
  telu: /[ఀ-౿]/,
  taml: /[஀-௿]/,
  gujr: /[઀-૿]/,
  arab: /[؀-ۿ]/,
  knda: /[ಀ-೿]/,
  mlym: /[ഀ-ൿ]/,
  guru: /[਀-੿]/,
};

describe('the language registry (ADR 0062)', () => {
  it('lists the thirteen codes, base ones first, in the owner\'s order', () => {
    expect([...DEALER_LANGS]).toEqual(['hi', 'hl', 'en', 'bn', 'mr', 'te', 'ta', 'gu', 'ur', 'kn', 'or', 'ml', 'pa']);
    expect([...BASE_DEALER_LANGS, ...MORE_DEALER_LANGS]).toEqual([...DEALER_LANGS]);
    for (const code of DEALER_LANGS) expect(isBaseLang(code)).toBe((BASE_DEALER_LANGS as readonly string[]).includes(code));
  });

  it('gives every language a name in its own script, a sample, a confirm button and a full calendar', () => {
    for (const code of DEALER_LANGS) {
      const info = DEALER_LANGUAGES[code];
      const range = SCRIPT_RANGE[info.script];
      if (info.script !== 'latn') {
        expect(range.test(info.name), `${code} name`).toBe(true);
        expect(range.test(info.hint), `${code} hint`).toBe(true);
        expect(range.test(info.sample.explain), `${code} explain`).toBe(true);
        expect(range.test(info.sample.example), `${code} example`).toBe(true);
        expect(range.test(info.confirm), `${code} confirm`).toBe(true);
      }
      // The sample message always carries the same figure, in Latin digits.
      expect(info.sample.example, code).toContain('8,450');
      expect(info.calendar.months, code).toHaveLength(12);
      expect(info.calendar.weekdays, code).toHaveLength(7);
      expect(info.calendar.dayParts, code).toHaveLength(4);
      for (const w of [...info.calendar.months, ...info.calendar.weekdays, ...info.calendar.dayParts]) {
        expect(w.trim(), `${code} calendar word`).not.toBe('');
      }
      expect(info.htmlLang, code).toMatch(/^[a-z]{2}(-[A-Za-z]+)?$/);
      expect(info.locale, code).toMatch(/^[a-z]{2}-IN$/);
    }
  });

  it('writes no Devanagari digits and no look-alike script inside another language\'s texts', () => {
    for (const code of MORE_DEALER_LANGS) {
      const info = DEALER_LANGUAGES[code];
      const all = [info.name, info.hint, info.confirm, info.sample.explain, info.sample.example, ...info.calendar.months].join(' ');
      expect(all, code).not.toMatch(/[०-९০-৯୦-୯٠-٩۰-۹]/);
    }
  });

  it('is right to left for Urdu alone', () => {
    expect(DEALER_LANGS.filter((c) => isRtl(c))).toEqual(['ur']);
    expect(dirOf('ur')).toBe('rtl');
    expect(dirOf('bn')).toBe('ltr');
    expect(DEALER_LANGUAGES.ur.script).toBe('arab');
  });

  it('sends every language the English or Hinglish WhatsApp template until Meta approves its own', () => {
    for (const code of MORE_DEALER_LANGS) {
      expect(DEALER_LANGUAGES[code].whatsapp, code).toBe('en');
      expect(DEALER_LANGUAGES[code].whatsappOwn, code).toBeNull();
    }
    expect(DEALER_LANGUAGES.hi.whatsapp).toBe('hi');
    expect(DEALER_LANGUAGES.hl.whatsapp).toBe('hi');
    expect(DEALER_LANGUAGES.en.whatsapp).toBe('en');
  });

  it('falls back to English from every optional language, and nowhere from the base ones but hl', () => {
    for (const code of MORE_DEALER_LANGS) expect(DEALER_LANGUAGES[code].fallback, code).toBe('en');
    expect(DEALER_LANGUAGES.hl.fallback).toBe('en');
    expect(DEALER_LANGUAGES.hi.fallback).toBeNull();
    expect(DEALER_LANGUAGES.en.fallback).toBeNull();
  });
});

describe('the calendar words', () => {
  it('spells a date in the order people say it, with Latin digits', () => {
    expect(spelledDate('or', 14, 10)).toBe('14 ନଭେମ୍ବର');
    expect(spelledDate('bn', 14, 10, 2026)).toBe('14 নভেম্বর 2026');
    expect(spelledDate('ur', 1, 0)).toBe('1 جنوری');
    expect(monthName('ta', 11)).toBe('டிசம்பர்');
    expect(weekdayName('te', 0)).toBe('ఆదివారం');
  });

  it('cuts the day at the same hours in every language', () => {
    for (const code of MORE_DEALER_LANGS) {
      const parts = DEALER_LANGUAGES[code].calendar.dayParts;
      expect(dayPartName(code, 5)).toBe(parts[0]);
      expect(dayPartName(code, 13)).toBe(parts[1]);
      expect(dayPartName(code, 18)).toBe(parts[2]);
      expect(dayPartName(code, 23)).toBe(parts[3]);
      expect(dayPartName(code, 2)).toBe(parts[3]);
    }
  });

  it('writes the clock with or without a gap before its word, as the language does', () => {
    expect(spelledClock('or', 6, 0)).toBe('6ଟା');
    expect(spelledClock('bn', 6, 30)).toBe('6:30টা');
    expect(spelledClock('ta', 6, 5)).toBe('6:05 மணி');
  });

  it('gives English and Hinglish the short English months and everyone else their own', () => {
    expect(monthNames('en')[10]).toBe('Nov');
    expect(monthNames('hl')[10]).toBe('Nov');
    expect(monthNames('hi')[10]).toBe('नवंबर');
    expect(monthNames('ml')[10]).toBe('നവംബർ');
    expect(weekdayNames('hi', 'short')[0]).toBe('रवि');
    expect(weekdayNames('en', 'short')[6]).toBe('Sat');
    expect(weekdayNames('pa', 'short')[0]).toBe(DEALER_LANGUAGES.pa.calendar.weekdays[0]);
  });
});

describe('sayIn and the words overlay', () => {
  afterEach(() => {
    for (const c of MORE_DEALER_LANGS) unregisterWords(c);
  });

  const words = { hi: 'सेव हो गया', hl: 'Save ho gaya', en: 'Saved' };

  it('reads English for a language with no line and no overlay', () => {
    expect(sayIn(words, 'bn')).toBe('Saved');
    expect(sayIn(words, 'hl')).toBe('Save ho gaya');
    expect(sayIn(words, 'hi')).toBe('सेव हो गया');
    expect(hasOwnWords(words, 'bn')).toBe(false);
  });

  it('reads the line written for the English text, once the overlay is installed', () => {
    registerWords('bn', { Saved: 'সেভ হয়েছে' });
    expect(sayIn(words, 'bn')).toBe('সেভ হয়েছে');
    expect(hasOwnWords(words, 'bn')).toBe(true);
    // Other languages are untouched.
    expect(sayIn(words, 'mr')).toBe('Saved');
    expect(sayIn(words, 'en')).toBe('Saved');
  });

  it('prefers a line written in the object itself over the overlay', () => {
    registerWords('bn', { Saved: 'overlay' });
    expect(sayIn({ ...words, bn: 'own' }, 'bn')).toBe('own');
  });

  it('never reads a prototype member or an empty line as a translation', () => {
    registerWords('bn', { Empty: '' });
    expect(overlayWord('bn', 'constructor')).toBeUndefined();
    expect(overlayWord('bn', '__proto__')).toBeUndefined();
    expect(overlayWord('bn', 'Empty')).toBeUndefined();
    expect(overlayWord('bn', undefined)).toBeUndefined();
    expect(sayIn({ hi: 'x', hl: 'x', en: 'constructor' }, 'bn')).toBe('constructor');
  });

  it('keeps a plain string the same in every language', () => {
    expect(sayIn('₹8,450', 'ur')).toBe('₹8,450');
  });

  it('reads a table with PerLang and langEntry', () => {
    const table: PerLang<number> = { hi: 1, hl: 2, en: 3, or: 4 };
    expect(langEntry(table, 'or')).toBe(4);
    expect(langEntry(table, 'bn')).toBe(3);
    expect(langEntry(table, 'hl')).toBe(2);
  });
});

describe('the kill switch', () => {
  it('turns every language on when nothing is set', () => {
    expect(enabledDealerLangs(undefined)).toEqual([...DEALER_LANGS]);
    expect(enabledDealerLangs('')).toEqual([...DEALER_LANGS]);
    // A list that is set but names no known language fails CLOSED (base three only): a typo must not switch everything on.
    expect(enabledDealerLangs('nonsense, ,xx')).toEqual(['hi', 'hl', 'en']);
    expect(enabledDealerLangs('off')).toEqual(['hi', 'hl', 'en']);
    expect(enabledDealerLangs('none')).toEqual(['hi', 'hl', 'en']);
  });

  it('turns on only the listed optional languages, and never switches the base three off', () => {
    expect(enabledDealerLangs('bn,or')).toEqual(['hi', 'hl', 'en', 'bn', 'or']);
    expect(enabledDealerLangs(' BN , pa ')).toEqual(['hi', 'hl', 'en', 'bn', 'pa']);
    expect(enabledDealerLangs(['mr'])).toEqual(['hi', 'hl', 'en', 'mr']);
    // Semicolons, bars and spaces separate too.
    expect(enabledDealerLangs('bn;or')).toEqual(['hi', 'hl', 'en', 'bn', 'or']);
    expect(enabledDealerLangs('bn | or')).toEqual(['hi', 'hl', 'en', 'bn', 'or']);
    expect(enabledDealerLangs('bn or')).toEqual(['hi', 'hl', 'en', 'bn', 'or']);
  });

  it('writes in the nearest language that is on', () => {
    const on = enabledDealerLangs('bn');
    expect(effectiveDealerLang('bn', on)).toBe('bn');
    expect(effectiveDealerLang('mr', on)).toBe('en');
    expect(effectiveDealerLang('hi', on)).toBe('hi');
    expect(effectiveDealerLang('hl', on)).toBe('hl');
  });
});

describe('the screen catalogs', () => {
  it('finds every i18n.<code>.ts file by its name, and Hinglish is always in memory', () => {
    expect(catalogLangs()).toContain('hl');
    expect(catalogLangs()).toContain('or');
    expect(isCatalogLoaded('hl')).toBe(true);
    expect(isCatalogLoaded('hi')).toBe(true);
  });

  it('loads a language once and never rejects for a language with no file', async () => {
    await expect(loadCatalog('bn')).resolves.toBeUndefined();
    await expect(loadCatalog('bn')).resolves.toBeUndefined();
    expect(isCatalogLoaded('bn')).toBe(true);
  });

  it('reads English for any key a catalog lacks, in every optional language', () => {
    for (const code of MORE_DEALER_LANGS) {
      registerCatalog(code, {});
      expect(translate(code, 'common.retry'), code).toBe(messages['common.retry'].en);
    }
  });

  it('reads a catalog line, fills its placeholders, and leaves the other languages alone', () => {
    const before = catalogOf('bn') ?? {};
    registerCatalog('bn', { 'logins.savedLine': 'সেভ হয়েছে {when}' });
    try {
      expect(translate('bn', 'logins.savedLine', { when: '14 নভেম্বর' })).toBe('সেভ হয়েছে 14 নভেম্বর');
      expect(translate('mr', 'logins.savedLine', { when: 'x' })).toBe(messages['logins.savedLine'].en.replace('{when}', 'x'));
      expect(translate('hi', 'logins.savedLine', { when: 'x' })).toBe(messages['logins.savedLine'].hi.replace('{when}', 'x'));
    } finally {
      registerCatalog('bn', before);
    }
  });

  it('gives pick() the overlay line for the English text before the plain English', () => {
    registerWords('bn', { 'Indian Oil': 'ইন্ডিয়ান অয়েল' });
    try {
      expect(pick('bn', 'Indian Oil', 'इंडियन ऑयल')).toBe('ইন্ডিয়ান অয়েল');
      expect(pick('mr', 'Indian Oil', 'इंडियन ऑयल')).toBe('Indian Oil');
      expect(pick('hi', 'Indian Oil', 'इंडियन ऑयल')).toBe('इंडियन ऑयल');
    } finally {
      unregisterWords('bn');
    }
  });

  it('wraps interpolated values in bidi isolates for right-to-left Urdu only', () => {
    const before = catalogOf('ur') ?? {};
    registerCatalog('ur', { 'logins.savedLine': 'محفوظ {when}' });
    try {
      expect(translate('ur', 'logins.savedLine', { when: '15E' })).toBe('محفوظ \u206815E\u2069');
      // Left-to-right languages read the value as is.
      expect(translate('hi', 'logins.savedLine', { when: '15E' })).toBe(messages['logins.savedLine'].hi.replace('{when}', '15E'));
    } finally {
      registerCatalog('ur', before);
    }
  });

  it('on an Urdu page keeps a figure in a value in order, an English value whole, and an e-mail address or link as typed', () => {
    const before = catalogOf('ur') ?? {};
    registerCatalog('ur', { 'logins.savedLine': 'محفوظ {when}' });
    try {
      const wrap = (v: string): string => `محفوظ \u2068${v}\u2069`;
      // A figure in the value is isolated inside the value's own isolate.
      expect(translate('ur', 'logins.savedLine', { when: '24 نومبر, 3:16 pm' })).toBe(wrap('\u206624\u2069 نومبر, \u20663:16 pm\u2069'));
      // A value that is all English is wrapped whole, its figure inside it.
      expect(translate('ur', 'logins.savedLine', { when: 'Sharma Fuels 12' })).toBe(wrap('\u2066Sharma Fuels \u206612\u2069\u2069'));
      // An e-mail address or a link keeps no mark inside it, so a copy of it is clean.
      expect(translate('ur', 'logins.savedLine', { when: 'owner.12@x.in' })).toBe(wrap('owner.12@x.in'));
      expect(translate('ur', 'logins.savedLine', { when: 'https://client.mdgservices.in/pay/123' })).toBe(wrap('https://client.mdgservices.in/pay/123'));
      // No other language gets a mark of any kind.
      for (const lang of ['hi', 'hl', 'en', 'bn', 'mr', 'ml'] as const) {
        expect(translate(lang, 'logins.savedLine', { when: '24 Nov, 3:16 pm' }), lang).not.toMatch(/[\u2066-\u2069]/);
      }
    } finally {
      registerCatalog('ur', before);
    }
  });

  it('exports useT for components', () => {
    expect(typeof useT).toBe('function');
  });
});

const _types: DealerLang = 'bn';
void _types;
