import { monthName, spelledDate, weekdayName } from '@dk/shared';
import { DEALER_LANGUAGES, isBaseLang } from '@dk/shared/types';

import type { Lang } from '@/store/lang';

/**
 * Dates and clock times as words, in the reader's language — one place, so every
 * screen speaks the same way and no language is an afterthought in a ternary.
 *
 * Hindi, Hinglish and English go through `Intl`, exactly as before. EVERY OTHER LANGUAGE IS
 * SPELLED BY HAND from the language registry (`DEALER_LANGUAGES[lang].calendar`, through
 * `@dk/shared` `monthName`, `weekdayName`, `spelledDate`) and never asks `Intl` for its locale:
 *  - a cheap phone with a stripped-down WebView can lack that language's date data, and then
 *    `Intl` quietly prints the date in English;
 *  - CLDR's own order for some languages is month first ("ନଭେମ୍ବର 14") where a pump owner says
 *    "14 ନଭେମ୍ବର";
 *  - the digits must be Latin 0-9 (the house rule for every language).
 * The clock stays the Latin "3:40 pm" (what Hindi readers see too): a bubble's
 * time is one short, glanceable thing and carries no words to get wrong.
 */

/** True where the date is spelled from the registry's calendar rather than asked of `Intl`. */
function isSpelled(lang: Lang): boolean {
  return !isBaseLang(lang);
}

/** The `Intl` locale for the Latin-digit parts of a reader's dates (Odia reads en-IN's clock). */
export function dateLocale(lang: Lang): 'hi-IN' | 'en-IN' {
  return lang === 'hi' ? 'hi-IN' : 'en-IN';
}

export interface MomentOptions {
  /** "Saturday" / "शनिवार" / "ଶନିବାର" / "শনিবার". */
  weekday?: boolean;
  day?: boolean;
  /** "Nov" and "November" are both "ନଭେମ୍ବର" in Odia (and in the other spelled languages): no short month names. */
  month?: 'short' | 'long';
  year?: boolean;
  /** Add the clock, "3:40 pm". */
  time?: boolean;
  /** Read the moment in this zone ("UTC", "Asia/Kolkata"). Default: the phone's own. */
  timeZone?: string;
}

interface Calendar {
  year: number;
  /** 0 = January. */
  month: number;
  day: number;
  /** 0 = Sunday. */
  weekday: number;
}

const WEEKDAY_OF: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** The year/month/day/weekday of a moment in a zone (the phone's own when none is given). */
function calendarOf(d: Date, timeZone?: string): Calendar {
  if (timeZone === 'UTC') {
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth(),
      day: d.getUTCDate(),
      weekday: d.getUTCDay(),
    };
  }
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        weekday: 'short',
      }).formatToParts(d);
      const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
      const weekday = WEEKDAY_OF[get('weekday')];
      const year = Number(get('year'));
      const month = Number(get('month')) - 1;
      const day = Number(get('day'));
      if (weekday !== undefined && Number.isFinite(year) && month >= 0 && day > 0) {
        return { year, month, day, weekday };
      }
    } catch {
      // No such zone on this phone: read the moment in the phone's own.
    }
  }
  return { year: d.getFullYear(), month: d.getMonth(), day: d.getDate(), weekday: d.getDay() };
}

/** The clock of a moment, "3:40 pm", Latin digits, in the reader's language. */
export function clockWords(d: Date, lang: Lang, timeZone?: string): string {
  return d.toLocaleTimeString(dateLocale(lang), {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    ...(timeZone ? { timeZone } : {}),
  });
}

/** The date part of a spelled-language moment, in the order people say it ("14 ନଭେମ୍ବର 2026"). */
function spelledDateWords(lang: Lang, c: Calendar, o: MomentOptions): string {
  const bits: string[] = [];
  if (o.day && o.month) {
    bits.push(spelledDate(lang, c.day, c.month, o.year ? c.year : undefined));
  } else if (o.month) {
    const month = monthName(lang, c.month);
    bits.push(o.year ? `${month} ${c.year}` : month);
  } else if (o.day) {
    bits.push(String(c.day));
  } else if (o.year) {
    bits.push(String(c.year));
  }
  if (o.weekday) bits.unshift(weekdayName(lang, c.weekday));
  return bits.join(', ');
}

/**
 * A moment as words in `lang`: "14 Nov 2026, 3:40 pm" · "14 नव॰ 2026, 3:40 pm" ·
 * "14 ନଭେମ୍ବର 2026, 3:40 pm" · "14 নভেম্বর 2026, 3:40 pm". Each part is asked for by name, so one function covers
 * "Saturday", "5 Nov", "October 2026" and a receipt's date and time.
 */
export function momentWords(d: Date, lang: Lang, o: MomentOptions): string {
  if (isSpelled(lang)) {
    const date = spelledDateWords(lang, calendarOf(d, o.timeZone), o);
    if (!o.time) return date;
    const clock = clockWords(d, lang, o.timeZone);
    return date ? `${date}, ${clock}` : clock;
  }
  return new Intl.DateTimeFormat(dateLocale(lang), {
    ...(o.weekday ? { weekday: 'long' as const } : {}),
    ...(o.day ? { day: 'numeric' as const } : {}),
    ...(o.month ? { month: o.month } : {}),
    ...(o.year ? { year: 'numeric' as const } : {}),
    ...(o.time ? { hour: 'numeric' as const, minute: '2-digit' as const, hour12: true } : {}),
    ...(o.timeZone ? { timeZone: o.timeZone } : {}),
  }).format(d);
}

/** The collation locale for sorting names in the reader's own alphabet. */
export function collatorLocale(lang: Lang): string {
  if (lang === 'hi') return 'hi';
  if (lang === 'hl' || lang === 'en') return 'en';
  // 'bn-IN' -> 'bn': the collation of its own alphabet (a phone without it sorts as English).
  return DEALER_LANGUAGES[lang].locale.slice(0, 2);
}
