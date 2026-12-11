/**
 * Which way a piece of text reads. Links, e-mail addresses and any token with a digit in it (a code,
 * an amount, a time) say nothing about the language of the line, so they are set aside first. Of the
 * letters that are left, the line is right to left when the Arabic-script (Urdu) ones are at least a
 * third of them, and left to right only when it is really Latin (a dealer's English message, an
 * English sentence with one Urdu word). Counting the first letter was wrong ("MDG ٹیم آپ کو کال کرے گی۔"
 * is Urdu) and so was counting every Latin letter ("ادائیگی کا لنک: https://..." is Urdu).
 *
 * Nothing for text with no letter (a number, an emoji) or with letters of neither script (Hindi on an
 * Urdu page): it inherits the page.
 */
export function textDirOf(text: string | undefined): 'rtl' | 'ltr' | undefined {
  if (!text) return undefined;
  const kept = text
    .replace(/(?:https?:\/\/|www\.)\S+/gi, ' ')
    .replace(/\S+@\S+/g, ' ')
    .split(/\s+/)
    .filter((token) => !/\p{Nd}/u.test(token))
    .join(' ');
  let arabic = 0;
  let latin = 0;
  for (const ch of kept) {
    if (!/\p{L}/u.test(ch)) continue;
    if (/\p{Script=Arabic}/u.test(ch)) arabic += 1;
    else if (/\p{Script=Latin}/u.test(ch)) latin += 1;
  }
  if (arabic > 0 && arabic * 3 >= arabic + latin) return 'rtl';
  if (latin > 0) return 'ltr';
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

/**
 * The `dir` for a figure on a tile ("−520 L", "+6%", "10,430 L"). On a right-to-left page a figure with
 * no Urdu letter in it is set left to right, so its sign and its unit stay on their own side ("−520 L",
 * never "L 520−"); a figure written in Urdu words, and any other text, follows `dirFor`. On every other
 * page there is no attribute at all.
 */
export function figureDir(rtlPage: boolean, text: string | undefined): 'ltr' | undefined {
  if (rtlPage && text && /\p{Nd}/u.test(text) && !/\p{Script=Arabic}/u.test(text)) return 'ltr';
  return dirFor(rtlPage, text);
}

const LRI = '\u2066';
const PDI = '\u2069';

/**
 * A figure as it is written in a line: an optional sign or rupee sign, the digits with their separators
 * (1,25,000 · 12.75 · 3:16 · 25/11/2026 · 8–6), and the unit or am/pm right after it ("−520 L", "₹12.75 L",
 * "+6%", "3:16 pm", "8–6 am"). Digits inside a code ("BR01GA1234", "904S") are not a figure: a letter
 * or digit touching either end rules the match out, and a code is a left-to-right run on its own anyway.
 */
const FIGURE = /(?<![\p{L}\p{Nd}])[+\-−₹]*\p{Nd}(?:[\p{Nd},.:/–-]*\p{Nd})?(?:\s?(?:[aApP][mM]|KL|kL|L|%))?(?![\p{L}\p{Nd}])/gu;

/**
 * A date written "22-OCT-26": set whole as one left-to-right run. Left alone its three parts reverse inside an
 * Urdu sentence ("OCT-26-22"), because the first number belongs to the sentence and the rest to the month.
 */
const NAMED_DATE = /(?<![\p{L}\p{Nd}])\p{Nd}{1,2}-[A-Za-z]{3}-\p{Nd}{2,4}(?![\p{L}\p{Nd}])/u;

/**
 * A code with a hyphen or slash between a Latin letter and a digit, taken whole from the space before it to the
 * space after it ("E-04", "T-2", "TT-2026-11", "12E/04", "(P-3),"). It already reads in its own order after Urdu words,
 * because its digits touch a Latin letter, so nothing is added inside it: wrapping just its digits would turn
 * "E-04" into "04-E".
 */
const JOINED_CODE = /(?<!\S)\S*(?:[A-Za-z][-/]\p{Nd}|\p{Nd}[-/][A-Za-z])\S*/u;

const FIGURE_OR_CODE = new RegExp(`(${NAMED_DATE.source})|(${JOINED_CODE.source})|${FIGURE.source}`, 'gu');

/**
 * A line made ready for a right-to-left page (Urdu), as text, so it works wherever the line is drawn or shared:
 * - each figure is wrapped in Unicode isolates (LRI ... PDI), so "3:16 pm" never reads "pm 3:16" and
 *   "−520 L" never "L 520−", inside an Urdu sentence or an English one; a "22-OCT-26" date is wrapped whole and
 *   a joined code ("E-04", "12E/04") is left as it is;
 * - a line that is really English (`textDirOf` says left to right: a line with no Urdu words yet) is wrapped
 *   whole, so it keeps its own word order and its full stop at its end while the block stays right-aligned.
 * The marks are invisible on screen; a text that leaves the app (a share, a copy) goes through `withoutIsolates`
 * first. Only for a right-to-left language: every other language's text is never passed here.
 */
export function rtlReady(text: string): string {
  if (!text) return text;
  const figures = text.replace(FIGURE_OR_CODE, (m: string, _date: string | undefined, code: string | undefined) => (code !== undefined ? m : `${LRI}${m}${PDI}`));
  return textDirOf(text) === 'ltr' ? `${LRI}${figures}${PDI}` : figures;
}

/**
 * A text with the invisible isolate marks (U+2066 to U+2069) taken out. For text that leaves the app (a share,
 * a copy, a message sent for the dealer): the person who reads it there has no use for them, and an e-mail
 * subject, a spreadsheet cell or an inspector's portal would carry them along. On screen the marks stay.
 */
export function stripIsolates(text: string): string {
  return text.replace(/[\u2066-\u2069]/g, '');
}
