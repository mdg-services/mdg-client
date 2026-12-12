import { describe, expect, it } from 'vitest';

import { overlayWord } from '@dk/shared';
import { MORE_DEALER_LANGS } from '@dk/shared/types';

/**
 * The report kinds ask the word tables for a line by the template as it is written in the table ("MDG guideline
 * {GUIDELINE_REF}"). A reworded or mistyped template in a kind falls back to English without a sound, so each
 * template a kind names is listed here with the languages that have a line for it: a language must still have one,
 * and the line must carry the same holes.
 */
const TEMPLATES: Array<{ template: string; languages: string[] }> = [
  { template: 'MDG guideline {GUIDELINE_REF}', languages: [...MORE_DEALER_LANGS] },
  { template: 'IndianOil reference {ref}', languages: ['bn', 'gu', 'kn', 'ml', 'mr', 'pa', 'ta', 'te', 'ur'] },
  { template: 'Started {start}', languages: [...MORE_DEALER_LANGS] },
  { template: 'All clear {fmtClock}', languages: [...MORE_DEALER_LANGS] },
  // The unit words and day parts the paperwork helpers ask for (fmtDays, fmtNozzles, fmtPoints, fmtMinutes, fmtSeconds, fmtClock).
  ...['{n} day', '{n} days', '{n} nozzle', '{n} nozzles', '{n} point', '{n} points', '{n} min', '{n} s', 'morning {time}', 'afternoon {time}', 'evening {time}', 'night {time}'].map(
    (template) => ({ template, languages: [...MORE_DEALER_LANGS] }),
  ),
  { template: 'for {fmtNozzles} ({each} each)', languages: [...MORE_DEALER_LANGS] },
  { template: 'Subsidy claim filed {fmtRs}, {fmtNozzles}', languages: [...MORE_DEALER_LANGS] },
  // The sentences of the papers-running-out, calibration-claim and mock-drill screens (the nine table languages; Odia reads its own).
  ...[
    'for {nozzlesIncluded} of {nozzleCount} nozzles ({each} each)',
    '{fmtNum} rupees',
    'People present {present}.',
    'Head count short {short}.',
    'ran out {fmtDays} ago',
    'ends in {fmtDays}',
    '{name} of {vehicleReg} {when}.',
    'Until {fmtDay}',
    'and {more} more paper',
    'and {more} more papers',
    'and {moreCount} more',
  ].map((template) => ({ template, languages: ['bn', 'gu', 'kn', 'ml', 'mr', 'pa', 'ta', 'te', 'ur'] })),
];

const holesOf = (text: string): string[] => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!))].sort();

describe('the templates the report kinds ask for are keys in the word tables', () => {
  for (const { template, languages } of TEMPLATES) {
    it(`${template}: a line with the same holes in ${languages.join(', ')}`, () => {
      for (const lang of languages) {
        const line = overlayWord(lang as (typeof MORE_DEALER_LANGS)[number], template);
        expect(line, `${lang} has a line for "${template}"`).toBeDefined();
        expect(holesOf(line!), `${lang} line holes`).toEqual(holesOf(template));
      }
    });
  }
});
