import { describe, expect, it } from 'vitest';

import { ApiError } from '@/lib/api';
import { messages, translate, type MessageKey } from '@/lib/i18n';
import { REFUSAL_RULES, refusalLine, refusalOf } from '@/lib/refusals';

const errKeys = (Object.keys(messages) as MessageKey[]).filter((k) => k.startsWith('err.'));

describe('refusal words', () => {
  it('every err.* key has a rule that recognises it (no key nobody can reach)', () => {
    const ruled = new Set(REFUSAL_RULES.map((r) => r.key));
    expect(errKeys.filter((k) => !ruled.has(k))).toEqual([]);
  });

  it('an English dealer reads the server’s own sentence, word for word', () => {
    for (const rule of REFUSAL_RULES) {
      if (rule.match || rule.exact) continue;
      const english = messages[rule.key].en;
      expect(refusalOf(english)?.key).toBe(rule.key);
    }
  });

  it('a sentence with values gives them back and says the same line in English', () => {
    const cases: Array<[string, MessageKey, Record<string, string>]> = [
      ['Petrol: give the litres sold from the 1st to the 4th, as a number from 0 to 1,20,000.', 'err.dsrLitres', { fuel: 'Petrol', days: '4', max: '1,20,000' }],
      ['Send both photos of the drill first (2 are needed).', 'err.mdBothPhotos', { n: '2' }],
      ['"Number of nozzles" — the number cannot be more than 40.', 'err.odTooBig', { name: 'Number of nozzles', max: '40' }],
      ['"Licence date" — pick a real date.', 'err.odDate', { name: 'Licence date' }],
      ["The OTP date of event 8812 could not be read from the portal, so the calibration date is unknown. MDG's team will look at it.", 'err.duUndated', { id: '8812' }],
    ];
    for (const [sentence, key, vars] of cases) {
      const hit = refusalOf(sentence);
      expect(hit?.key).toBe(key);
      expect(hit?.vars).toEqual(vars);
      expect(translate('en', key, vars)).toBe(sentence);
    }
  });

  it('matches through curly quotes and extra spaces', () => {
    expect(refusalOf('It is being filed on IndianOil\'s portal  right now. Wait a minute.')?.key).toBe('err.mdFiling');
  });

  it('knows the older declarations sentences too, with the box’s own lines', () => {
    expect(refusalOf('MDG is not waiting for washroom photos from this outlet right now.')?.key).toBe('chat.declNotWanted');
    expect(refusalOf('We are not waiting for washroom photos from this outlet right now.')?.key).toBe('chat.declNotWanted');
  });

  it('says an unknown sentence as nothing, so the caller shows it as sent', () => {
    expect(refusalOf('Some new refusal nobody mapped yet.')).toBeNull();
    expect(refusalLine(new ApiError(400, 'BAD_REQUEST', 'Some new refusal nobody mapped yet.'), (k) => k)).toBeNull();
    expect(refusalLine(new Error('x'), (k) => k)).toBeNull();
  });

  it('reads in the reader’s language', () => {
    const err = new ApiError(409, 'CONFLICT', 'That report just changed. Try again.');
    const t = (lang: 'en' | 'hi' | 'hl') => (key: MessageKey, vars?: Record<string, string | number>) =>
      translate(lang, key, vars);
    expect(refusalLine(err, t('en'))).toBe('That report just changed. Try again.');
    expect(refusalLine(err, t('hi'))).toMatch(/[ऀ-ॿ]/);
    expect(refusalLine(err, t('hl'))).toMatch(/^Yeh report abhi badal gayi hai/);
  });

  it('puts the reader’s own word for a captured value in the line', () => {
    const err = new ApiError(400, 'OUTLET_DETAIL_INVALID', '"Licence date" — pick a real date.');
    const line = refusalLine(err, (k, v) => translate('hl', k, v), (name, raw) => (name === 'name' ? 'Licence ki tareekh' : raw));
    expect(line).toBe('"Licence ki tareekh" — sahi tareekh chuniye.');
  });
});
