/**
 * Odia (ଓଡ଼ିଆ) through the small view functions: dates spelled by hand with Latin digits, state
 * names, option labels, the Mock Drill glosses and the server's own words for a login box.
 * One place, so "does an Odia reader get Odia here?" is answered for all of them together.
 */
import { describe, expect, it } from 'vitest';

import { translate, type MessageKey } from '@/lib/i18n';

import { formatListTime } from './chat/conversationLabel';
import { monthHeading, shortDate, viewerWhen } from './chat/mediaFormat';
import { scenarioGloss, scenarioName } from './chat/MockDrill/mockDrillView';
import { dayLabel } from './chat/messageRuns';
import { portalSavedDate } from './chat/portalLoginView';
import { resetMessage } from './chat/wemmisLoginView';
import { formatWhen } from './logins/loginsView';
import {
  optionLabel,
  orderedOptions,
  pickWords,
  formatDay as formatDetailDay,
} from './outletDetails/outletDetailsView';
import {
  formatDateTimeIst,
  formatDay as formatPaymentDay,
  formatDayMonth,
  formatDueDate,
} from './payments/paymentView';
import { formatDay, stateLabel, stateOptions } from './setup/cardView';

const t = (key: MessageKey) => translate('or', key);
/** Monday 12 October 2026, 11:00 — the same fixed "now" the English tests use. */
const NOW = new Date(2026, 9, 12, 11, 0);
const NO_ODIA_DIGITS = /[୦-୯]/;

describe('chat dates', () => {
  it('the viewer line is "Today, …" in Odia words, and an older day is spelled in Odia', () => {
    const today = viewerWhen(new Date(2026, 9, 12, 8, 5).toISOString(), 'or', t, NOW);
    expect(today.startsWith(`${t('chat.today')}, `)).toBe(true);
    expect(viewerWhen(new Date(2026, 2, 5, 15, 40).toISOString(), 'or', t, NOW)).toMatch(
      /^5 ମାର୍ଚ୍ଚ, 3:40\sPM$/i,
    );
    expect(viewerWhen(new Date(2025, 11, 31, 23, 59).toISOString(), 'or', t, NOW)).toMatch(
      /^31 ଡିସେମ୍ବର 2025, 11:59\sPM$/i,
    );
  });

  it('month shelves and document dates read "ଅକ୍ଟୋବର 2025" and "12 ଅକ୍ଟୋବର 2025"', () => {
    const iso = new Date(2025, 9, 12, 9, 0).toISOString();
    expect(monthHeading(iso, 'or', t, NOW)).toBe('ଅକ୍ଟୋବର 2025');
    expect(shortDate(iso, 'or')).toBe('12 ଅକ୍ଟୋବର 2025');
  });

  it('a date chip names the weekday in Odia and the whole date beyond a week', () => {
    // Saturday 10 October 2026, two days before NOW.
    expect(dayLabel(new Date(2026, 9, 10, 9, 0).toISOString(), t, 'or', NOW)).toBe('ଶନିବାର');
    expect(dayLabel(new Date(2026, 8, 1, 9, 0).toISOString(), t, 'or', NOW)).toBe(
      '1 ସେପ୍ଟେମ୍ବର 2026',
    );
    expect(dayLabel(new Date(2026, 9, 11, 9, 0).toISOString(), t, 'or', NOW)).toBe(
      t('chat.yesterday'),
    );
  });

  it('the chat list shows the weekday in Odia, and the clock and dd/mm/yy as before', () => {
    expect(formatListTime(new Date(2026, 9, 9, 9, 0).toISOString(), 'or', t, NOW)).toBe('ଶୁକ୍ରବାର');
    expect(formatListTime(new Date(2026, 9, 12, 8, 5).toISOString(), 'or', t, NOW)).toBe('8:05 am');
    expect(formatListTime(new Date(2026, 8, 1, 9, 0).toISOString(), 'or', t, NOW)).toBe('01/09/26');
  });
});

describe('login and receipt dates', () => {
  it('a saved login says "23 ଅକ୍ଟୋବର", with the year only when it is not this year', () => {
    const iso = new Date(2026, 9, 3, 9, 0).toISOString();
    expect(portalSavedDate(iso, 'or', NOW)).toBe('3 ଅକ୍ଟୋବର');
    expect(portalSavedDate(new Date(2025, 9, 3, 9, 0).toISOString(), 'or', NOW)).toBe(
      '3 ଅକ୍ଟୋବର 2025',
    );
  });

  it('the login history line carries the year and the clock', () => {
    const text = formatWhen(new Date(2026, 10, 18, 15, 40).toISOString(), 'or');
    expect(text).toMatch(/^18 ନଭେମ୍ବର 2026, 3:40\sPM$/i);
    expect(text).not.toMatch(NO_ODIA_DIGITS);
  });

  it('a bill day and a receipt are Odia dates in India\'s calendar, in Latin digits', () => {
    expect(formatDueDate('or', '2026-11-05')).toBe('5 ନଭେମ୍ବର 2026');
    expect(formatDayMonth('or', '2026-11-24')).toBe('24 ନଭେମ୍ବର');
    // 20:00 UTC on the 5th is 01:30 on the 6th in India.
    expect(formatPaymentDay('or', '2026-11-05T20:00:00Z')).toBe('6 ନଭେମ୍ବର 2026');
    expect(formatDateTimeIst('or', '2026-11-05T09:50:00Z')).toMatch(
      /^5 ନଭେମ୍ବର 2026, 3:20\sPM$/i,
    );
    expect(formatDueDate('en', '2026-11-05')).toBe('5 Nov 2026');
  });

  it('the setup card names a due day in Odia, and the outlet form a saved date', () => {
    expect(formatDay('2026-11-02', 'or')).toBe('2 ନଭେମ୍ବର');
    expect(formatDay('2026-11-02', 'en')).toBe('2 November');
    expect(formatDetailDay('2026-11-05', 'or')).toBe('5 ନଭେମ୍ବର 2026');
    expect(formatDetailDay('2026-11-05', 'en')).toBe('5 Nov 2026');
  });
});

