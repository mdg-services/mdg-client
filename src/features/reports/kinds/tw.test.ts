import { afterEach, describe, expect, it } from 'vitest';

import { registerWords, unregisterWords } from '@dk/shared';

import { sayWords } from '../types';

import { fmtDay, tw, words } from './_paperwork';

afterEach(() => unregisterWords('bn'));

const filed = (day: string) =>
  tw(words(`जमा: ${fmtDay(day, 'hi')}।`, `Jama: ${fmtDay(day, 'hl')}.`, `Filed ${fmtDay(day, 'en')}.`), 'Filed {filed}.', (l) => ({ filed: fmtDay(day, l) }));

describe('tw: a report line with a value in it names its template', () => {
  it('English, Hindi and Hinglish read as written', () => {
    expect(sayWords(filed('2026-11-24'), 'en')).toBe('Filed 24 Nov.');
    expect(sayWords(filed('2026-11-24'), 'hi')).toBe('जमा: 24 नवंबर।');
    expect(sayWords(filed('2026-11-24'), 'hl')).toBe('Jama: 24 Nov.');
  });

  it('Odia reads what it read before (no line is added for it)', () => {
    const plain = words('जमा: 24 नवंबर।', 'Jama: 24 Nov.', 'Filed 24 Nov.');
    expect(sayWords(filed('2026-11-24'), 'or')).toBe(sayWords(plain, 'or'));
  });

  it('a language with a line for the template reads it, the value copied in the reader\'s own month name', () => {
    registerWords('bn', { 'Filed {filed}.': 'BN jama {filed}' });
    expect(sayWords(filed('2026-11-24'), 'bn')).toMatch(/^BN jama 24 \S+$/);
  });

  it('a language with no line for it reads the English sentence', () => {
    registerWords('bn', { 'Something else {x}': 'BN' });
    expect(sayWords(filed('2026-11-24'), 'bn')).toBe('Filed 24 Nov.');
  });
});
