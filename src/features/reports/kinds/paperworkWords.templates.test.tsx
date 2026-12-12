import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Lang } from '@/store/lang';
import { registerWords, tpl } from '@dk/shared';
import type { CalibrationClaimData, MockDrillData, PaperExpiryData } from '@dk/shared/types';

import { words as bnReal } from '../../../../shared/src/words/bn';
import { words as orReal } from '../../../../shared/src/words/or';
import { words as taReal } from '../../../../shared/src/words/ta';

import { reportOf, signedPhoto } from './_paperwork.fixtures';
import { nozzleLine, view as claimView } from './calibration_claim';
import { view as drillView } from './mock_drill';
import { itemSentence, view as paperView } from './paper_expiry';

/**
 * The sentences on the papers-running-out, calibration-claim and mock-drill screens are asked from the word tables by
 * template, with plain values in the holes. A language reads a sentence in its own words only when EVERY piece of it has
 * words there (the template line, and each line a value was taken from); otherwise the whole sentence is the English.
 * Each test installs a small table of its own for one language (Bengali, or Odia) and puts the real one back afterwards.
 */
const REAL = { bn: bnReal, or: orReal, ta: taReal } as const;
const touched = new Set<keyof typeof REAL>();

/** Install exactly these lines for the language (nothing else), until the test ends. */
function only(lang: keyof typeof REAL, lines: Record<string, string>): void {
  touched.add(lang);
  registerWords(lang, lines);
}

afterEach(() => {
  cleanup();
  for (const lang of touched) registerWords(lang, REAL[lang]);
  touched.clear();
  vi.useRealTimers();
});

const BN = 'bn' as const;

// ── calibration claim ───────────────────────────────────────────────────────

const claim = (over: Partial<CalibrationClaimData> = {}): CalibrationClaimData => ({
  kind: 'calibration_claim',
  v: 1,
  financialYear: '2026-27',
  nozzleCount: 12,
  nozzlesIncluded: 10,
  totalAmount: 10500,
  amountPerNozzle: 1050,
  reference: '99120',
  filedAt: '2026-11-24T08:00:00.000Z',
  units: [{ serial: 'DU-101', make: null, nozzles: 4, included: true }],
  ...over,
});

function sheet(data: CalibrationClaimData, lang: Lang) {
  const Overlay = claimView.Overlay;
  return render(<Overlay data={data} report={reportOf('calibration_claim')} lang={lang} />);
}

describe('calibration claim: the sentences are asked by template', () => {
  it('"some nozzles left out" is one template with the two counts and the amount as plain values', () => {
    only(BN, { 'for {nozzlesIncluded} of {nozzleCount} nozzles ({each} each)': '{nozzleCount}-এর মধ্যে {nozzlesIncluded}, প্রতিটি {each}' });
    expect(nozzleLine(claim(), BN)).toBe('12-এর মধ্যে 10, প্রতিটি ₹1,050');
    // the figures are the ones the sentence always carried
    expect(nozzleLine(claim({ nozzlesIncluded: 0 }), BN)).toBe('12-এর মধ্যে 0, প্রতিটি ₹1,050');
  });

  it('a language with no line, or a line that dropped a hole, reads the English as before', () => {
    only(BN, {});
    expect(nozzleLine(claim(), BN)).toBe('for 10 of 12 nozzles (₹1,050 each)');
    only(BN, { 'for {nozzlesIncluded} of {nozzleCount} nozzles ({each} each)': '{nozzlesIncluded} টি, প্রতিটি {each}' });
    expect(nozzleLine(claim(), BN)).toBe('for 10 of 12 nozzles (₹1,050 each)');
  });

  it('the amount a screen reader speaks keeps its Indian grouping inside the language\'s own line', () => {
    only(BN, { '{fmtNum} rupees': '{fmtNum} টাকা' });
    const { container } = sheet(claim({ totalAmount: 126000 }), BN);
    expect(container.querySelector('p.sr-only')!.textContent).toBe('1,26,000 টাকা');
  });

  it('the reference line is the sentence the share text carries, with the number bold and selectable where the words put it', () => {
    only(BN, { 'IndianOil reference {ref}': 'IndianOil রেফারেন্স {ref}' });
    const { container } = sheet(claim(), BN);
    const span = container.querySelector('span.select-all')!;
    expect(span.textContent).toBe('99120');
    expect(span.className).toContain('font-semibold');
    expect(span.parentElement!.textContent).toBe('IndianOil রেফারেন্স 99120');
    expect(claimView.share(claim(), BN).split('\n').at(-1)).toBe('IndianOil রেফারেন্স 99120');
  });

  it('a language that puts the number in the middle of its line still gets the number in the span, and the words around it', () => {
    only(BN, { 'IndianOil reference {ref}': 'আগে {ref} পরে' });
    const { container } = sheet(claim({ reference: '10234567' }), BN);
    const span = container.querySelector('span.select-all')!;
    expect(span.textContent).toBe('10234567');
    expect(span.parentElement!.textContent).toBe('আগে 10234567 পরে');
    expect(span.previousSibling!.textContent).toBe('আগে ');
    expect(span.nextSibling!.textContent).toBe(' পরে');
  });

  it('a language with no line for the reference reads the English, number selectable', () => {
    only(BN, {});
    const { container } = sheet(claim(), BN);
    expect(container.querySelector('span.select-all')!.parentElement!.textContent).toBe('IndianOil reference 99120');
  });
});

