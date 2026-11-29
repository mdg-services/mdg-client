import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it, vi } from 'vitest';

import tailwindConfig from '../../tailwind.config';
import { useLangStore } from '../store/lang';

import { localeOf, messages, pick, registerCatalog, translate, type MessageKey } from './i18n';
import { hl } from './i18n.hl';
import { or } from './i18n.or';

/**
 * Every string a dealer can see exists in Hindi as well as English. Hindi is the
 * language most dealers read the app in; a key with an empty Hindi side shows
 * them nothing at all.
 */
describe('i18n — every key in both languages', () => {
  it('no key has an empty English or Hindi side', () => {
    const missing = Object.entries(messages)
      .filter(([, m]) => !m.en.trim() || !m.hi.trim())
      .map(([k]) => k);
    expect(missing).toEqual([]);
  });

  it('the voice-note keys are all there', () => {
    const keys = [
      'chat.micStarting',
      'chat.slideToLock',
      'chat.micFailedTitle',
      'chat.micFailedHint',
      'chat.micTryAgain',
      'chat.micTypeInstead',
      'chat.micMutedTitle',
      'chat.micMutedHint',
      'chat.micMutedMid',
      'chat.micUpdateLaterTitle',
      'chat.micUpdateLaterHint',
      'chat.micUpdateTitle',
      'chat.micUpdateButton',
      'chat.micRefusedTitle',
      'chat.micRefusedHint',
      'chat.micAllow',
      'chat.micSettingsTitle',
      'chat.micSettingsHint',
      'chat.micExplainer',
      'chat.micExplainerOk',
      'chat.voiceReviewStopped',
      'chat.voiceSilent',
      'chat.voiceRecordAgain',
      'chat.voiceSendAnyway',
      'chat.voiceLost',
      'chat.micRefusedHintAndroid',
      'chat.micExplainerAndroid',
      'chat.micRestartTitle',
      'chat.micRestartHint',
      'chat.voiceStillSaving',
    ];
    for (const k of keys) expect(messages).toHaveProperty([k]);
  });

  it('"another app" is no longer said for a mic that simply failed to start', () => {
    expect(messages).not.toHaveProperty(['chat.micBusy']);
    const anotherApp = Object.entries(messages)
      .filter(([, m]) => /another app/i.test(m.en))
      .map(([k]) => k);
    expect(anotherApp).toEqual([]);
  });

  it('never calls a dealer "Sir"', () => {
    const sir = Object.entries(messages)
      .filter(([k]) => k.startsWith('chat.mic') || k.startsWith('chat.voice'))
      .filter(([, m]) => /\bsir\b|सर\b/i.test(`${m.en} ${m.hi}`))
      .map(([k]) => k);
    expect(sir).toEqual([]);
  });
});

describe('Hinglish (i18n.hl.ts)', () => {
  const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

  it('has every key, never empty, with the same {placeholders} as the English', () => {
    for (const key of Object.keys(messages) as MessageKey[]) {
      expect(hl[key]?.trim(), key).toBeTruthy();
      expect(holes(hl[key]), key).toEqual(holes(messages[key].en));
    }
  });

  it('is written in English letters: no Devanagari', () => {
    const deva = Object.entries(hl).filter(([, v]) => /[ऀ-ॿ]/.test(v));
    expect(deva).toEqual([]);
  });

  it('is what t() gives a Hinglish reader', () => {
    expect(translate('hl', 'common.retry')).toBe(hl['common.retry']);
    expect(translate('hl', 'common.retry')).not.toBe(messages['common.retry'].en);
  });

  it('reads the English of a two-language data label', () => {
    expect(pick('hl', 'Indian Oil', 'इंडियन ऑयल')).toBe('Indian Oil');
    expect(pick('hi', 'Indian Oil', 'इंडियन ऑयल')).toBe('इंडियन ऑयल');
  });
});

