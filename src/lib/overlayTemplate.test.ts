import { afterEach, describe, expect, it } from 'vitest';

import { overlayWord, registerWords, unregisterWords } from '@dk/shared';

/** Every language's table, read the way the app reads it (`shared/src/words/<code>.ts`). */
const ALL_WORDS: Record<string, Readonly<Record<string, string>>> = Object.fromEntries(
  Object.entries(import.meta.glob<{ words: Readonly<Record<string, string>> }>('../../shared/src/words/??.ts', { eager: true })).map(
    ([file, mod]) => [file.slice(-5, -3), mod.words],
  ),
);

describe('the words overlay reads a sentence with values through a key with holes', () => {
  afterEach(() => unregisterWords('zz'));

  it('fills the holes from the sentence the code built', () => {
    registerWords('zz', {
      'We have sent the Daily Sales Report for {date}. Open it with the button.': 'ZZ {date} ZZ',
      '{n} tankers are coming today: {fuels}': 'ZZ {fuels} / {n}',
    });
    expect(overlayWord('zz', 'We have sent the Daily Sales Report for 4 Dec. Open it with the button.')).toBe('ZZ 4 Dec ZZ');
    expect(overlayWord('zz', '2 tankers are coming today: Diesel 12 KL · Petrol 8 KL')).toBe('ZZ Diesel 12 KL · Petrol 8 KL / 2');
  });

  it('still answers an exact key first, hole text and all', () => {
    registerWords('zz', {
      'The report for {date} is ready and we are checking it.': 'EXACT',
      'The report for {x} is ready and we are checking it.': 'TEMPLATE',
    });
    expect(overlayWord('zz', 'The report for {date} is ready and we are checking it.')).toBe('EXACT');
  });

  it('leaves a sentence that matches nothing, and a key with almost no fixed text, alone', () => {
    registerWords('zz', { '{a} {b}': 'BROAD', 'Pay {amount} by {day}.': 'ZZ' });
    expect(overlayWord('zz', 'Anything at all')).toBeUndefined();
    expect(overlayWord('zz', 'Pay 100 by Monday.')).toBeUndefined(); // too little fixed text to trust
  });

  it('does not use a translation whose hole the sentence cannot fill', () => {
    registerWords('zz', { 'Your bill of {amount} is due on {day}.': 'ZZ {amount} {nothere}' });
    expect(overlayWord('zz', 'Your bill of 100 is due on Monday.')).toBeUndefined();
  });

  it('forgets what it learned when the table is replaced', () => {
    registerWords('zz', { 'Your bill of {amount} is due on {day}.': 'ONE {amount}' });
    expect(overlayWord('zz', 'Your bill of 100 is due on Monday.')).toBe('ONE 100');
    registerWords('zz', { 'Your bill of {amount} is due on {day}.': 'TWO {day}' });
    expect(overlayWord('zz', 'Your bill of 100 is due on Monday.')).toBe('TWO Monday');
  });

  it('prefers the template with the most fixed text, whatever the table order', () => {
    registerWords('zz', {
      'We will keep trying until {when}.': 'SHORT {when}',
      'We will keep trying until {when}. Tell us here if it is urgent.': 'LONG {when}',
    });
    expect(overlayWord('zz', 'We will keep trying until 6:30 pm. Tell us here if it is urgent.')).toBe('LONG 6:30 pm');
    expect(overlayWord('zz', 'We will keep trying until 6:30 pm.')).toBe('SHORT 6:30 pm');
    // And with the long key first: the same.
    registerWords('zz', {
      'We will keep trying until {when}. Tell us here if it is urgent.': 'LONG {when}',
      'We will keep trying until {when}.': 'SHORT {when}',
    });
    expect(overlayWord('zz', 'We will keep trying until 6:30 pm. Tell us here if it is urgent.')).toBe('LONG 6:30 pm');
  });

  it('never lets a hole swallow a second sentence or a new line', () => {
    registerWords('zz', { 'We will keep trying until {when}.': 'SHORT {when}', 'Order {no} was not cancelled: {why}. Nothing changed.': 'NOCANCEL {no} {why}' });
    // The second sentence is not part of the value: the short key does not match the whole line.
    expect(
      overlayWord('zz', 'We will keep trying until 6:30 pm. If it is urgent, place it yourself on the portal.'),
    ).toBeUndefined();
    expect(overlayWord('zz', 'We will keep trying until 6:30 pm.\nSecond line')).toBeUndefined();
    // A value with no sentence end inside is fine.
    expect(overlayWord('zz', 'Order 12 was not cancelled: the portal gave no reason. Nothing changed.')).toBe(
      'NOCANCEL 12 the portal gave no reason',
    );
  });

  it('answers a hostile line quickly, and skips keys whose holes touch', () => {
    registerWords('zz', {
      '{no} is invoiced (invoice {n2}{n3}{n4}) ({what}){checked}': 'TOUCHING',
      'Order {a} and {b} and {c} are all in the plan for {d}': 'MANY {a}',
    });
    const hostile = ['1', '2', '3', '4'].map(() => 'x'.repeat(350)).join(' and ');
    // Same, built to get past the first and last fixed pieces of the key with many holes.
    const crafted = `Order ${'a and '.repeat(120)}are all in the plan for ${'b'.repeat(300)}`;
    // Crafted to get past the first and last fixed pieces: may match or not, but must be quick.
    const t1 = performance.now();
    overlayWord('zz', crafted);
    expect(performance.now() - t1).toBeLessThan(50);
    for (const line of [hostile, 'x'.repeat(10_000), `Order ${'and '.repeat(400)}`, '5 is invoiced (invoice ' + '1'.repeat(3000) + ') (a)']) {
      const t0 = performance.now();
      expect(overlayWord('zz', line)).toBeUndefined();
      expect(performance.now() - t0).toBeLessThan(50);
    }
    expect(overlayWord('zz', '5 is invoiced (invoice 123) (a)')).toBeUndefined(); // touching holes: not a template
    expect(overlayWord('zz', 'Order 1 and 2 and 3 are all in the plan for Monday')).toBe('MANY 1');
  });
});