// ── papers running out ──────────────────────────────────────────────────────

const paper = (items: PaperExpiryData['items'], over: Partial<PaperExpiryData> = {}): PaperExpiryData => ({
  kind: 'paper_expiry',
  v: 1,
  scope: 'tanker',
  allLapsed: false,
  items,
  moreCount: 0,
  sentOn: '2026-11-24',
  ...over,
});

const PERMIT = { vehicleReg: 'BR01GA1234', docType: 'road-permit', docLabel: 'Road Permit' };
const permit = (daysLeft: number) => ({ ...PERMIT, daysLeft });
const noPlate = (daysLeft: number) => ({ docType: 'road-permit', docLabel: 'Road Permit', daysLeft });

/** Every line a Bengali reader needs for "Road permit of BR01GA1234 ends in 3 days." and its lapsed form. */
const BN_PIECES: Record<string, string> = {
  'Road permit': 'রোড পারমিট',
  '{n} day': '{n} দিন',
  '{n} days': '{n} দিন',
  'ends in {fmtDays}': '{fmtDays} পরে শেষ',
  'ran out {fmtDays} ago': '{fmtDays} আগে শেষ হয়েছে',
  '{name} of {vehicleReg} {when}.': '{vehicleReg} এর {name} {when}।',
};

describe('papers running out: the sentence about one paper', () => {
  it('is read in a language that has the sentence, the paper\'s name and the tail, with the plate and the figures copied as they are', () => {
    only(BN, BN_PIECES);
    expect(itemSentence(permit(3), BN)).toBe('BR01GA1234 এর রোড পারমিট 3 দিন পরে শেষ।');
    expect(itemSentence(permit(1), BN)).toBe('BR01GA1234 এর রোড পারমিট 1 দিন পরে শেষ।');
    expect(itemSentence(permit(-2), BN)).toBe('BR01GA1234 এর রোড পারমিট 2 দিন আগে শেষ হয়েছে।');
  });

  it('has its own shape for a paper with no vehicle: it has no words of its own, so it is read from the name, the days and the tail alone', () => {
    only(BN, BN_PIECES);
    expect(itemSentence(noPlate(3), BN)).toBe('রোড পারমিট 3 দিন পরে শেষ.');
    // a line for the plate shape is not needed for it, and a missing piece still leaves the whole sentence English
    const { 'ends in {fmtDays}': _tail, ...withoutTail } = BN_PIECES;
    only(BN, withoutTail);
    expect(itemSentence(noPlate(3), BN)).toBe('Road permit ends in 3 days.');
    const { 'Road permit': _name, ...withoutName } = BN_PIECES;
    only(BN, withoutName);
    expect(itemSentence(noPlate(3), BN)).toBe('Road permit ends in 3 days.');
  });

  it('is the whole English sentence when any one piece is missing', () => {
    const { 'Road permit': _name, ...withoutName } = BN_PIECES;
    only(BN, withoutName);
    expect(itemSentence(permit(3), BN)).toBe('Road permit of BR01GA1234 ends in 3 days.');
    const { 'ends in {fmtDays}': _tail, ...withoutTail } = BN_PIECES;
    only(BN, withoutTail);
    expect(itemSentence(permit(3), BN)).toBe('Road permit of BR01GA1234 ends in 3 days.');
    expect(itemSentence(permit(-2), BN)).toBe('BR01GA1234 এর রোড পারমিট 2 দিন আগে শেষ হয়েছে।');
    const { '{n} days': _days, ...withoutDays } = BN_PIECES;
    only(BN, withoutDays);
    expect(itemSentence(permit(3), BN)).toBe('Road permit of BR01GA1234 ends in 3 days.');
    // a lapsed paper needs the days line too, not only its own tail line
    expect(itemSentence(permit(-2), BN)).toBe('Road permit of BR01GA1234 ran out 2 days ago.');
    const { '{name} of {vehicleReg} {when}.': _sentence, ...withoutSentence } = BN_PIECES;
    only(BN, withoutSentence);
    expect(itemSentence(permit(3), BN)).toBe('Road permit of BR01GA1234 ends in 3 days.');
  });

  it('is the English for "ends today" until the language has that line too, then it is read', () => {
    only(BN, BN_PIECES);
    expect(itemSentence(permit(0), BN)).toBe('Road permit of BR01GA1234 ends today.');
    only(BN, { ...BN_PIECES, 'ends today': 'আজ শেষ' });
    expect(itemSentence(permit(0), BN)).toBe('BR01GA1234 এর রোড পারমিট আজ শেষ।');
  });

  it('a paper only the portal names is the English everywhere but Hindi and Hinglish, whatever else the table holds', () => {
    only(BN, BN_PIECES);
    const mystery = { ...PERMIT, docType: 'fire-noc', docLabel: 'Fire NOC', daysLeft: 3 };
    expect(itemSentence(mystery, BN)).toBe('Fire NOC of BR01GA1234 ends in 3 days.');
    expect(itemSentence(mystery, 'hi')).toBe('BR01GA1234 का Fire NOC 3 दिन में खत्म होगा।');
  });

  it('Odia keeps reading its own paper name inside the English sentence until its table has the pieces and the sentence', () => {
    only('or', { 'Road permit': 'ରୋଡ୍ ପରମିଟ୍' });
    expect(itemSentence(permit(3), 'or')).toBe('ରୋଡ୍ ପରମିଟ୍ of BR01GA1234 ends in 3 days.');
    only('or', {
      'Road permit': 'ରୋଡ୍ ପରମିଟ୍',
      '{n} days': '{n} ଦିନ',
      'ends in {fmtDays}': '{fmtDays} ପରେ ଶେଷ',
      '{name} of {vehicleReg} {when}.': '{vehicleReg} ର {name} {when}।',
    });
    expect(itemSentence(permit(3), 'or')).toBe('BR01GA1234 ର ରୋଡ୍ ପରମିଟ୍ 3 ଦିନ ପରେ ଶେଷ।');
  });

  it('Odia keeps reading its own table line for the tail ("ends today") beside the English sentence, as it always did', () => {
    only('or', { 'Road permit': 'ରୋଡ୍ ପରମିଟ୍', 'ends today': 'ଆଜି ଶେଷ' });
    expect(itemSentence(permit(0), 'or')).toBe('ରୋଡ୍ ପରମିଟ୍ of BR01GA1234 ଆଜି ଶେଷ.');
    expect(itemSentence(noPlate(0), 'or')).toBe('ରୋଡ୍ ପରମିଟ୍ ଆଜି ଶେଷ.');
  });

  it('the "(+N more)" count is in the language only when the sentence beside it is', () => {
    const data = paper([permit(3), { ...permit(5), vehicleReg: 'BR02GA5678' }]);
    only(BN, { ...BN_PIECES, '+{more} more': '+{more}টি আরও' });
    expect(paperView.headline(data, BN)).toBe('BR01GA1234 এর রোড পারমিট 3 দিন পরে শেষ (+1টি আরও)');
    // the sentence has no words for it: the English sentence, and the English count beside it
    const { '{name} of {vehicleReg} {when}.': _sentence, ...withoutSentence } = BN_PIECES;
    only(BN, { ...withoutSentence, '+{more} more': '+{more}টি আরও' });
    expect(paperView.headline(data, BN)).toBe('Road permit of BR01GA1234 ends in 3 days (+1 more)');
  });

  it('the lead, the headline and the alert all read the same sentence', () => {
    only(BN, BN_PIECES);
    const data = paper([permit(3)]);
    expect(paperView.headline(data, BN)).toBe('BR01GA1234 এর রোড পারমিট 3 দিন পরে শেষ');
    const Overlay = paperView.Overlay;
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-24T06:00:00.000Z'));
    const { container } = render(<Overlay data={data} report={reportOf('paper_expiry')} lang={BN} />);
    expect(container.querySelector('p')!.textContent).toBe('BR01GA1234 এর রোড পারমিট 3 দিন পরে শেষ।');
  });
});