describe('Odia (i18n.or.ts)', () => {
  const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
  const keys = Object.keys(messages) as MessageKey[];

  it('is partial: every key it has is non-empty with the same {placeholders} as the English (a gap reads English)', () => {
    expect(Object.keys(or).length).toBeGreaterThan(1000);
    for (const [key, text] of Object.entries(or)) {
      expect(key in messages, `stale key ${key}`).toBe(true);
      expect(text.trim(), key).toBeTruthy();
      expect(holes(text), key).toEqual(holes(messages[key as MessageKey].en));
    }
  });

  it('is written in Odia letters: no Hindi or Bengali letters, no Odia digits, no joiners, NFC', () => {
    const bad = Object.entries(or).filter(([, v]) => {
      const stray = /[\u0900-\u0963\u0966-\u097F\u0980-\u09FF\u0B66-\u0B6F\u200C\u200D]/.test(v);
      return stray || v !== v.normalize('NFC');
    });
    expect(bad.map(([k]) => k)).toEqual([]);
  });

  it('keeps the numbers a message carries in Latin digits', () => {
    expect(translate('or', 'auth.identifierInvalid')).toContain('10');
    expect(translate('or', 'auth.identifierInvalid')).not.toMatch(/[୦-୯]/);
  });

  it('is what t() gives an Odia reader, filled in', () => {
    expect(translate('or', 'common.retry')).toBe(or['common.retry']);
    expect(translate('or', 'common.retry')).not.toBe(messages['common.retry'].en);
    expect(translate('or', 'logins.savedLine', { when: '14 ନଭେମ୍ବର' })).toBe(
      (or['logins.savedLine'] ?? '').replace('{when}', '14 ନଭେମ୍ବର'),
    );
    // Hindi and Hinglish readers are untouched by the new language.
    expect(translate('hi', 'common.retry')).toBe(messages['common.retry'].hi);
    expect(translate('hl', 'common.retry')).toBe(hl['common.retry']);
  });

  it('reads the English for a key its file lacks, and never an empty string', () => {
    const before = or;
    registerCatalog('or', { 'common.retry': 'ପୁନର୍ବାର ଚେଷ୍ଟା କରନ୍ତୁ', 'common.cancel': '' });
    try {
      expect(translate('or', 'common.retry')).toBe('ପୁନର୍ବାର ଚେଷ୍ଟା କରନ୍ତୁ');
      expect(translate('or', 'common.cancel')).toBe('Cancel');
      expect(translate('or', 'common.done')).toBe('Done');
    } finally {
      registerCatalog('or', before);
    }
  });

  it('pick() gives an Odia reader the Odia words when the data has them, else the English', () => {
    expect(pick('or', 'Indian Oil', 'इंडियन ऑयल', 'ଇଣ୍ଡିଆନ୍ ଅଏଲ୍')).toBe('ଇଣ୍ଡିଆନ୍ ଅଏଲ୍');
    expect(pick('or', 'Indian Oil', 'इंडियन ऑयल')).toBe('Indian Oil');
    expect(pick('or', 'Indian Oil', 'इंडियन ऑयल', '')).toBe('Indian Oil');
    // The third argument is for Odia only: the other readers ignore it.
    expect(pick('hi', 'Indian Oil', 'इंडियन ऑयल', 'ଇଣ୍ଡିଆନ୍ ଅଏଲ୍')).toBe('इंडियन ऑयल');
    expect(pick('en', 'Indian Oil', 'इंडियन ऑयल', 'ଇଣ୍ଡିଆନ୍ ଅଏଲ୍')).toBe('Indian Oil');
    expect(pick('hl', 'Indian Oil', 'इंडियन ऑयल', 'ଇଣ୍ଡିଆନ୍ ଅଏଲ୍')).toBe('Indian Oil');
  });

  it('dates and numbers use the Odia locale', () => {
    expect(localeOf('or')).toBe('or-IN');
  });
});

