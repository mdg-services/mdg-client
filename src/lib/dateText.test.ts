import { describe, expect, it } from 'vitest';

import { collatorLocale, clockWords, dateLocale, momentWords } from './dateText';

/** 14 Nov 2026, 15:40 in India = 10:10 UTC, a Saturday. Built in UTC so no phone zone changes it. */
const MOMENT = new Date('2026-11-14T10:10:00Z');

describe('momentWords — Odia is spelled by hand, in the order people say it', () => {
  it('writes a day and month as "14 ନଭେମ୍ବର", with the year when asked', () => {
    const o = { day: true, month: 'short' as const, timeZone: 'UTC' };
    expect(momentWords(MOMENT, 'or', o)).toBe('14 ନଭେମ୍ବର');
    expect(momentWords(MOMENT, 'or', { ...o, year: true })).toBe('14 ନଭେମ୍ବର 2026');
    // Odia has no short month names: "short" and "long" are the same word.
    expect(momentWords(MOMENT, 'or', { ...o, month: 'long' })).toBe('14 ନଭେମ୍ବର');
  });

  it('writes a month heading and a weekday', () => {
    expect(momentWords(MOMENT, 'or', { month: 'long', year: true, timeZone: 'UTC' })).toBe(
      'ନଭେମ୍ବର 2026',
    );
    expect(momentWords(MOMENT, 'or', { weekday: true, timeZone: 'UTC' })).toBe('ଶନିବାର');
  });

  it('adds the clock, in Latin letters and digits', () => {
    const text = momentWords(MOMENT, 'or', {
      day: true,
      month: 'short',
      year: true,
      time: true,
      timeZone: 'Asia/Kolkata',
    });
    expect(text).toMatch(/^14 ନଭେମ୍ବର 2026, 3:40\sPM$/i);
  });

  it('reads the day in the zone asked for, not the phone', () => {
    // 20:00 UTC on the 14th is already 01:30 on the 15th in India.
    const late = new Date('2026-11-14T20:00:00Z');
    expect(momentWords(late, 'or', { day: true, month: 'short', timeZone: 'Asia/Kolkata' })).toBe(
      '15 ନଭେମ୍ବର',
    );
    expect(momentWords(late, 'or', { day: true, month: 'short', timeZone: 'UTC' })).toBe(
      '14 ନଭେମ୍ବର',
    );
  });

  it('never prints an Odia digit and never asks Intl for the or locale', () => {
    const text = momentWords(MOMENT, 'or', { day: true, month: 'long', year: true, time: true });
    expect(text).not.toMatch(/[୦-୯]/);
    expect(dateLocale('or')).toBe('en-IN');
  });
});

describe('momentWords — Hindi and English are unchanged', () => {
  it('goes through Intl for the reader\'s own locale', () => {
    const o = { day: true, month: 'short' as const, year: true, timeZone: 'UTC' };
    expect(momentWords(MOMENT, 'en', o)).toBe('14 Nov 2026');
    expect(momentWords(MOMENT, 'hl', o)).toBe('14 Nov 2026');
    expect(momentWords(MOMENT, 'hi', o)).toMatch(/^14 .+ 2026$/);
    expect(momentWords(MOMENT, 'en', { weekday: true, timeZone: 'UTC' })).toBe('Saturday');
  });
});

describe('clockWords and collatorLocale', () => {
  it('prints the clock the same way for every language that uses Latin digits', () => {
    expect(clockWords(MOMENT, 'or', 'Asia/Kolkata')).toBe(clockWords(MOMENT, 'en', 'Asia/Kolkata'));
  });

  it('sorts names in the reader\'s own alphabet', () => {
    expect(collatorLocale('hi')).toBe('hi');
    expect(collatorLocale('or')).toBe('or');
    expect(collatorLocale('en')).toBe('en');
    expect(collatorLocale('hl')).toBe('en');
    const sorted = ['କ', 'ଅ', 'ଖ', 'ଆ'].sort(new Intl.Collator(collatorLocale('or')).compare);
    expect(sorted).toEqual(['ଅ', 'ଆ', 'କ', 'ଖ']);
  });
});

describe('momentWords — every other language is spelled from the registry calendar too', () => {
  it('writes a day and month in the order people say it, with Latin digits', () => {
    const o = { day: true, month: 'short' as const, timeZone: 'UTC' };
    expect(momentWords(MOMENT, 'bn', o)).toBe('14 নভেম্বর');
    expect(momentWords(MOMENT, 'ta', { ...o, year: true })).toBe('14 நவம்பர் 2026');
    expect(momentWords(MOMENT, 'ur', o)).toBe('14 نومبر');
    expect(momentWords(MOMENT, 'pa', { weekday: true, timeZone: 'UTC' })).toBe('ਸ਼ਨਿੱਚਰਵਾਰ');
  });

  it('never asks Intl for those languages: the sentence is the same without any locale data', () => {
    for (const lang of ['bn', 'mr', 'te', 'ta', 'gu', 'ur', 'kn', 'ml', 'pa'] as const) {
      const text = momentWords(MOMENT, lang, { day: true, month: 'long', year: true, timeZone: 'UTC' });
      expect(text, lang).toMatch(/^14 \S+ 2026$/);
      expect(text, lang).not.toMatch(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯۰-۹٠-٩]/);
    }
  });

  it('sorts names in the language\'s own alphabet', () => {
    expect(collatorLocale('bn')).toBe('bn');
    expect(collatorLocale('ur')).toBe('ur');
    expect(collatorLocale('hl')).toBe('en');
  });
});
