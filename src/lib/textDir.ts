/**
 * Which way a piece of text reads, by its first letter, the way `dir="auto"` decides it. The chat
 * bubble needs the answer in code as well as in the markup: the time sits in the corner where the
 * LAST line of words ends, and that corner is the right one for English words and the left one for
 * Urdu, whatever side the rest of the page runs.
 */
const RTL_LETTER = /[֐-ࣿיִ-﷿ﹰ-﻿]/;

/** 'rtl' or 'ltr' from the first letter of the text; undefined when it has no letter (a number, an emoji). */
export function textDirOf(text: string | undefined): 'rtl' | 'ltr' | undefined {
  if (!text) return undefined;
  const letter = text.match(/\p{L}/u)?.[0];
  if (!letter) return undefined;
  return RTL_LETTER.test(letter) ? 'rtl' : 'ltr';
}
