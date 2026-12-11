import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'index.css'), 'utf8');

/** The nine languages the stylesheet's "indian scripts need more room" rules are for (ADR 0062). */
const TALL_SCRIPTS = ['or', 'bn', 'te', 'ta', 'gu', 'kn', 'ml', 'pa', 'ur'];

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

  it('the existing tall-script line-height rule lists the same nine languages', () => {
    expect([...languagesBefore(':is(.leading-none, .leading-tight, .leading-snug, .leading-\\[1\\.35\\], .leading-\\[1\\.4\\])')].sort()).toEqual([...TALL_SCRIPTS].sort());
  });
});