describe('papers running out: the tail beside a name in an alert, a share line and a spoken line', () => {
  it('is in the language when the name is, and its line (with the days written in the language) exists', () => {
    only(BN, BN_PIECES);
    expect(paperView.alert(paper([permit(-2)]), BN)?.headline).toBe('BR01GA1234: রোড পারমিট 2 দিন আগে শেষ হয়েছে');
    expect(paperView.share(paper([permit(3)]), BN).split('\n')[1]).toBe('BR01GA1234 · রোড পারমিট: 3 দিন পরে শেষ');
  });

  it('stays English when the language has no day word for it (never half and half)', () => {
    const { '{n} days': _days, ...withoutDays } = BN_PIECES;
    only(BN, withoutDays);
    expect(paperView.share(paper([permit(3)]), BN).split('\n')[1]).toBe('BR01GA1234 · রোড পারমিট: ends in 3 days');
  });

  it('stays English beside a paper only the portal names, or beside a name the language has no word for', () => {
    only(BN, BN_PIECES);
    const mystery = { ...PERMIT, docType: 'fire-noc', docLabel: 'Fire NOC', daysLeft: 3 };
    expect(paperView.alert(paper([mystery]), BN)?.headline).toBe('BR01GA1234: Fire NOC ends in 3 days');
    const { 'Road permit': _name, ...withoutName } = BN_PIECES;
    only(BN, withoutName);
    expect(paperView.alert(paper([permit(3)]), BN)?.headline).toBe('BR01GA1234: Road permit ends in 3 days');
  });

  it('the share line keeps the English tail beside a paper only the portal names, and a name the language has no word for', () => {
    only(BN, BN_PIECES);
    const mystery = { ...PERMIT, docType: 'fire-noc', docLabel: 'Fire NOC', daysLeft: 3 };
    expect(paperView.share(paper([mystery]), BN).split('\n')[1]).toBe('BR01GA1234 · Fire NOC: ends in 3 days');
    const { 'Road permit': _name, ...withoutName } = BN_PIECES;
    only(BN, withoutName);
    expect(paperView.share(paper([permit(3)]), BN).split('\n')[1]).toBe('BR01GA1234 · Road permit: ends in 3 days');
  });

  it('the tables as written: every language holds both tails now, so each reads them beside its own paper name', () => {
    const lapsed = paper([permit(-2)]);
    const ending = paper([permit(3)]);
    const days = (lang: 'bn' | 'ta' | 'mr' | 'kn', n: number) => tpl(lang, n === 1 ? '{n} day' : '{n} days', { n });
    for (const lang of ['bn', 'mr', 'kn', 'ta'] as const) {
      expect(paperView.alert(lapsed, lang)?.headline).toBe(`BR01GA1234: ${tpl(lang, 'Road permit', [])} ${tpl(lang, 'ran out {fmtDays} ago', { fmtDays: days(lang, 2) })}`);
      expect(paperView.alert(ending, lang)?.headline).toBe(`BR01GA1234: ${tpl(lang, 'Road permit', [])} ${tpl(lang, 'ends in {fmtDays}', { fmtDays: days(lang, 3) })}`);
    }
    // a paper only the portal names still reads the English tail beside it, in every language
    const mystery = { ...PERMIT, docType: 'fire-noc', docLabel: 'Fire NOC', daysLeft: 3 };
    for (const lang of ['bn', 'mr', 'kn', 'ta'] as const) {
      expect(paperView.alert(paper([mystery]), lang)?.headline).toBe('BR01GA1234: Fire NOC ends in 3 days');
    }
  });
});

