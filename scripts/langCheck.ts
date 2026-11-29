/**
 * `npm run lang:check` — what is written, what is missing, what is broken, per language (ADR 0062).
 *
 *   npm run lang:check                 summary table for every language
 *   npm run lang:check -- bn           one language, with the first missing keys listed
 *   npm run lang:check -- bn --full    one language, every missing key
 *   npm run lang:check -- --json       machine-readable (for the session writing the words)
 *
 * It reads two things for each of the ten optional languages:
 *   1. the screen catalog `src/lib/i18n.<code>.ts` (key -> text),
 *   2. the words overlay `shared/src/words/<code>.ts` (exact English text -> text).
 *
 * MISSING is never an error: a key a language lacks reads English, and a new key written by any
 * other session must never turn this check red. BROKEN is: a placeholder `{name}` the English has
 * and the translation lost or invented, a number that changed, an empty value, a key the English
 * catalog no longer has (stale), a catalog that claims `complete` in the registry but is not,
 * a text with no letter of the language's script at all though it is more than a brand name,
 * Devanagari digits in a language that writes Latin ones. Exit code 1 only for BROKEN.
 */
import {
  DEALER_LANGS,
  DEALER_LANGUAGES,
  MORE_DEALER_LANGS,
  type DealerLang,
  type DealerScript,
} from '@dk/shared/types';

import { catalogOf, loadAllCatalogs, messages, type MessageKey } from '../src/lib/i18n';

const SCRIPT_RANGES: Record<DealerScript, RegExp> = {
  deva: /[ऀ-ॿ]/,
  latn: /[A-Za-z]/,
  orya: /[଀-୿]/,
  beng: /[ঀ-৿]/,
  telu: /[ఀ-౿]/,
  taml: /[஀-௿]/,
  gujr: /[઀-૿]/,
  arab: /[؀-ۿݐ-ݿ]/,
  knda: /[ಀ-೿]/,
  mlym: /[ഀ-ൿ]/,
  guru: /[਀-੿]/,
};

const NON_LATIN_DIGITS = /[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯۰-۹٠-٩]/;

function placeholders(text: string): string[] {
  return (text.match(/\{\w+\}/g) ?? []).sort();
}

function numbers(text: string): string[] {
  return (text.replace(/(\d),(?=\d)/g, '$1').match(/\d+(?:\.\d+)?/g) ?? []).sort();
}

interface Problem {
  lang: DealerLang;
  source: 'catalog' | 'words';
  key: string;
  what: string;
}

interface Report {
  lang: DealerLang;
  catalogKeys: number;
  catalogMissing: string[];
  wordsLines: number;
  problems: Problem[];
}

function check(
  lang: DealerLang,
  source: Problem['source'],
  key: string,
  english: string,
  text: string,
  out: Problem[],
): void {
  const problem = (what: string) => out.push({ lang, source, key, what });
  if (text.trim() === '') return problem('empty text');
  const wantP = placeholders(english).join(',');
  const gotP = placeholders(text).join(',');
  if (wantP !== gotP) problem(`placeholders differ: English has [${wantP}], this has [${gotP}]`);
  const wantN = numbers(english).join(',');
  const gotN = numbers(text).join(',');
  if (wantN !== gotN) problem(`numbers differ: English has [${wantN}], this has [${gotN}]`);
  if (NON_LATIN_DIGITS.test(text)) problem('uses non-Latin digits (the house rule is 0-9)');
  const script = DEALER_LANGUAGES[lang].script;
  const words = text.split(/\s+/).filter((w) => /\p{L}{2,}/u.test(w)).length;
  // A text that is only a brand, a code or a unit ("MDG", "Dealer Kavach", "KL") may stay Latin; a sentence must use the script.
  // A value identical to the English is a deliberate "keep as is" (a portal's own name such as "DU OTP Acknowledgement").
  if (words >= 3 && script !== 'latn' && text !== english && !SCRIPT_RANGES[script].test(text)) {
    problem(`no ${script} letters at all (an English sentence left in?)`);
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const full = args.includes('--full');
  const only = args.find((a) => (DEALER_LANGS as readonly string[]).includes(a)) as DealerLang | undefined;

  await loadAllCatalogs();
  const wordsFiles = import.meta.glob<{ words?: Record<string, string> }>('../shared/src/words/??.ts', {
    eager: true,
  });

  const keys = Object.keys(messages) as MessageKey[];
  const reports: Report[] = [];

  for (const lang of only ? [only] : MORE_DEALER_LANGS) {
    const problems: Problem[] = [];
    const catalog = (catalogOf(lang) ?? {}) as Record<string, string>;
    const missing: string[] = [];
    let written = 0;
    for (const key of keys) {
      const text = catalog[key];
      if (text === undefined || text === '') {
        missing.push(key);
        continue;
      }
      written++;
      check(lang, 'catalog', key, messages[key].en, text, problems);
    }
    for (const key of Object.keys(catalog)) {
      if (!(key in messages)) problems.push({ lang, source: 'catalog', key, what: 'stale key: the English catalog no longer has it' });
    }
    if (DEALER_LANGUAGES[lang].catalog === 'complete' && missing.length > 0) {
      problems.push({ lang, source: 'catalog', key: '*', what: `the registry says "complete" but ${missing.length} keys are missing` });
    }
    const words = wordsFiles[`../shared/src/words/${lang}.ts`]?.words ?? {};
    for (const [english, text] of Object.entries(words)) check(lang, 'words', english, english, text, problems);
    reports.push({ lang, catalogKeys: written, catalogMissing: missing, wordsLines: Object.keys(words).length, problems });
  }

  const broken = reports.reduce((n, r) => n + r.problems.length, 0);

  if (json) {
    console.log(JSON.stringify({ totalKeys: keys.length, broken, reports }, null, 2));
  } else {
    console.log(`App catalog: ${keys.length} keys. English, Hindi and Hinglish are complete and compiler-checked.\n`);
    console.log('lang  name        written   missing  overlay  broken');
    for (const r of reports) {
      const info = DEALER_LANGUAGES[r.lang];
      console.log(
        `${r.lang.padEnd(6)}${info.english.padEnd(12)}${String(r.catalogKeys).padStart(7)}${String(r.catalogMissing.length).padStart(10)}${String(r.wordsLines).padStart(9)}${String(r.problems.length).padStart(8)}`,
      );
    }
    for (const r of reports) {
      if (r.problems.length > 0) {
        console.log(`\nBROKEN in ${r.lang}:`);
        for (const p of r.problems.slice(0, full ? undefined : 30)) console.log(`  [${p.source}] ${p.key.slice(0, 80)} — ${p.what}`);
        if (!full && r.problems.length > 30) console.log(`  … ${r.problems.length - 30} more (use --full)`);
      }
      if (only && r.catalogMissing.length > 0) {
        console.log(`\nMissing in ${r.lang} (reads English):`);
        for (const k of r.catalogMissing.slice(0, full ? undefined : 40)) console.log(`  ${k}`);
        if (!full && r.catalogMissing.length > 40) console.log(`  … ${r.catalogMissing.length - 40} more (use --full)`);
      }
    }
    console.log(broken === 0 ? '\nNothing broken. Missing keys are not errors: they read English.' : `\n${broken} broken line(s).`);
  }
  process.exit(broken === 0 ? 0 : 1);
}

void main();
