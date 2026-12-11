import { describe, expect, it } from 'vitest';

import { dirFor, figureDir, rtlReady, stripIsolates, textDirOf } from './textDir';

describe('textDirOf: the majority of the letters decides, not the first one', () => {
  it('reads Urdu lines that start with a Latin word as right to left', () => {
    for (const line of [
      'MDG ٹیم آپ کو کال کرے گی۔',
      'WhatsApp پر کوڈ بھیجا جا رہا ہے…',
      'SAP کوڈ',
      'Type A یا Type B منتخب کریں',
    ]) {
      expect(textDirOf(line), line).toBe('rtl');
    }
  });

  it('sets links, codes and numbers aside: Urdu lines with a link or codes stay right to left', () => {
    for (const line of [
      'ادائیگی کا لنک:\nhttps://rzp.io/l/abc123',
      'بل ادا کریں: https://pay.mdgservices.in/p/AbCdEf',
      'آج کی سیل: HSD 4,500 L، MS 3,200 L، XP95 400 L',
      'فلیٹ کارڈ (XTRAPOWER)',
      'ای میل ravi@example.com پر بھیجیں',
    ]) {
      expect(textDirOf(line), line).toBe('rtl');
    }
  });

  it('keeps really Latin text, even with one Urdu word, left to right', () => {
    expect(textDirOf('Please send the photo of the forecourt today سیل')).toBe('ltr');
    expect(textDirOf('Your bill is ready: https://pay.mdgservices.in/p/AbCdEf')).toBe('ltr');
  });

  it('reads a pure Urdu line as right to left and a really English one as left to right', () => {
    expect(textDirOf('براہ کرم فوٹو بھیجیں۔')).toBe('rtl');
    expect(textDirOf('۶ کام باقی ہیں')).toBe('rtl');
    expect(textDirOf('Please send the photo of the forecourt.')).toBe('ltr');
    expect(textDirOf('6 to do today')).toBe('ltr');
  });

  it('has no opinion about text with no letter, or letters of another script', () => {
    expect(textDirOf('12:30')).toBeUndefined();
    expect(textDirOf('4,500 123')).toBeUndefined();
    expect(textDirOf('👍')).toBeUndefined();
    expect(textDirOf('')).toBeUndefined();
    expect(textDirOf(undefined)).toBeUndefined();
    expect(textDirOf('कृपया फ़ोटो भेजिए')).toBeUndefined();
  });
});

describe('dirFor: only an Urdu page, and only for really Latin text', () => {
  it('draws no attribute on any other page, whatever the text says', () => {
    expect(dirFor(false, 'Please send the photo.')).toBeUndefined();
    expect(dirFor(false, 'براہ کرم')).toBeUndefined();
  });
  it('on an Urdu page sets left to right for English and leaves Urdu to the page', () => {
    expect(dirFor(true, 'Please send the photo.')).toBe('ltr');
    expect(dirFor(true, '6:45 pm')).toBe('ltr'); // a clock in an Urdu row keeps its own order
    expect(dirFor(true, 'MDG ٹیم آپ کو کال کرے گی۔')).toBeUndefined();
    expect(dirFor(true, 'براہ کرم فوٹو بھیجیں۔')).toBeUndefined();
  });
});

describe('figureDir: a figure keeps its sign and unit in order on an Urdu page', () => {
  it('draws no attribute on any other page', () => {
    expect(figureDir(false, '−520 L')).toBeUndefined();
    expect(figureDir(false, '+6%')).toBeUndefined();
  });
  it('sets a figure with no Urdu letter left to right, even one with no letter at all', () => {
    expect(figureDir(true, '−520 L')).toBe('ltr');
    expect(figureDir(true, '+6%')).toBe('ltr');
    expect(figureDir(true, '10,430 L')).toBe('ltr');
    expect(figureDir(true, '12 / 12')).toBe('ltr');
  });
  it('leaves Urdu words, and figures written with them, to the page', () => {
    expect(figureDir(true, '14 دن')).toBeUndefined();
    expect(figureDir(true, 'کم')).toBeUndefined();
    expect(figureDir(true, undefined)).toBeUndefined();
  });
});

