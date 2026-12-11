import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { registerWords, unregisterWords } from '@dk/shared';

import {
  PhotoFrame,
  addDays,
  fmtClock,
  fmtDay,
  fmtDayTime,
  fmtDays,
  fmtMinutes,
  fmtNozzles,
  fmtNum,
  fmtPoints,
  fmtRs,
  fmtSeconds,
  istOf,
  photoUrl,
} from './_paperwork';
import { signedPhoto } from './_paperwork.fixtures';

/** The lines the Urdu and Tamil tables hold for the unit and day-part templates (as written in shared/src/words). */
const UR: Record<string, string> = {
  '{n} day': '{n} دن',
  '{n} days': '{n} دن',
  '{n} nozzle': '{n} نوزل',
  '{n} nozzles': '{n} نوزل',
  '{n} point': '{n} پوائنٹ',
  '{n} points': '{n} پوائنٹ',
  '{n} min': '{n} منٹ',
  '{n} s': '{n} سیکنڈ',
  'morning {time}': 'صبح {time}',
  'afternoon {time}': 'دوپہر {time}',
  'evening {time}': 'شام {time}',
  'night {time}': 'رات {time}',
};

describe('the unit and day-part words, in the reader’s own language', () => {
  afterEach(() => {
    unregisterWords('ur');
    unregisterWords('ta');
  });

  it('English, Hindi and Hinglish read exactly as before', () => {
    expect(fmtDays(1, 'en')).toBe('1 day');
    expect(fmtDays(3, 'en')).toBe('3 days');
    expect(fmtDays(3, 'hi')).toBe('3 दिन');
    expect(fmtDays(3, 'hl')).toBe('3 din');
    expect(fmtNozzles(1, 'en')).toBe('1 nozzle');
    expect(fmtNozzles(12, 'en')).toBe('12 nozzles');
    expect(fmtNozzles(12, 'hi')).toBe('12 नोज़ल');
    expect(fmtNozzles(12, 'hl')).toBe('12 nozzle');
    expect(fmtPoints(1, 'en')).toBe('1 point');
    expect(fmtPoints(1234, 'en')).toBe('1,234 points');
    expect(fmtPoints(6, 'hi')).toBe('6 पॉइंट');
    expect(fmtMinutes(30, 'en')).toBe('30 min');
    expect(fmtMinutes(30, 'hi')).toBe('30 मिनट');
    expect(fmtSeconds(75, 'en')).toBe('1 min 15 s');
    expect(fmtSeconds(75, 'hi')).toBe('1 मिनट 15 सेकंड');
    expect(fmtClock('14:05', 'en')).toBe('2:05 pm');
    expect(fmtClock('14:05', 'hl')).toBe('2:05 pm');
    expect(fmtClock('17:30', 'hi')).toBe('शाम 5:30');
  });

  it('a language with the lines reads its own words, with the figures as given', () => {
    registerWords('ur', UR);
    expect(fmtDays(1, 'ur')).toBe('1 دن');
    expect(fmtDays(14, 'ur')).toBe('14 دن');
    expect(fmtNozzles(1234, 'ur')).toBe('1,234 نوزل');
    expect(fmtPoints(6, 'ur')).toBe('6 پوائنٹ');
    expect(fmtMinutes(30, 'ur')).toBe('30 منٹ');
    expect(fmtSeconds(45, 'ur')).toBe('45 سیکنڈ');
    expect(fmtSeconds(75, 'ur')).toBe('1 منٹ 15 سیکنڈ');
    expect(fmtSeconds(120, 'ur')).toBe('2 منٹ');
    expect(fmtClock('06:45', 'ur')).toBe('صبح 6:45');
    expect(fmtClock('13:05', 'ur')).toBe('دوپہر 1:05');
    expect(fmtClock('17:30', 'ur')).toBe('شام 5:30');
    expect(fmtClock('21:10', 'ur')).toBe('رات 9:10');
    expect(fmtClock('02:00', 'ur')).toBe('رات 2:00');
  });

  it('a language with no lines reads the English it read before, and other languages are not touched', () => {
    registerWords('ur', UR);
    expect(fmtDays(3, 'ta')).toBe('3 days');
    expect(fmtNozzles(12, 'ta')).toBe('12 nozzles');
    expect(fmtMinutes(30, 'ta')).toBe('30 min');
    expect(fmtSeconds(75, 'ta')).toBe('1 min 15 s');
    expect(fmtClock('14:05', 'ta')).toBe('2:05 pm');
    expect(fmtDays(3, 'en')).toBe('3 days');
    expect(fmtClock('14:05', 'en')).toBe('2:05 pm');
  });

  it('a table with only one of the two lines (day, not days) reads English for the other, never a half sentence', () => {
    registerWords('ta', { '{n} day': '{n} நாள்' });
    expect(fmtDays(1, 'ta')).toBe('1 நாள்');
    expect(fmtDays(3, 'ta')).toBe('3 days');
  });
});

