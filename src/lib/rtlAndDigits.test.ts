import { describe, expect, it } from 'vitest';

import { dayWords as kavachDay } from '@/features/kavach/kavachView';
import { dayWords as reportDay } from '@/features/reports/reportView';
import { todayHeading } from '@/features/today/todayView';

/** Any digit that is not 0-9: Arabic-Indic, Persian, Bengali, Devanagari, Odia... */
const NON_LATIN_DIGIT = /[^\D0-9]/u;

describe('dates carry Latin digits in every language', () => {
  it.each(['ur', 'bn', 'mr', 'or', 'ta', 'gu', 'kn', 'ml', 'pa', 'te'] as const)('%s', (lang) => {
    for (const text of [
      todayHeading('2026-12-04', lang),
      kavachDay('2026-12-04T05:00:00Z', lang),
      reportDay('2026-12-04', lang),
    ]) {
      expect(text).toMatch(/4/);
      expect(NON_LATIN_DIGIT.test(text)).toBe(false);
    }
  });

  it('keeps Hindi, Hinglish and English exactly as Intl writes them', () => {
    expect(todayHeading('2026-12-04', 'en')).toBe(
      new Date(Date.UTC(2026, 11, 4)).toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      }),
    );
    expect(todayHeading('2026-12-04', 'hi')).toBe(
      new Date(Date.UTC(2026, 11, 4)).toLocaleDateString('hi-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      }),
    );
    expect(reportDay('2026-12-04', 'hl')).toBe(
      new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }).format(
        new Date('2026-12-04T12:00:00+05:30'),
      ),
    );
  });
});