describe('papers running out: the small lines', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-24T06:00:00.000Z'));
  });

  function leaves(data: PaperExpiryData, lang: Lang): string[] {
    const Overlay = paperView.Overlay;
    const { container } = render(<Overlay data={data} report={reportOf('paper_expiry')} lang={lang} />);
    return Array.from(container.querySelectorAll('li[data-status]')).map((li) => li.textContent ?? '');
  }

  it('"Until {fmtDay}" is a template with the date in the reader\'s own month name', () => {
    only(BN, { 'Until {fmtDay}': '{fmtDay} পর্যন্ত' });
    const [leaf] = leaves(paper([{ ...permit(3), validUntil: '2026-11-27' }]), BN);
    expect(leaf).toMatch(/27 \S+ পর্যন্ত$/u);
    expect(leaf).not.toContain('Nov');
    only(BN, {});
    expect(leaves(paper([{ ...permit(3), validUntil: '2026-11-27' }]), BN)[0]).toMatch(/Until 27 Nov$/);
  });

  it('"and 3 more papers" is one line for one paper and one for several, no noun handed in', () => {
    only(BN, { 'and {more} more paper': 'আরও {more}টি কাগজ', 'and {more} more papers': 'আরও {more}টি কাগজ (একাধিক)' });
    const many = Array.from({ length: 8 }, (_, i) => ({ ...permit(3 + i), vehicleReg: `BR0${i}XX000${i}` }));
    const Overlay = paperView.Overlay;
    const one = render(<Overlay data={paper(many, { moreCount: 1 })} report={reportOf('paper_expiry')} lang={BN} />);
    expect(one.getByText('আরও 1টি কাগজ')).toBeInTheDocument();
    one.unmount();
    const several = render(<Overlay data={paper(many, { moreCount: 3 })} report={reportOf('paper_expiry')} lang={BN} />);
    expect(several.getByText('আরও 3টি কাগজ (একাধিক)')).toBeInTheDocument();
    several.unmount();
    only(BN, { 'and {more} more paper': 'আরও {more}টি কাগজ' });
    const missing = render(<Overlay data={paper(many, { moreCount: 3 })} report={reportOf('paper_expiry')} lang={BN} />);
    expect(missing.getByText('and 3 more papers')).toBeInTheDocument();
  });

  it('the last line of the share text is "and {moreCount} more"', () => {
    only(BN, { 'and {moreCount} more': 'আরও {moreCount}টি' });
    expect(paperView.share(paper([permit(3)], { moreCount: 4 }), BN).split('\n').at(-1)).toBe('আরও 4টি');
    only(BN, {});
    expect(paperView.share(paper([permit(3)], { moreCount: 4 }), BN).split('\n').at(-1)).toBe('and 4 more');
  });
});

