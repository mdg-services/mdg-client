import { afterEach, describe, expect, it } from 'vitest';

import { monthNames, registerWords, unregisterWords } from '@dk/shared';

import { dataTplLine } from './dataTpl';

afterEach(() => {
  unregisterWords('bn');
  unregisterWords('or');
});

const waiting = { t: 'Waiting for the DSR of {label}.', v: { label: '2026-11-24' }, days: ['label'] };
const licence = { t: 'Your {en} expiry date is not filled in yet.', v: { en: 'DTO trade licence' }, words: ['en'] };

describe('a Kavach data line from its stored template', () => {
  it('Hindi, Hinglish and English read as before (null here)', () => {
    for (const l of ['hi', 'hl', 'en'] as const) expect(dataTplLine(waiting, l)).toBeNull();
  });
  it('a language with the line reads it with the day in its own month name', () => {
    registerWords('bn', { 'Waiting for the DSR of {label}.': 'BN {label}' });
    expect(dataTplLine(waiting, 'bn')).toBe(`BN 24 ${monthNames('bn')[10]}`);
  });
  it('a language with no line, or a name with no words, reads as before', () => {
    registerWords('bn', { 'Something else': 'x' });
    expect(dataTplLine(waiting, 'bn')).toBeNull();
    registerWords('bn', { 'Your {en} expiry date is not filled in yet.': 'BN {en}' });
    expect(dataTplLine(licence, 'bn')).toBeNull();
    registerWords('bn', { 'Your {en} expiry date is not filled in yet.': 'BN {en}', 'DTO trade licence': 'BN licence' });
    expect(dataTplLine(licence, 'bn')).toBe('BN BN licence');
  });
  it('a row with no template, and Odia with a line, behave', () => {
    expect(dataTplLine(null, 'bn')).toBeNull();
    registerWords('or', { 'Waiting for the DSR of {label}.': 'OR {label}' });
    expect(dataTplLine(waiting, 'or')).toMatch(/^OR 24 /);
  });

  it('an expiry or a filing day keeps its year, so this March and last March read differently', () => {
    registerWords('bn', {
      'Your {en} ran out on {expiresOn}. Renew it.': 'BN {en} {expiresOn}',
      'Valid till {expiresOn}.': 'BN till {expiresOn}',
      'DTO trade licence': 'BN licence',
    });
    const ran = { t: 'Your {en} ran out on {expiresOn}. Renew it.', v: { en: 'DTO trade licence', expiresOn: '2025-03-15' }, fullDays: ['expiresOn'], words: ['en'] };
    expect(dataTplLine(ran, 'bn')).toBe(`BN BN licence 15 ${monthNames('bn')[2]} 2025`);
    const valid = { t: 'Valid till {expiresOn}.', v: { expiresOn: '2027-03-31' }, fullDays: ['expiresOn'] };
    expect(dataTplLine(valid, 'bn')).toBe(`BN till 31 ${monthNames('bn')[2]} 2027`);
  });
  it('a row stored without fullDays reads as before (no year on a plain day)', () => {
    registerWords('bn', { 'Valid till {expiresOn}.': 'BN till {expiresOn}' });
    expect(dataTplLine({ t: 'Valid till {expiresOn}.', v: { expiresOn: '2027-03-31' }, days: ['expiresOn'] }, 'bn')).toBe(`BN till 31 ${monthNames('bn')[2]}`);
  });
});