describe('Indian scripts on a phone with no font for them', () => {
  // The path is a variable on purpose: Vite rewrites a literal `new URL('…', import.meta.url)` into an asset address.
  const pathOf = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));
  const read = (relative: string) => readFileSync(pathOf(relative), 'utf-8');
  const FAMILIES: Array<[string, string, string]> = [
    ['Noto Sans Oriya', 'noto-sans-oriya', 'U+0B01-0B77'],
    ['Noto Sans Bengali', 'noto-sans-bengali', 'U+0980-09FE'],
    ['Noto Sans Telugu', 'noto-sans-telugu', 'U+0C00-0C7F'],
    ['Noto Sans Tamil', 'noto-sans-tamil', 'U+0B80-0BFF'],
    ['Noto Sans Gujarati', 'noto-sans-gujarati', 'U+0A81-0AFF'],
    ['Noto Sans Kannada', 'noto-sans-kannada', 'U+0C80-0CF3'],
    ['Noto Sans Malayalam', 'noto-sans-malayalam', 'U+0D00-0D7F'],
    ['Noto Sans Gurmukhi', 'noto-sans-gurmukhi', 'U+0A01-0A76'],
  ];

  it('the app font stack names every Noto face, after the Latin faces and before the generic one', () => {
    const sans = (tailwindConfig.theme?.extend?.fontFamily as { sans: string[] }).sans;
    for (const [family] of [...FAMILIES, ['Noto Naskh Arabic']]) {
      const at = sans.indexOf(`"${family}"`);
      expect(at, family).toBeGreaterThan(sans.indexOf('Arial'));
      expect(at, family).toBeLessThan(sans.indexOf('sans-serif'));
    }
  });

  it('serves each font from our own address, one face per weight, only for that script\'s letters', () => {
    const css = read('../fonts.css');
    const faces = css.match(/@font-face\s*{[^}]*}/g) ?? [];
    expect(faces.length).toBe((FAMILIES.length + 1) * 4);
    for (const [family, slug, range] of FAMILIES) {
      const own = faces.filter((f) => f.includes(`font-family: '${family}'`));
      expect(own.map((f) => /font-weight:\s*(\d+)/.exec(f)?.[1])).toEqual(['400', '500', '600', '700']);
      for (const face of own) {
        expect(face).toContain('font-display: swap');
        // That script's block and nothing else: a Hindi or English reader must never fetch the font.
        expect(face).toContain(`unicode-range: ${range};`);
        expect(face).not.toMatch(/https?:|\/\/fonts\./);
        const file = /url\('\/fonts\/([^']+\.woff2)'\)/.exec(face)?.[1];
        expect(file, face).toBeTruthy();
        expect(existsSync(pathOf(`../../public/fonts/${file}`)), `${slug}: ${file}`).toBe(true);
      }
    }
  });

  it('the font sheet is loaded by the app, and no font package is a dependency (the files are ours)', () => {
    expect(read('../main.tsx')).toContain("import './fonts.css';");
    const pkg = JSON.parse(read('../../package.json')) as { dependencies: Record<string, string> };
    expect(Object.keys(pkg.dependencies).filter((d) => d.startsWith('@fontsource'))).toEqual([]);
  });

  it("the page is marked with the reader's language and direction, which the line-height rules key on", () => {
    useLangStore.setState({ lang: 'or', explicit: true });
    expect(document.documentElement.lang).toBe('or');
    expect(document.documentElement.dir).toBe('ltr');
    useLangStore.setState({ lang: 'ur', explicit: true });
    expect(document.documentElement.lang).toBe('ur');
    expect(document.documentElement.dir).toBe('rtl');
    useLangStore.setState({ lang: 'hi', explicit: true });
    expect(document.documentElement.lang).toBe('hi');
    expect(document.documentElement.dir).toBe('ltr');
    useLangStore.setState({ lang: 'hl', explicit: true });
    expect(document.documentElement.lang).toBe('hi-Latn');
    const css = read('../index.css');
    expect(css).toContain('html:lang(or)');
    expect(css).toContain('html:lang(bn)');
    expect(css).toContain("html[dir='rtl']");
  });

  afterEach(() => {
    useLangStore.setState({ lang: 'hi', explicit: false });
  });
});