describe('state names', () => {
  it('an Odia reader sees the state in Odia with the English beside it, as a Hindi reader does', () => {
    expect(stateLabel('21', 'or')).toBe('ଓଡ଼ିଶା (Odisha)');
    expect(stateLabel('21', 'hi')).toBe('ओडिशा (Odisha)');
    expect(stateLabel('21', 'en')).toBe('Odisha');
    expect(stateLabel('21', 'hl')).toBe('Odisha');
    expect(stateLabel('00', 'or')).toBe('00');
  });

  it('the list holds every state once, in the Odia alphabet', () => {
    const or = stateOptions('or');
    expect(or).toHaveLength(stateOptions('en').length);
    expect(or.find((s) => s.code === '21')?.label).toBe('ଓଡ଼ିଶା (Odisha)');
    const odiaFirst = or.filter((s) => /^[ଅ-ହ]/.test(s.label));
    expect(odiaFirst.length).toBeGreaterThan(20);
    // Every Odia-lettered name is sorted among itself.
    const names = odiaFirst.map((s) => s.label);
    expect(names).toEqual([...names].sort(new Intl.Collator('or').compare));
  });
});

describe('the Pump details form', () => {
  const haryana = { value: '06', label: { hi: 'हरियाणा', en: 'Haryana', or: 'ହରିୟାଣା' } };
  const noOdia = { value: '07', label: { hi: 'दिल्ली', en: 'Delhi' } };

  it('reads each question\'s Odia words, and the English where the server sent none', () => {
    expect(pickWords({ hi: 'हाँ', en: 'Yes', or: 'ହଁ' }, 'or')).toBe('ହଁ');
    expect(pickWords({ hi: 'हाँ', en: 'Yes' }, 'or')).toBe('Yes');
    expect(pickWords({ hi: 'हाँ', en: 'Yes', or: 'ହଁ' }, 'hi')).toBe('हाँ');
    expect(pickWords({ hi: 'हाँ', en: 'Yes', or: 'ହଁ' }, 'hl')).toBe('Yes');
    expect(pickWords(undefined, 'or')).toBe('');
  });

  it('a state is "ହରିୟାଣା (Haryana)" to an Odia reader and stays "Haryana" without Odia words', () => {
    expect(optionLabel('state', haryana, 'or')).toBe('ହରିୟାଣା (Haryana)');
    expect(optionLabel('state', noOdia, 'or')).toBe('Delhi');
    expect(optionLabel('choice', { value: 'a', label: { hi: 'हाँ जी', en: 'Yes', or: 'ହଁ' } }, 'or')).toBe(
      'ହଁ',
    );
  });

  it('puts a state list in the Odia alphabet: Odia names first, an English-only name after them', () => {
    const rows = orderedOptions({ kind: 'state', options: [noOdia, haryana] }, 'or');
    expect(rows.map((r) => r.value)).toEqual(['06', '07']);
  });
});

describe('Mock Drill names', () => {
  const scenarios = [{ id: 'e1', label: 'Leak from flange, pipe or valve', common: true }];

  it('gives an Odia reader an Odia line under the portal\'s English name', () => {
    expect(scenarioGloss('e1', 'or')).toContain('ଲିକେଜ୍');
    expect(scenarioName('e1', 'x', scenarios, 'or')).toEqual({
      label: 'Leak from flange, pipe or valve',
      gloss: scenarioGloss('e1', 'or'),
    });
  });

  it('keeps the Hindi gloss for Hindi, and none for English and Hinglish', () => {
    expect(scenarioGloss('e1')).toBe(scenarioGloss('e1', 'hi'));
    expect(scenarioGloss('e1', 'hi')).toContain('रिसाव');
    expect(scenarioGloss('e1', 'en')).toBeNull();
    expect(scenarioGloss('e1', 'hl')).toBeNull();
  });

  it('has no gloss for a scenario the box cannot name with certainty', () => {
    expect(scenarioGloss('e14', 'or')).toBeNull();
    expect(scenarioGloss('e999', 'or')).toBeNull();
  });
});

describe('the eMaaptaul box\'s own words', () => {
  const message = { en: 'The site is slow.', hi: 'साइट धीमी है।', or: 'ସାଇଟ୍ ଧୀର ଅଛି।' };

  it('picks the owner\'s language, Odia included', () => {
    expect(resetMessage({ message }, 'or')).toBe('ସାଇଟ୍ ଧୀର ଅଛି।');
    expect(resetMessage({ message }, 'hi')).toBe('साइट धीमी है।');
    expect(resetMessage({ message }, 'en')).toBe('The site is slow.');
  });

  it('reads the English when the server sent no Odia', () => {
    expect(resetMessage({ message: { en: 'The site is slow.', hi: 'साइट धीमी है।' } }, 'or')).toBe(
      'The site is slow.',
    );
  });
});
