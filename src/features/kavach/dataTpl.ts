import { monthNames, overlayWord, tpl, type KavachDataTpl } from '@dk/shared';

import { hasTemplateLine } from '@/lib/templateWords';
import type { Lang } from '@/store/lang';

/**
 * A Kavach data point's line in the reader's language from its stored named template, or null when it cannot be: Hindi,
 * Hinglish and English read `dataHi` / `dataEn` as before; another language (Odia included) reads the table's line when it
 * has one and every value could be written in it (a day in its own month names, with its year when it is an expiry or filing date; a name by its own line), else null and the
 * screen reads what it always read.
 */
export function dataTplLine(data: KavachDataTpl | null | undefined, lang: Lang): string | null {
  if (!data || lang === 'en' || lang === 'hi' || lang === 'hl') return null;
  const values: Record<string, string | number> = { ...data.v };
  for (const hole of data.days ?? []) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(values[hole] ?? ''));
    if (m) values[hole] = `${Number(m[3])} ${monthNames(lang)[Number(m[2]) - 1] ?? ''}`;
  }
  // A date that matters (an expiry, a filing day) keeps its year: "15 <month> 2025".
  for (const hole of data.fullDays ?? []) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(values[hole] ?? ''));
    if (m) values[hole] = `${Number(m[3])} ${monthNames(lang)[Number(m[2]) - 1] ?? ''} ${m[1]}`;
  }
  for (const hole of data.words ?? []) {
    const own = overlayWord(lang, String(values[hole] ?? ''));
    if (own === undefined) return null;
    values[hole] = own;
  }
  return hasTemplateLine(lang, data.t, values) ? tpl(lang, data.t, values) : null;
}
