/** How the Tank Hisaab report writes its figures. */
import { rtlReady } from '@/lib/textDir';
import type { Lang } from '@/store/lang';
import { isRtl, type TankHisaabData } from '@dk/shared/types';

import type { Words } from '../types';

import { fill as fillWords, litres } from './_fmtTankerMoney';

/** A figure or a date keeps its own order inside an Urdu sentence. */
export const ltr = (text: string, lang: Lang): string => (isRtl(lang) ? rtlReady(text) : text);

export function fill(w: Words, lang: Lang, vars: Record<string, string>): string {
  return fillWords(w, lang, Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, ltr(v, lang)])));
}

/** "+48 L" for fuel over the sum, "−91 L" for fuel missing from it. `shortL` counts the other way. */
export function signedGap(d: Pick<TankHisaabData, 'shortL'>): string {
  const over = -Math.round(d.shortL);
  return `${over > 0 ? '+' : over < 0 ? '−' : ''}${litres(Math.abs(over))}`;
}
