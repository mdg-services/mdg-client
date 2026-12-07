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

  it('lets a one-sentence key take only a value, never a second sentence or a new line', () => {
    registerWords('zz', { 'We will keep trying until {when}.': 'SHORT {when}' });
    expect(overlayWord('zz', 'We will keep trying until 6:30 pm.')).toBe('SHORT 6:30 pm');
    // The key ends "{hole}.": the hole may not swallow the following sentence, so the line stays English.
    expect(
      overlayWord('zz', 'We will keep trying until 6:30 pm and tell you here. If it is urgent, place it yourself — then tell us here, so it is not placed twice.'),
    ).toBeUndefined();
    expect(overlayWord('zz', 'We will keep trying until 6:30 pm.\nSecond line.')).toBeUndefined();
  });

  it('lets every other hole be free: initials, new lines, sentences, long text', () => {
    registerWords('zz', {
      'Order {no} was not cancelled: {why}. Nothing changed.': 'NOCANCEL {no} | {why}',
      'We have submitted the report to the office:\n{lines}': 'SUBMITTED\n{lines}',
    });
    expect(overlayWord('zz', 'Order R. K. 12 was not cancelled: the portal gave no reason. Please wait. Nothing changed.')).toBe(
      'NOCANCEL R. K. 12 | the portal gave no reason. Please wait',
    );
    expect(overlayWord('zz', 'We have submitted the report to the office:\n• one\n• two. Done.\n• three')).toBe(
      'SUBMITTED\n• one\n• two. Done.\n• three',
    );
    const long = 'long portal message '.repeat(40); // 800 characters
    expect(overlayWord('zz', `We have submitted the report to the office:\n${long}`)).toBe(`SUBMITTED\n${long}`);
    // But a hole is never more than 1,000 characters.
    expect(overlayWord('zz', `We have submitted the report to the office:\n${'x'.repeat(1001)}`)).toBeUndefined();
  });

  it('reads holes that touch as one hole, only when the translation prints them touching', () => {
    registerWords('zz', {
      'Tanker number now: {tt}{n2}': 'TANKER {tt}{n2}',
      'Mock drill filed, {d}{len}': 'DRILL {len} {d}', // printed apart: not safe to split, so skipped
    });
    expect(overlayWord('zz', 'Tanker number now: OD02AB1234 (was OD02AB9999)')).toBe('TANKER OD02AB1234 (was OD02AB9999)');
    expect(overlayWord('zz', 'Mock drill filed, 4 Dec')).toBeUndefined();
  });

  it('answers a hostile line quickly, and skips keys whose holes touch', () => {
    registerWords('zz', {
      '{no} is invoiced (invoice {n2}{n3}{n4}) ({what}){checked}': 'TOUCHING {n4} {n2}',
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
    expect(overlayWord('zz', '5 is invoiced (invoice 123) (a)')).toBeUndefined(); // printed apart: skipped
    expect(overlayWord('zz', 'Order 1 and 2 and 3 are all in the plan for Monday')).toBe('MANY 1');
  });
});

/** What `compile` does with a key: its holes (touching ones merged into one) and fixed pieces. Null: not a template. */
function holesOf(key: string, text: string): { groups: string[][]; pieces: string[] } | null {
  if (!/\{\w+\}/.test(key) || text === '') return null;
  const parts = key.split(/\{(\w+)\}/);
  const pieces = [parts[0]!];
  const groups: string[][] = [];
  for (let i = 1; i < parts.length; i += 2) {
    if (groups.length > 0 && pieces[pieces.length - 1] === '') {
      groups[groups.length - 1]!.push(parts[i]!);
      pieces[pieces.length - 1] = parts[i + 1] ?? '';
    } else {
      groups.push([parts[i]!]);
      pieces.push(parts[i + 1] ?? '');
    }
  }
  if (pieces.join('').trim().length < 12 || groups.length > 5) return null;
  if (groups.some((g) => g.length > 1 && !text.includes(g.map((n) => `{${n}}`).join('')))) return null;
  return { groups, pieces };
}