describe('paperwork helpers: dates, times, money', () => {
  it('writes a day in the reader’s language', () => {
    expect(fmtDay('2026-11-24', 'en')).toBe('24 Nov');
    expect(fmtDay('2026-11-24', 'hl')).toBe('24 Nov');
    expect(fmtDay('2026-11-24', 'hi')).toBe('24 नवंबर');
    expect(fmtDay('2026-11-24', 'en', true)).toBe('24 Nov 2026');
    expect(fmtDay(null, 'en')).toBe('');
    expect(fmtDay('soon', 'en')).toBe('soon');
  });

  it('counts calendar days across a month and a year end', () => {
    expect(addDays('2026-11-24', -13)).toBe('2026-11-11');
    expect(addDays('2026-01-03', -5)).toBe('2025-12-29');
    expect(addDays('2026-02-27', 3)).toBe('2026-03-02');
  });

  it('reads an instant as an Indian day and time', () => {
    // 20:00 UTC on the 23rd is 01:30 on the 24th in India.
    expect(istOf('2026-11-23T20:00:00.000Z')).toEqual({ day: '2026-11-24', time: '01:30' });
    expect(istOf('nonsense')).toBeNull();
    expect(fmtDayTime('2026-11-24T08:35:00.000Z', 'en')).toBe('24 Nov, 2:05 pm');
  });

  it('writes the clock the way each reader says it', () => {
    expect(fmtClock('11:00', 'en')).toBe('11:00 am');
    expect(fmtClock('00:15', 'en')).toBe('12:15 am');
    expect(fmtClock('12:00', 'hl')).toBe('12:00 pm');
    expect(fmtClock('14:05', 'en')).toBe('2:05 pm');
    expect(fmtClock('11:00', 'hi')).toBe('सुबह 11:00');
    expect(fmtClock('17:30', 'hi')).toBe('शाम 5:30');
  });

  it('groups rupees the Indian way', () => {
    expect(fmtNum(124000)).toBe('1,24,000');
    expect(fmtRs(12600, 'en')).toBe('₹12,600');
    expect(fmtRs(12600, 'hi')).toBe('₹12,600');
  });

  it('says seconds as seconds, then as minutes', () => {
    expect(fmtSeconds(45, 'en')).toBe('45 s');
    expect(fmtSeconds(75, 'en')).toBe('1 min 15 s');
    expect(fmtSeconds(120, 'en')).toBe('2 min');
    expect(fmtSeconds(45, 'hi')).toBe('45 सेकंड');
  });
});

describe('paperwork helpers: photos', () => {
  it('finds the signed copy of a photo by its storage key', () => {
    const report = { attachments: [signedPhoto('k/outside.jpg', 'https://signed/o'), signedPhoto('k/inside.jpg', 'https://signed/i')] };
    expect(photoUrl(report, 'k/inside.jpg')).toBe('https://signed/i');
    expect(photoUrl(report, 'k/gone.jpg')).toBeUndefined();
    expect(photoUrl({ attachments: [] }, 'k/inside.jpg')).toBeUndefined();
  });

  it('shows the picture with its label as the alt text', () => {
    render(<PhotoFrame src="https://signed/o" label="Outside photo" size={156} lang="en" />);
    expect(screen.getByAltText('Outside photo')).toHaveAttribute('src', 'https://signed/o');
  });

  it('shows a calm box when there is no address', () => {
    render(<PhotoFrame src={undefined} label="Outside photo" size={156} lang="en" />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('Photo is not shown here')).toBeInTheDocument();
    expect(screen.getByText('Outside photo')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('says the photo did not open and offers Try again when the picture fails', () => {
    render(<PhotoFrame src="https://signed/broken" label="Inside photo" size={156} lang="en" />);
    fireEvent.error(screen.getByAltText('Inside photo'));
    expect(screen.getByText('Photo did not open')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByAltText('Inside photo')).toBeInTheDocument();
  });
});
