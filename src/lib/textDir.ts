/**
 * Which way a piece of text reads, decided by what most of its LETTERS are: right to left when the
 * Arabic-script letters (Urdu) are at least as many as the Latin ones, left to right when Latin
 * letters are the majority. The first letter is not enough: "MDG ٹیم آپ کو کال کرے گی۔" starts with a
 * Latin brand name and is an Urdu line. Nothing for text with no letter (a number, an emoji), or
 * with letters of neither script (Hindi on an Urdu page): it inherits the page.
 */
export function textDirOf(text: string | undefined): 'rtl' | 'ltr' | undefined {
  if (!text) return undefined;
  let arabic = 0;
  let latin = 0;
  for (const ch of text) {
    if (/\p{Script=Arabic}/u.test(ch) && /\p{L}/u.test(ch)) arabic += 1;
    else if (/\p{Script=Latin}/u.test(ch) && /\p{L}/u.test(ch)) latin += 1;
  }
  if (arabic > 0 && arabic >= latin) return 'rtl';
  if (latin > arabic) return 'ltr';
  return undefined;
}

/**
 * The `dir` for one line of text. On a right-to-left page only a line that is really Latin (a dealer's
 * English message, a chip in English) is set left to right; everything else inherits the page. On
 * every other page there is no attribute at all: those pages draw the markup they always drew.
 */
export function dirFor(rtlPage: boolean, text: string | undefined): 'ltr' | undefined {
  return rtlPage && textDirOf(text) === 'ltr' ? 'ltr' : undefined;
}
