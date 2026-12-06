import { afterEach, describe, expect, it } from 'vitest';

import { registerWords, unregisterWords } from '@dk/shared';

import { scenarioGloss } from './chat/MockDrill/mockDrillView';
import { stateLabel } from './setup/cardView';

/**
 * Lines that had Hindi (or Odia) and no English sentence a language could key on now have one.
 * Hindi, Hinglish, English and Odia readers must see exactly what they saw before.
 */
describe('mock-drill gloss and state names', () => {
  afterEach(() => {
    unregisterWords('bn');
    unregisterWords('ta');
  });

  it('read the same as before for Hindi, Hinglish, English and Odia', () => {
    expect(scenarioGloss('e1', 'hi')).toBe('फ़्लैंज, पाइप या वाल्व से तेल का रिसाव');
    expect(scenarioGloss('e1')).toBe(scenarioGloss('e1', 'hi'));
    expect(scenarioGloss('e1', 'en')).toBeNull();
    expect(scenarioGloss('e1', 'hl')).toBeNull();
    expect(scenarioGloss('e1', 'or')).toContain('ଲିକେଜ୍');
    expect(scenarioGloss('e14', 'or')).toBeNull();
    expect(stateLabel('06', 'hi')).toBe('हरियाणा (Haryana)');
    expect(stateLabel('06', 'en')).toBe('Haryana');
    expect(stateLabel('06', 'hl')).toBe('Haryana');
  });

  it('give another language an English sentence to translate, and nothing until it is written', () => {
    expect(scenarioGloss('e1', 'bn')).toBeNull();
    registerWords('bn', { 'Oil leaking from a flange, pipe or valve': 'BN-GLOSS', Haryana: 'BN-HARYANA' });
    expect(scenarioGloss('e1', 'bn')).toBe('BN-GLOSS');
    expect(scenarioGloss('e999', 'bn')).toBeNull();
    expect(stateLabel('06', 'bn')).toBe('BN-HARYANA');
    expect(stateLabel('07', 'bn')).toBe('Delhi');
  });
});
