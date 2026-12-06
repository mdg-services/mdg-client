import { afterEach, describe, expect, it } from 'vitest';

import { overlayWord, registerWords, unregisterWords } from '@dk/shared';

describe('the words overlay reads a sentence with values through a key with holes', () => {
  afterEach(() => unregisterWords('zz'));

  it('fills the holes from the sentence the code built', () => {
    registerWords('zz', {
      'We have sent the Daily Sales Report for {date}. Open it with the button.': 'ZZ {date} ZZ',
      '{n} tankers are coming today: {fuels}': 'ZZ {fuels} / {n}',
    });
    expect(overlayWord('zz', 'We have sent the Daily Sales Report for 4 Dec. Open it with the button.')).toBe('ZZ 4 Dec ZZ');
    expect(overlayWord('zz', '2 tankers are coming today: Diesel 12 KL · Petrol 8 KL')).toBe('ZZ Diesel 12 KL · Petrol 8 KL / 2');
  });

  it('still answers an exact key first, hole text and all', () => {
    registerWords('zz', {
      'The report for {date} is ready and we are checking it.': 'EXACT',
      'The report for {x} is ready and we are checking it.': 'TEMPLATE',
    });
    expect(overlayWord('zz', 'The report for {date} is ready and we are checking it.')).toBe('EXACT');
  });

  it('leaves a sentence that matches nothing, and a key with almost no fixed text, alone', () => {
    registerWords('zz', { '{a} {b}': 'BROAD', 'Pay {amount} by {day}.': 'ZZ' });
    expect(overlayWord('zz', 'Anything at all')).toBeUndefined();
    expect(overlayWord('zz', 'Pay 100 by Monday.')).toBeUndefined(); // too little fixed text to trust
  });

  it('does not use a translation whose hole the sentence cannot fill', () => {
    registerWords('zz', { 'Your bill of {amount} is due on {day}.': 'ZZ {amount} {nothere}' });
    expect(overlayWord('zz', 'Your bill of 100 is due on Monday.')).toBeUndefined();
  });

  it('forgets what it learned when the table is replaced', () => {
    registerWords('zz', { 'Your bill of {amount} is due on {day}.': 'ONE {amount}' });
    expect(overlayWord('zz', 'Your bill of 100 is due on Monday.')).toBe('ONE 100');
    registerWords('zz', { 'Your bill of {amount} is due on {day}.': 'TWO {day}' });
    expect(overlayWord('zz', 'Your bill of 100 is due on Monday.')).toBe('TWO Monday');
  });
});