describe('rtlReady: an Urdu line keeps every figure and every English line in its own order', () => {
  const L = '⁦';
  const P = '⁩';
  it('isolates figures with their sign, unit or am/pm, inside an Urdu sentence', () => {
    expect(rtlReady('24 نومبر, 3:16 pm کے مطابق')).toBe(`${L}24${P} نومبر, ${L}3:16 pm${P} کے مطابق`);
    expect(rtlReady('ڈیزل −520 L (کم)')).toBe(`ڈیزل ${L}−520 L${P} (کم)`);
    expect(rtlReady('₹12.75 L باقی')).toBe(`${L}₹12.75 L${P} باقی`);
    expect(rtlReady('ڈیزل +6%')).toBe(`ڈیزل ${L}+6%${P}`);
    expect(rtlReady('ہو گیا 8–6 am')).toBe(`ہو گیا ${L}8–6 am${P}`);
    expect(rtlReady('1,25,000 روپے')).toBe(`${L}1,25,000${P} روپے`);
  });
  it('keeps a time with PM or Am in capitals together with its figure, like pm', () => {
    expect(rtlReady('ہو گیا 3:16 PM')).toBe(`ہو گیا ${L}3:16 PM${P}`);
    expect(rtlReady('ہو گیا 8–6 Am')).toBe(`ہو گیا ${L}8–6 Am${P}`);
    // A word that only starts with them is not a unit.
    expect(rtlReady('ہو گیا 5 AMBER')).toBe(`ہو گیا ${L}5${P} AMBER`);
  });
  it('leaves codes alone: their digits are not a figure', () => {
    expect(rtlReady('ٹینکر BR01GA1234 اور پمپ 904S')).toBe('ٹینکر BR01GA1234 اور پمپ 904S');
  });
  it('leaves a code with a hyphen or slash whole, inside an Urdu sentence: E-04, T-2, TT-2026-11, 12E/04', () => {
    for (const line of ['ٹینک T-2 میں پانی', 'پمپ P-3 بند ہے', 'کوڈ 12E/04 ہے', 'انوائس TT-2026-11 ملا', 'الرٹ E-04 آیا', 'کوڈ (E-04), دیکھیں']) {
      expect(rtlReady(line)).toBe(line);
    }
  });
  it('still isolates the figures around such a code', () => {
    expect(rtlReady('ٹینک T-2 میں 520 L پانی')).toBe(`ٹینک T-2 میں ${L}520 L${P} پانی`);
    expect(rtlReady('E-04 کے 3:16 pm پر')).toBe(`E-04 کے ${L}3:16 pm${P} پر`);
  });
  it('sets a 22-OCT-26 date whole as one run, so it does not read OCT-26-22', () => {
    expect(rtlReady('میعاد 22-OCT-26 تک')).toBe(`میعاد ${L}22-OCT-26${P} تک`);
    expect(rtlReady('میعاد 1-Nov-2026 تک')).toBe(`میعاد ${L}1-Nov-2026${P} تک`);
    // A numeric date is still one figure, as before.
    expect(rtlReady('میعاد 25/11/2026 تک')).toBe(`میعاد ${L}25/11/2026${P} تک`);
  });
  it('wraps a line that is still English whole, with its figures', () => {
    expect(rtlReady('We submitted this to IndianOil. Nothing to do.')).toBe(`${L}We submitted this to IndianOil. Nothing to do.${P}`);
    expect(rtlReady('4 nozzles')).toBe(`${L}${L}4${P} nozzles${P}`);
  });
  it('changes nothing in a line with no figure and no English', () => {
    expect(rtlReady('سب ٹھیک ہے')).toBe('سب ٹھیک ہے');
    expect(rtlReady('')).toBe('');
  });
});

describe('stripIsolates: the text a reader gets outside the app', () => {
  it('takes every mark rtlReady puts in back out, whatever the line', () => {
    for (const line of ['24 نومبر, 3:16 pm کے مطابق', 'ڈیزل −520 L (کم)', 'We submitted this to IndianOil. Nothing to do.', '4 nozzles', 'میعاد 22-OCT-26 تک', 'ٹینک T-2 میں پانی']) {
      expect(stripIsolates(rtlReady(line))).toBe(line);
    }
  });
  it('leaves a text with no mark as it is', () => {
    expect(stripIsolates('Diesel 412 L short')).toBe('Diesel 412 L short');
    expect(stripIsolates('')).toBe('');
  });
});
