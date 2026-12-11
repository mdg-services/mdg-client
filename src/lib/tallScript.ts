/**
 * The nine languages whose scripts need more room than Latin or Devanagari (ADR 0062): Odia, Bengali, Telugu,
 * Tamil, Gujarati, Kannada, Malayalam, Gurmukhi (Punjabi) and Urdu.
 *
 * Hindi, Hinglish, English and Marathi are not among them, and what those readers see must stay exactly what it
 * was: the same elements, the same class strings, the same text, no extra measuring. A layout fix for a long word
 * therefore never changes what a screen draws for them. Either it is a stylesheet rule that applies only while
 * `<html lang>` is one of these nine (index.css, pinned by `tallScriptRules.test.ts`), with a marker class that a
 * component puts on its element only when `isTallScript(lang)`; or it is behaviour, written behind this same
 * question. The list here is the list of those stylesheet rules: a test keeps the two equal.
 */
export const TALL_SCRIPT_LANGS = ['or', 'bn', 'te', 'ta', 'gu', 'kn', 'ml', 'pa', 'ur'] as const;

export type TallScriptLang = (typeof TALL_SCRIPT_LANGS)[number];

const TALL = new Set<string>(TALL_SCRIPT_LANGS);

/** True when `lang` is one of the nine languages above. Pure: no reading of the page, no state. */
export function isTallScript(lang: string | null | undefined): lang is TallScriptLang {
  return typeof lang === 'string' && TALL.has(lang);
}
