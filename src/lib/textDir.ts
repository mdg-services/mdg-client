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
 * "+6%", "3:16 pm", "8–6 am"). Digits inside a code ("BR01GA1234", "904S", "E-04") are not a figure: a letter
 * or digit touching either end rules the match out, and a code is a left-to-right run on its own anyway.
 */
const FIGURE = /(?<![\p{L}\p{Nd}])[+\-−₹]*\p{Nd}(?:[\p{Nd},.:/–-]*\p{Nd})?(?:\s?(?:am|pm|KL|kL|L|%))?(?![\p{L}\p{Nd}])/gu;

/**
 * A line made ready for a right-to-left page (Urdu), as text, so it works wherever the line is drawn or shared:
 * - each figure is wrapped in Unicode isolates (LRI ... PDI), so "3:16 pm" never reads "pm 3:16" and
 *   "−520 L" never "L 520−", inside an Urdu sentence or an English one;
 * - a line that is really English (`textDirOf` says left to right: a line with no Urdu words yet) is wrapped
 *   whole, so it keeps its own word order and its full stop at its end while the block stays right-aligned.
 * The characters are invisible; WhatsApp and every browser honour them. Only for a right-to-left language:
 * every other language's text is never passed here.
 */
export function rtlReady(text: string): string {
  if (!text) return text;
  const figures = text.replace(FIGURE, (m) => `${LRI}${m}${PDI}`);
  return textDirOf(text) === 'ltr' ? `${LRI}${figures}${PDI}` : figures;
}