/** The sentence the code builds from a key and its values, and the line the table gives for it. */
function sentenceAndLine(key: string, text: string, valueOf: (holes: number[]) => string) {
  const { groups } = holesOf(key, text)!;
  const byName: Record<string, string> = {};
  groups.forEach((names) =>
    names.forEach((name) => (byName[name] ??= valueOf(groups.flatMap((g, hole) => (g.includes(name) ? [hole] : []))))),
  );
  const sentence = key.replace(/\{(\w+)\}/g, (_m, name: string) => byName[name]!);
  // The whole value of a hole goes to its first name; the touching names after it read ''.
  const given: Record<string, string> = {};
  groups.forEach((names) => names.forEach((name, j) => (given[name] ??= j === 0 ? names.map((n) => byName[n]).join('') : '')));
  return { sentence, line: text.replace(/\{(\w+)\}/g, (m, name: string) => given[name] ?? m) };
}

describe('every table: a key with holes, filled with realistic values, resolves to its OWN line', () => {
  const CANDIDATES = ['V1x', 'R. K. Sharma', 'Line one\nLine two', 'Pay now. Then wait', 'long portal text '.repeat(35).trim()];

  it.each(Object.keys(ALL_WORDS))('%s', (lang) => {
    const table = ALL_WORDS[lang]!;
    registerWords(lang, table);
    try {
      const wrong: string[] = [];
      let checked = 0;
      // Keys that differ only in a hole's name or in spaces around a hole are one template written
      // twice: any of their lines is a right answer.
      const shape = (key: string) => key.replace(/\{\w+\}/g, '{}').replace(/\s+/g, '');
      const twins = new Map<string, string[]>();
      for (const key of Object.keys(table)) twins.set(shape(key), [...(twins.get(shape(key)) ?? []), key]);
      for (let kind = 0; kind < CANDIDATES.length; kind += 1) {
        for (const key of Object.keys(table)) {
          if (!holesOf(key, table[key]!)) continue;
          // The value for a name that sits in the given holes of key k: it must fit every one of them.
          const picker = (k: string) => {
            const { groups, pieces } = holesOf(k, table[k]!)!;
            // A key that ends "{hole}." is a one-sentence key: its value holds no ". " or new line.
            const oneSentence = /\{\w+\}[.!?।۔]$/.test(k);
            const fits = (holes: number[], value: string) =>
              holes.every((hole) => {
                const next = pieces[hole + 1] ?? '';
                if (next !== '' && value.includes(next)) return false; // would blur the end of the hole
                if (groups[hole]!.length > 1 && value.length > 300) return false; // touching holes share one 1,000-character hole
                if (hole === groups.length - 1 && oneSentence && (value.includes('\n') || value.includes('. '))) return false;
                return true;
              });
            return (holes: number[]) =>
              [CANDIDATES[(kind + holes[0]!) % CANDIDATES.length]!, ...CANDIDATES].find((v) => fits(holes, v)) ?? 'V1x';
          };
          const { sentence } = sentenceAndLine(key, table[key]!, picker(key));
          if (sentence.length > 1400) continue;
          const acceptable = new Set(
            (twins.get(shape(key)) ?? [key]).filter((k) => holesOf(k, table[k]!)).map((k) => sentenceAndLine(k, table[k]!, picker(k)).line),
          );
          const got = overlayWord(lang, sentence);
          checked += 1;
          if (got === undefined || !acceptable.has(got)) wrong.push(`${JSON.stringify(key)} [${kind}] -> ${JSON.stringify(got)?.slice(0, 120)}`);
        }
      }
      expect(checked).toBeGreaterThan(50);
      expect(wrong).toEqual([]);
    } finally {
      unregisterWords(lang);
    }
  });
});

