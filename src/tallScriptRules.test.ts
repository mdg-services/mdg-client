import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { TALL_SCRIPT_LANGS, isTallScript } from '@/lib/tallScript';
import { DEALER_LANGS } from '@dk/shared/types';

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'index.css'), 'utf8');

/** The nine languages the stylesheet's "indian scripts need more room" rules are for (ADR 0062). */
const TALL_SCRIPTS = ['or', 'bn', 'te', 'ta', 'gu', 'kn', 'ml', 'pa', 'ur'];

/** Hindi, Hinglish, English and Marathi: what these readers see never changes (the owner's rule). */
const MAIN_LANGS = ['hi', 'hl', 'en', 'mr'];

/** The languages in the `:is(html:lang(..), ...)` list written just before a selector's last part. */
function languagesBefore(selectorTail: string): string[] {
  const at = css.indexOf(`${selectorTail} {`);
  expect(at, `${selectorTail} is in index.css`).toBeGreaterThan(0);
  const list = css.slice(css.lastIndexOf(':is(html:lang(', at), at);
  return [...list.matchAll(/html:lang\((\w+)\)/g)].map((m) => m[1]!);
}

describe('rules that change a size for the tall scripts only', () => {
  it('the fuel order stop label takes the small size in the same nine languages as the other tall-script rules, and never in Hindi, Hinglish, English or Marathi', () => {
    const languages = languagesBefore('.rail-stop-label');
    expect([...languages].sort()).toEqual([...TALL_SCRIPTS].sort());
    for (const main of ['hi', 'hl', 'en', 'mr']) expect(languages).not.toContain(main);
  });

  it('a button grows for a second line in the same nine languages only: the fixed height stays everywhere else', () => {
    for (const size of ['sm', 'md', 'lg']) {
      const languages = languagesBefore(`.btn-grow-${size}`);
      expect([...languages].sort(), size).toEqual([...TALL_SCRIPTS].sort());
      for (const main of ['hi', 'hl', 'en', 'mr']) expect(languages, size).not.toContain(main);
    }
    // No rule of the marker outside the language list.
    expect(css).not.toMatch(/^\.btn-grow/m);
    expect(css).not.toMatch(/[,}]\s*\.btn-grow/);
  });

  it('the Team role column cap and the mock drill box minimum are for the same nine languages only', () => {
    for (const rule of ['.team-role-col', '.team-role-act', '.mock-drill-scenario']) {
      const languages = languagesBefore(rule);
      expect([...languages].sort(), rule).toEqual([...TALL_SCRIPTS].sort());
      for (const main of ['hi', 'hl', 'en', 'mr']) expect(languages, rule).not.toContain(main);
    }
  });

  it('the mobile chat action, services schedule, third-row tile facts and stock badge rules are for the same nine languages only', () => {
    for (const rule of [
      '.mobile-document__actions',
      '.catalog-service__identity',
      '.catalog-service__times',
      '.catalog-service__times > span',
      ".mobile-today__tile[data-size='third'] .mobile-today__tile-facts > span",
      '.stock-chip',
    ]) {
      const languages = languagesBefore(rule);
      expect([...languages].sort(), rule).toEqual([...TALL_SCRIPTS].sort());
      for (const main of ['hi', 'hl', 'en', 'mr']) expect(languages, rule).not.toContain(main);
    }
  });

  it('the existing tall-script line-height rule lists the same nine languages', () => {
    expect([...languagesBefore(':is(.leading-none, .leading-tight, .leading-snug, .leading-\\[1\\.35\\], .leading-\\[1\\.4\\])')].sort()).toEqual([...TALL_SCRIPTS].sort());
  });
});

/**
 * The marker classes that fix a cut or broken word for the nine scripts. Each is put on its element by the component
 * only while `isTallScript(lang)`, and its rule below applies only under the nine-language `:is(html:lang(..))` list.
 */
const WORD_FIX_MARKERS = [
  '.credit-figures-row',
  '.credit-figure-tile',
  '.today-tile-head',
  '.today-tile-name',
  '.leaf-head',
  '.leaf-name',
  '.claim-stub-year',
  '.claim-stub-notch',
  '.team-member-name',
  '.team-member-contact',
];

