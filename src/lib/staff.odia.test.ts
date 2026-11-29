import { describe, expect, it } from 'vitest';

import { pick } from '@/lib/i18n';
import { buildDraftLines } from '@/lib/staff';
import type {
  EffectiveWorkItem,
  StaffPointDraftEntry,
  StaffPointDraftLineItem,
} from '@dk/shared/types';

/**
 * The draft a dealer reviews before submitting names every work in the reader's
 * language, Odia (ଓଡ଼ିଆ) included — from the dealer's own work list while it is
 * loaded, and from the server's last answer when it is not (offline after a reload).
 */

const WORK = {
  code: 'toilets-clean',
  srNo: 5,
  labelEn: 'Clean the toilets',
  labelHi: 'शौचालय की सफाई',
  labelOr: 'ଶୌଚାଳୟ ସଫା କରିବା',
  points: 17,
  distribution: 'SPLIT',
  pricingMode: 'labour',
  domain: 'cleaning',
  requiresApproval: false,
  active: true,
  source: 'default',
} as EffectiveWorkItem;

const ENTRY = { employeeId: 'e1', workItemCode: 'toilets-clean' } as StaffPointDraftEntry;

describe('buildDraftLines — the Odia name of a work', () => {
  it('carries the Odia name from the work list, and `pick` gives it to an Odia reader only', () => {
    const [line] = buildDraftLines([ENTRY], [WORK], [{ id: 'e1', name: 'Ramesh' }]);
    expect(line!.labelOr).toBe('ଶୌଚାଳୟ ସଫା କରିବା');
    expect(pick('or', line!.labelEn, line!.labelHi, line!.labelOr)).toBe('ଶୌଚାଳୟ ସଫା କରିବା');
    expect(pick('hi', line!.labelEn, line!.labelHi, line!.labelOr)).toBe('शौचालय की सफाई');
    expect(pick('en', line!.labelEn, line!.labelHi, line!.labelOr)).toBe('Clean the toilets');
    expect(pick('hl', line!.labelEn, line!.labelHi, line!.labelOr)).toBe('Clean the toilets');
  });

  it('falls back to the server\'s last Odia name when the work list is not loaded yet', () => {
    const fallback = [
      {
        employeeId: 'e1',
        employeeName: 'Ramesh',
        workItemCode: 'toilets-clean',
        workLabelEn: 'Clean the toilets',
        workLabelHi: 'शौचालय की सफाई',
        workLabelOr: 'ଶୌଚାଳୟ ସଫା କରିବା',
        distribution: 'SPLIT',
        basePoints: 17,
        points: 17,
      },
    ] as unknown as StaffPointDraftLineItem[];
    const [line] = buildDraftLines([ENTRY], [], [], fallback);
    expect(line!.labelOr).toBe('ଶୌଚାଳୟ ସଫା କରିବା');
  });

  it('an Odia reader of a work with no Odia name reads its English one', () => {
    const { labelOr, ...older } = WORK;
    void labelOr;
    const [line] = buildDraftLines([ENTRY], [older as EffectiveWorkItem], [{ id: 'e1', name: 'Ramesh' }]);
    expect(line!.labelOr).toBeUndefined();
    expect(pick('or', line!.labelEn, line!.labelHi, line!.labelOr)).toBe('Clean the toilets');
  });
});