describe('real sentences, translated in every table that has their key', () => {
  /** [a piece of the key, the values the code puts in the holes by name]. */
  const REAL: Array<[string, Record<string, string>]> = [
    ['{n1}, welcome to Kavach Shuruaat.', { n1: 'Hello R. K. Sharma' }],
    ["'s SDMS validity ended on {till}.", { name: 'R. Kumar', till: '4 Dec' }],
    ['{name} has {points} points for {month}.', { name: 'R. Kumar', points: '12', month: 'Nov' }],
    ['Engineer {name} is on it.{en}', { name: 'R. Kumar', en: ' 3 hours promised.' }],
    ['We have submitted the DU OTP acknowledgement to IndianOil:\n{lines}', { lines: '• DU 1 (OTP 4411)\n• DU 2 (OTP 4412)' }],
    ['The portal said: "', { how: 'Shortage of Funds by Rs. 12,500. Provisional A/c Balance is : 4,000 Dr', said: 'Shortage of Funds by Rs. 12,500. Provisional A/c Balance is : 4,000 Dr', text: 'Shortage of Funds by Rs. 12,500. Provisional A/c Balance is : 4,000 Dr' }],
    ['Tanker number now: {tt}{n2}', { tt: 'OD02AB1234', n2: ' (was OD02AB9999)' }],
    ['Mock drill filed, {d}{len}', { d: '4 Dec', len: '' }],
    ['We have entered the acknowledgement for tanker{truck}{n2} on your behalf.', { truck: ' OD02AB1234', n2: '', VEHICLE_CONDITION: 'Excellent' }],
    ['Engineer {name}{n2} is on it.', { name: 'Ramesh', n2: ' (9876543210)' }],
    ['This complaint is already filed{n1}{n2}.', { n1: ' (no 55)', n2: ' on 4 Dec' }],
  ];

  afterEach(() => Object.keys(ALL_WORDS).forEach((lang) => unregisterWords(lang)));

  it.each(Object.keys(ALL_WORDS))('%s', (lang) => {
    const table = ALL_WORDS[lang]!;
    registerWords(lang, table);
    let met = 0;
    for (const [needle, values] of REAL) {
      for (const key of Object.keys(table).filter((k) => k.includes(needle))) {
        if (!holesOf(key, table[key]!)) continue;
        const names = (holesOf(key, table[key]!)?.groups ?? []).flat();
        // Values are given by name; a hole number maps back to the first name in that hole.
        const { sentence, line } = sentenceAndLine(key, table[key]!, (holes) => values[(holesOf(key, table[key]!)!.groups[holes[0]!] ?? [])[0] ?? ''] ?? 'V0x');
        void names;
        met += 1;
        expect(overlayWord(lang, sentence), `${lang}: ${JSON.stringify(key).slice(0, 80)}`).toBe(line);
      }
    }
    expect(met).toBeGreaterThanOrEqual(0);
  });

  it('meets these keys somewhere in the tables (the test is not empty)', () => {
    let met = 0;
    for (const lang of Object.keys(ALL_WORDS)) {
      for (const [needle] of REAL) met += Object.keys(ALL_WORDS[lang]!).filter((k) => k.includes(needle)).length;
    }
    expect(met).toBeGreaterThan(40);
  });
});

describe('half-translated lines cannot come back', () => {
  const CANCEL =
    'Order 1234 was not cancelled — the portal did not offer to cancel it, or offered no reason we could pick. Nothing changed.';
  const KEEP_TRYING =
    'We will keep trying until 6:30 pm and tell you here. If it is urgent, you can place it on the portal yourself — then tell us here, so it is not placed twice.';
  afterEach(() => Object.keys(ALL_WORDS).forEach((lang) => unregisterWords(lang)));

  it.each(Object.keys(ALL_WORDS))('%s', (lang) => {
    const table = ALL_WORDS[lang]!;
    registerWords(lang, table);
    const has = (needle: string) => Object.keys(table).some((k) => k.includes(needle));
    if (has('the portal did not offer to cancel it')) {
      const got = overlayWord(lang, CANCEL);
      expect(got, `${lang} cancel line`).toBeDefined();
      expect(got).not.toContain('the portal did not offer');
    }
    // The line is either wholly in the language (its own longer key) or wholly English; never a
    // short key plus the English second sentence.
    const got = overlayWord(lang, KEEP_TRYING);
    if (got !== undefined) expect(got, `${lang} keep-trying line`).not.toContain('If it is urgent');
  });
});