/** Every selector in the stylesheet (comments left out) that names `marker` as a class. */
function selectorsNaming(marker: string): string[] {
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const namesIt = new RegExp(`\\${marker}(?![\\w-])`);
  return bare
    .split('}')
    .map((rule) => rule.slice(0, Math.max(rule.indexOf('{'), 0)).trim())
    .filter((selector) => selector !== '' && namesIt.test(selector));
}

describe('rules that stop a word being cut or broken, for the nine tall scripts only', () => {
  it('the helper the components ask and the stylesheet rules name the same nine languages', () => {
    expect([...TALL_SCRIPT_LANGS].sort()).toEqual([...TALL_SCRIPTS].sort());
    expect([...languagesBefore('.rail-stop-label')].sort()).toEqual([...TALL_SCRIPT_LANGS].sort());
    for (const lang of TALL_SCRIPTS) expect(isTallScript(lang), lang).toBe(true);
    for (const lang of MAIN_LANGS) expect(isTallScript(lang), lang).toBe(false);
    for (const odd of ['', 'ur-PK', 'OR', 'zz', null, undefined]) expect(isTallScript(odd), String(odd)).toBe(false);
  });

  it('every language a dealer can pick is one of the nine or one of the four that never change', () => {
    for (const lang of DEALER_LANGS) {
      expect(isTallScript(lang) || MAIN_LANGS.includes(lang), lang).toBe(true);
    }
    expect(DEALER_LANGS.filter((l) => isTallScript(l)).sort()).toEqual([...TALL_SCRIPTS].sort());
  });

  it.each(WORD_FIX_MARKERS)('%s has a rule, only inside the list of the nine languages, never Hindi, Hinglish, English or Marathi', (marker) => {
    const selectors = selectorsNaming(marker);
    expect(selectors.length, `${marker} is in index.css`).toBeGreaterThan(0);
    for (const selector of selectors) {
      expect(selector.startsWith(':is(html:lang('), `${marker}: ${selector}`).toBe(true);
    }
    const languages = languagesBefore(marker);
    expect([...languages].sort(), marker).toEqual([...TALL_SCRIPTS].sort());
    for (const main of MAIN_LANGS) expect(languages, marker).not.toContain(main);
  });

  /** The declarations each marker rule must keep: a rule that loses one would stop fixing its word and no test would notice. */
  const DECLARATIONS: Array<[string, string[]]> = [
    ['.credit-figures-row', ['display: flex', 'flex-wrap: wrap']],
    ['.credit-figure-tile', ['min-width: max-content', 'flex: 1 1 0']],
    ['.today-tile-head', ['flex-wrap: wrap']],
    ['.today-tile-name', ['min-width: auto', 'max-width: 100%', 'flex: 1 1 0%']],
    ['.leaf-head', ['flex-wrap: wrap']],
    ['.leaf-name', ['min-width: auto', 'max-width: 100%', 'flex: 1 1 0%']],
    ['.claim-stub-year', ['width: auto', 'min-width: 4rem']],
    ['.claim-stub-notch', ['inset-inline-start: calc(100% - 19px)']],
  ];

  it.each(DECLARATIONS)('%s keeps the declarations that do its work', (marker, wanted) => {
    const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const body = bare
      .split('}')
      .filter((rule) => new RegExp(`\\${marker}(?![\\w-])\\s*\\{`).test(rule.replace(/\s+/g, ' ')))
      .map((rule) => rule.slice(rule.indexOf('{') + 1))
      .join(';');
    expect(body.length, `${marker} has a body`).toBeGreaterThan(0);
    for (const declaration of wanted) expect(body.replace(/\s+/g, ' '), `${marker}: ${declaration}`).toContain(declaration);
  });

  it('no stylesheet rule outside the nine-language list names these marker classes', () => {
    const all = WORD_FIX_MARKERS.flatMap((m) => selectorsNaming(m));
    expect(all.length).toBeGreaterThanOrEqual(WORD_FIX_MARKERS.length);
    for (const selector of all) {
      // Exactly one `:is(...)` of the nine, then the marker: no other selector in a comma list.
      expect(selector, selector).not.toContain(',\n');
      expect(selector.match(/:is\(html:lang/g)?.length, selector).toBe(1);
      expect(selector).not.toMatch(/html:lang\((hi|hl|en|mr)\)/);
    }
  });
});
