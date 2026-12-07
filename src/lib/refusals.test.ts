import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { ApiError } from '@/lib/api';
import { declarationsErrorText } from '@/features/chat/Declarations/declarationsView';
import { messages, translate, type MessageKey } from '@/lib/i18n';
import { hl } from '@/lib/i18n.hl';
import { useLangStore } from '@/store/lang';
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

/** The decl-box lines use the box's own English: they are skipped for English readers (see below). */
const BOX_OWN_KEYS = new Set<string>(['chat.declNotWanted', 'chat.declAlreadySent', 'chat.declFailed', 'chat.declSendBoth', 'chat.declSayFresh', 'chat.declOff', 'chat.declChanged', 'chat.declBadType']);

describe('an English dealer reads exactly what the server sent, byte for byte', () => {
  const BACKEND = join(process.cwd(), '..', 'mdg-backend', 'src');
  const DIRS = ['services/maintenanceComplaints', 'services/workPermits', 'services/mockDrill', 'services/duOtpAck', 'services/declarations', 'services/outletDetails', 'services/dsr-report/monthTotal.ts', 'routes/v1'];

  function files(path: string, out: string[] = []): string[] {
    if (!existsSync(path)) return out;
    for (const entry of path.endsWith('.ts') ? [] : readdirSync(path, { withFileTypes: true })) {
      const full = join(path, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== '__testing__') files(full, out);
      } else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts')) out.push(full);
    }
    if (path.endsWith('.ts')) out.push(path);
    return out;
  }

  it.skipIf(!existsSync(BACKEND))('every sentence in the server code that has a rule comes back the same in English', () => {
    const changed: string[] = [];
    let checked = 0;
    for (const file of DIRS.flatMap((d) => files(join(BACKEND, d)))) {
      const source = readFileSync(file, 'utf8');
      const re = /(?:AppError\.\w+|new AppError\(\d+,\s*'[A-Z_]+',|\binvalid\(|reason:)\s*\(?\s*(["'`])((?:\\.|(?!\1).)*)\1/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(source))) {
        const sentence = m[2]!.replace(/\\'/g, "'");
        if (sentence.includes('${')) continue;
        const hit = refusalOf(sentence);
        if (!hit || BOX_OWN_KEYS.has(hit.key)) continue;
        checked += 1;
        const english = translate('en', hit.key, hit.vars);
        if (english !== sentence) changed.push(`${JSON.stringify(sentence)} -> ${JSON.stringify(english)}`);
      }
    }
    expect(checked).toBeGreaterThan(40);
    expect(changed).toEqual([]);
  });

  it('the declarations box shows English readers what it always showed them', () => {
    const t = (key: MessageKey, vars?: Record<string, string | number>) => translate('en', key, vars);
    // Every declarations rule is skipped for English readers; the box's older list and generic line follow.
    useLangStore.setState({ lang: 'en', explicit: true });
    try {
      for (const rule of REFUSAL_RULES) {
        const sample = rule.exact?.[0] ?? (rule.match ? null : messages[rule.key].en);
        if (!sample) continue;
        expect(refusalLine(new ApiError(400, 'BAD_REQUEST', sample), t, undefined, { exceptEnglish: true })).toBeNull();
      }
      expect(declarationsErrorText(new ApiError(400, 'BAD_REQUEST', 'We are not waiting for washroom photos from this outlet right now.'), t, 'answer')).toBe(t('chat.portalSaveFailed'));
      expect(declarationsErrorText(new ApiError(409, 'CONFLICT', 'Some new sentence.'), t, 'answer')).toBe(t('chat.declChanged'));
      expect(declarationsErrorText(new ApiError(409, 'CONFLICT', 'That just changed. Try again.'), t, 'answer')).toBe(t('chat.declChanged'));
      expect(declarationsErrorText(new ApiError(403, 'FORBIDDEN', 'Forbidden'), t, 'answer')).toBe(t('chat.portalSaveFailed'));
    } finally {
      useLangStore.setState({ lang: 'en', explicit: false });
    }
  });

  it('keeps the bare technical refusals unmapped: they are shown as sent, in every language', () => {
    for (const sentence of ['Forbidden', 'User has no dealerId', 'Outlet not found', 'Mock drill report not found', 'x is not a fuel this box asks about.']) {
      expect(refusalOf(sentence), sentence).toBeNull();
    }
  });
});

describe('a button named inside a refusal is the live name of that button, in each language', () => {
  const BUTTONS: Record<string, MessageKey> = {
    'Do it for me': 'chat.duOtpStart',
    'A new kind of drill': 'chat.mockDrillNew',
    'Use the same photos': 'chat.declReuse',
  };
  const languages = ['en', 'hi', 'hl'] as const;

  it('every quoted name is a real button label', () => {
    for (const key of errKeys) {
      for (const lang of languages) {
        const text = lang === 'hl' ? hl[key] : messages[key][lang];
        for (const [, quoted] of text.matchAll(/“([^”]+)”/g)) {
          const live = Object.values(BUTTONS).map((b) => (lang === 'hl' ? hl[b] : messages[b][lang]));
          expect(live, `${key} (${lang}) names “${quoted}”`).toContain(quoted);
        }
      }
    }
  });

  it('and each button is named by the line that should name it', () => {
    const says = (key: MessageKey, button: MessageKey) =>
      languages.every((lang) => (lang === 'hl' ? hl[key] : messages[key][lang]).includes(lang === 'hl' ? hl[button] : messages[button][lang]));
    expect(says('err.duPressFirst', 'chat.duOtpStart')).toBe(true);
    expect(says('err.mdReusesDrill', 'chat.mockDrillNew')).toBe(true);
    expect(says('err.mdReusesPhotos', 'chat.mockDrillNew')).toBe(true);
    expect(says('err.declOldPhoto', 'chat.declReuse')).toBe(true);
  });
});

describe('the declarations box keeps its translated generic line where a language has no line of its own', () => {
  it('Tamil, with no Tamil line for the refusal, reads the generic line, not the raw English', async () => {
    const { registerCatalog } = await import('@/lib/i18n');
    registerCatalog('ta', { 'chat.portalSaveFailed': 'TA-GENERIC' });
    useLangStore.setState({ lang: 'ta', explicit: true });
    try {
      const t = (key: MessageKey, vars?: Record<string, string | number>) => translate('ta', key, vars);
      const err = new ApiError(400, 'BAD_REQUEST', 'There are no photos from last time to use. Please send new photos.');
      expect(declarationsErrorText(err, t, 'answer')).toBe('TA-GENERIC');
      // Once Tamil has its own line for it, that line is shown.
      registerCatalog('ta', { 'chat.portalSaveFailed': 'TA-GENERIC', 'err.declNoLast': 'TA-NO-LAST' });
      expect(declarationsErrorText(err, t, 'answer')).toBe('TA-NO-LAST');
    } finally {
      registerCatalog('ta', {});
      useLangStore.setState({ lang: 'en', explicit: false });
    }
  });
});

describe('a captured value is swapped for the reader’s own word only where the reader has the line', () => {
  it('Telugu, with no Telugu line for the refusal, reads the server’s sentence with the server’s value', async () => {
    // Telugu now has every refusal line, so the test takes the catalog away for its own length and puts it back.
    const { registerCatalog, catalogOf } = await import('@/lib/i18n');
    const saved = catalogOf('te') ?? {};
    registerCatalog('te', {});
    useLangStore.setState({ lang: 'te', explicit: true });
    try {
      const err = new ApiError(400, 'OUTLET_DETAIL_INVALID', '"Licence date" — pick a real date.');
      const line = refusalLine(
        err,
        (k, v) => translate('te', k, v),
        (name, raw) => (name === 'name' ? 'TE-LABEL' : raw),
      );
      expect(line).toBe('"Licence date" — pick a real date.');
    } finally {
      registerCatalog('te', saved);
      useLangStore.setState({ lang: 'en', explicit: false });
    }
  });
});

describe('Hindi grammar', () => {
  it('the mock drill report, a feminine word, is “भरी जा रही है”', () => {
    expect(messages['err.mdFiling'].hi).toBe('यह अभी IndianOil के पोर्टल पर भरी जा रही है। एक मिनट रुकिए।');
  });
});

describe('Hinglish grammar', () => {
  it('"number" takes the masculine verb', () => {
    expect(hl['err.odTooSmall']).toMatch(/number \{min\} se kam nahi ho sakta\.$/);
    expect(hl['err.odTooBig']).toMatch(/number \{max\} se zyada nahi ho sakta\.$/);
    expect(Object.values(hl).filter((line) => /\bnumber\b.*\bsakti\b/.test(line))).toEqual([]);
  });
});
