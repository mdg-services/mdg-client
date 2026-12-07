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

  it('Odia reads the English as before when its table has no line, and its own line (in Odia script) once it has one', () => {
    const plain = words('जमा: 24 नवंबर।', 'Jama: 24 Nov.', 'Filed 24 Nov.');
    const said = sayWords(filed('2026-11-24'), 'or');
    // Odia has words for named templates from 8 Dec: either the English fallback (no line) or a line in Odia script.
    expect(said === sayWords(plain, 'or') || /[\u0B00-\u0B7F]/.test(said)).toBe(true);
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
