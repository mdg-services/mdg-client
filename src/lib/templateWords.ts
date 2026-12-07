/**
 * Dealer words for a line with a value in it (a name, a number, a date), by EXPLICIT template.
 *
 * The caller names the template, exactly as the key is written in `shared/src/words/<code>.ts`
 * ("Complaint filed, number {0}."), and gives the values. Each language that has a line for that
 * template reads it with the values copied in as they are; every other language reads the English
 * (the same sentence the code wrote before). Nothing here reads a finished sentence back.
 *
 * `templateWords` gives one line; `joinLines` joins several lines of one message and translates
 * EACH line on its own, so a message with one varying line and two fixed ones is not lost because
 * the joined text matches no key.
 */
import { MORE_DEALER_LANGS, fillTemplate, hasOwnWords, overlayWord, sayIn, tpl, type DealerLang, type DealerWords, type MoreDealerLang, type TemplateValues } from '@dk/shared';

/** Hindi, Hinglish and English for one line, plus any other language that has its own words. */
export type LineWords = Readonly<Pick<DealerWords, 'hi' | 'hl' | 'en'>> & Partial<Record<MoreDealerLang, string>>;

/**
 * One line from a named template. `hi` and `hl` are written by hand; English is the template filled.
 * `values` may be a function of the reader's language, for a value written in the reader's own words
 * (a date with its month name); English reads the `'en'` call, so its output is the same as before.
 */
export function templateWords(
  template: string,
  values: TemplateValues | ((lang: DealerLang) => TemplateValues),
  base: { hi: string; hl: string },
  /** Lines a value was taken from (a sentence of its own, given as a value): the language is written only when each has words there. */
  needs: readonly LineWords[] = [],
): LineWords {
  const valuesFor = (lang: DealerLang): TemplateValues => (typeof values === 'function' ? values(lang) : values);
  const en = fillTemplate(template, valuesFor('en'));
  const own: Partial<Record<MoreDealerLang, string>> = {};
  for (const lang of MORE_DEALER_LANGS) {
    // Odia reads what it read before this existed: its own hand-written lines, else the exact-text lookup.
    if (lang === 'or') continue;
    if (needs.some((n) => n.en !== '' && !hasOwnWords(n, lang))) continue;
    const values = valuesFor(lang);
    const line = tpl(lang, template, values);
    // The English template filled with this reader's values is the fallback, not a line written for the language.
    if (line !== fillTemplate(template, values)) own[lang] = line;
  }
  return { hi: base.hi, hl: base.hl, en, ...own };
}

/** Several lines of one message: each language joins its lines; a language is written only if every line has words for it. */
export function joinLines(parts: readonly LineWords[], separator = '\n'): LineWords {
  const out: LineWords = {
    hi: parts.map((p) => p.hi).join(separator),
    hl: parts.map((p) => p.hl).join(separator),
    en: parts.map((p) => p.en).join(separator),
  };
  const more: Partial<Record<MoreDealerLang, string>> = {};
  for (const lang of MORE_DEALER_LANGS) {
    // Odia reads what it read before (its message was never joined from lines).
    if (lang === 'or') continue;
    // A message is written in a language only when EVERY line of it has words there: a language with a
    // line missing reads the whole message in English, never a mix.
    if (!parts.every((p) => p.en === '' || hasOwnWords(p, lang))) continue;
    more[lang] = parts.map((p) => sayIn(p, lang)).join(separator);
  }
  return { ...out, ...more };
}

/**
 * For a message already built line by line in Hindi, Hinglish, English (and Odia): the other languages'
 * copies. `templated` names the lines that carry a value, by their index in `englishLines`, with the
 * template and values; every other line is looked up by its exact English text. A language is written
 * only if EVERY non-empty line has words for it; otherwise the whole message reads English there.
 */
export function otherLanguageLines(
  englishLines: readonly string[],
  templated: ReadonlyMap<number, readonly [template: string, values: TemplateValues]>,
  separator = '\n',
): Partial<Record<MoreDealerLang, string>> {
  const out: Partial<Record<MoreDealerLang, string>> = {};
  for (const lang of MORE_DEALER_LANGS) {
    if (lang === 'or') continue;
    let every = true;
    const lines = englishLines.map((line, i) => {
      const named = templated.get(i);
      if (named) {
        const own = tpl(lang, ...named);
        if (own === fillTemplate(...named) && line !== '') every = false;
        return own;
      }
      const exact = overlayWord(lang, line);
      if (exact === undefined && line !== '') every = false;
      return exact ?? line;
    });
    if (every) out[lang] = lines.join(separator);
  }
  return out;
}