/** The shape of a key the overlay turns into a template (what `compile` accepts). */
function usable(key: string): boolean {
  const pieces = key.split(/\{\w+\}/);
  const holes = pieces.length - 1;
  return (
    holes > 0 &&
    holes <= 5 &&
    pieces.join('').trim().length >= 12 &&
    !pieces.slice(1, -1).some((p) => p === '') &&
    key.length < 1000
  );
}

describe('every table: a key with holes, filled with sample values, resolves to its OWN line', () => {
  it.each(Object.keys(ALL_WORDS))('%s', (lang) => {
    const table = ALL_WORDS[lang]!;
    registerWords(lang, table);
    try {
      const wrong: string[] = [];
      // Two keys that differ only in the NAME of a hole ("... from {0}" and "... from {d}") are one
      // template written twice: either translation is a right answer for them.
      const shape = (key: string) => key.replace(/\{\w+\}/g, '{}');
      const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (m, name: string) => values[name] ?? m);
      const twins = new Map<string, string[]>();
      for (const key of Object.keys(table)) twins.set(shape(key), [...(twins.get(shape(key)) ?? []), key]);
      for (const key of Object.keys(table)) {
        if (!usable(key) || table[key] === '') continue;
        const values: Record<string, string> = {};
        let n = 0;
        const sentence = key.replace(/\{(\w+)\}/g, (_m, name: string) => (values[name] ??= `V${++n}x`));
        // The answer of every key of this shape, with the values put in by hole POSITION.
        const positional = (k: string) => {
          const names = [...k.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!);
          const byPosition: Record<string, string> = {};
          names.forEach((name, i) => (byPosition[name] ??= `V${i + 1}x`));
          return fill(table[k]!, byPosition);
        };
        const acceptable = new Set((twins.get(shape(key)) ?? [key]).map(positional));
        const got = overlayWord(lang, sentence);
        if (got === undefined || !acceptable.has(got)) wrong.push(`${JSON.stringify(key)} -> ${JSON.stringify(got)}`);
      }
      expect(wrong).toEqual([]);
    } finally {
      unregisterWords(lang);
    }
  });
});

describe('real sentences that used to come back half English', () => {
  const CANCEL =
    'Order 1234 was not cancelled — the portal did not offer to cancel it, or offered no reason we could pick. Nothing changed.';
  const KEEP_TRYING =
    'We will keep trying until 6:30 pm and tell you here. If it is urgent, you can place it on the portal yourself — then tell us here, so it is not placed twice.';
  afterEach(() => Object.keys(ALL_WORDS).forEach((lang) => unregisterWords(lang)));

  it.each(Object.keys(ALL_WORDS))('%s reads the whole line in its own words, not a short key plus English', (lang) => {
    const table = ALL_WORDS[lang]!;
    registerWords(lang, table);
    const has = (needle: string) => Object.keys(table).some((k) => k.includes(needle));
    if (has('the portal did not offer to cancel it')) {
      const got = overlayWord(lang, CANCEL);
      expect(got, `${lang} cancel line`).toBeDefined();
      expect(got).not.toContain('the portal did not offer');
    }
    if (has('If it is urgent, you can place it on the portal yourself')) {
      const got = overlayWord(lang, KEEP_TRYING);
      expect(got, `${lang} keep-trying line`).toBeDefined();
      expect(got).not.toContain('If it is urgent');
    }
  });
});