// ── mock drill ──────────────────────────────────────────────────────────────

const drill = (over: Partial<MockDrillData> = {}): MockDrillData => ({
  kind: 'mock_drill',
  v: 1,
  outletCode: '1E',
  stage: 'filed',
  submissionId: 's1',
  mode: 'new',
  scenario: { id: 'sc1', family: 'fire', label: 'Fire at the dispensing area' },
  drillDay: '2026-11-22',
  startTime: '11:00',
  durationMinutes: 30,
  allClear: '2026-11-22 11:30',
  level: '1',
  personsPresent: 14,
  headCountShort: 2,
  response: [],
  photos: [],
  filedAt: '2026-11-23T08:00:00.000Z',
  portalState: 'pending_approval',
  ...over,
});

function peopleLine(data: MockDrillData, lang: Lang): string {
  const Overlay = drillView.Overlay;
  const { container, unmount } = render(<Overlay data={data} report={reportOf('mock_drill', [signedPhoto('k/p1.jpg', 'https://signed/1')])} lang={lang} />);
  const text = Array.from(container.querySelectorAll('p'))
    .map((p) => p.textContent ?? '')
    .find((t) => /^(People present|BN)/.test(t));
  unmount();
  return text ?? '';
}

describe('mock drill: the people line is two sentences of their own', () => {
  const PRESENT = { 'People present {present}.': 'BN উপস্থিত {present}।' };
  const SHORT = { 'Head count short {short}.': 'BN কম {short}।' };

  it('reads both in a language that has both, joined by one space', () => {
    only(BN, { ...PRESENT, ...SHORT });
    expect(peopleLine(drill(), BN)).toBe('BN উপস্থিত 14। BN কম 2।');
    expect(peopleLine(drill({ headCountShort: 0 }), BN)).toBe('BN উপস্থিত 14। BN কম 0।');
  });

  it('is the whole English pair when either sentence has no line', () => {
    only(BN, PRESENT);
    expect(peopleLine(drill(), BN)).toBe('People present 14. Head count short 2.');
    only(BN, SHORT);
    expect(peopleLine(drill(), BN)).toBe('People present 14. Head count short 2.');
  });

  it('needs only the first sentence when no head count was recorded', () => {
    only(BN, PRESENT);
    expect(peopleLine(drill({ headCountShort: undefined }), BN)).toBe('BN উপস্থিত 14।');
    only(BN, {});
    expect(peopleLine(drill({ headCountShort: undefined }), BN)).toBe('People present 14.');
  });

  it('the share text keeps its plain lines: one line in a language beside English ones would be a mix, so it moves with the whole share', () => {
    only(BN, { 'People present {personsPresent}': 'BN উপস্থিত {personsPresent}' });
    expect(drillView.share(drill(), BN).split('\n').at(-1)).toBe('People present 14');
  });
});
