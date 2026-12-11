import { describe, expect, it } from 'vitest';

import { withoutIsolates } from '@/test/text';
import type { CalibrationClaimData, ElectricalAuditData, MockDrillData } from '@dk/shared/types';

import { nozzleLine, view as calibration } from './calibration_claim';
import { view as electrical } from './electrical_audit';
import { view as drill } from './mock_drill';

/**
 * Where the unit words and day parts reach a sentence. A line asked for by template reads in the reader's language
 * when the table holds it; a sentence with no line of its own (a share line, a headline) keeps its English frame, and
 * a unit or a clock put into it stays English too, so one line never mixes the two. Hindi, Hinglish and English
 * are untouched.
 */
const claim: CalibrationClaimData = {
  kind: 'calibration_claim',
  v: 1,
  financialYear: '2026-27',
  nozzleCount: 12,
  nozzlesIncluded: 12,
  totalAmount: 12600,
  amountPerNozzle: 1050,
  reference: '99120',
  filedAt: '2026-11-24T08:00:00.000Z',
  units: [{ serial: 'DU-101', make: 'Gilbarco', nozzles: 12, included: true }],
};

describe('calibration claim: the nozzle line and the headline read in the language of the table', () => {
  it('Urdu and Tamil read their own words, with the figures as given', () => {
    expect(withoutIsolates(nozzleLine(claim, 'ur'))).toBe('12 نوزل کے لیے (₹1,050 فی کس)');
    expect(withoutIsolates(calibration.headline(claim, 'ur'))).toBe('سبسڈی کلیم فائل ہوا ₹12,600، 12 نوزل');
    expect(withoutIsolates(nozzleLine(claim, 'ta'))).toBe('12 நோசில்கள் க்கு (ஒவ்வொன்றுக்கும் ₹1,050)');
  });

  it('English, Hindi and Hinglish read as before', () => {
    expect(nozzleLine(claim, 'en')).toBe('for 12 nozzles (₹1,050 each)');
    expect(nozzleLine(claim, 'hi')).toBe('12 नोज़ल के लिए (हर नोज़ल ₹1,050)');
    expect(nozzleLine(claim, 'hl')).toBe('12 nozzle ke liye (har nozzle ₹1,050)');
    expect(calibration.headline(claim, 'en')).toBe('Subsidy claim filed ₹12,600, 12 nozzles');
    expect(calibration.headline({ ...claim, nozzlesIncluded: 1 }, 'en')).toBe('Subsidy claim filed ₹12,600, 1 nozzle');
  });
});

describe('share lines and headlines', () => {
  const audit: ElectricalAuditData = {
    kind: 'electrical_audit',
    v: 1,
    outcome: 'submitted',
    pointsTotal: 6,
    audits: [{ auditNo: 'EA/1', auditDate: '2026-11-20', points: 6, submitted: true }],
  } as unknown as ElectricalAuditData;

  it('the electrical audit share line reads its points in the language of its other parts', () => {
    expect(withoutIsolates(electrical.share(audit, 'ur')).split('\n')[1]).toBe('آڈٹ EA/1 (2026-11-20): 6 پوائنٹ, محفوظ ہوا، تصدیق نہیں ہوئی');
    expect(electrical.share(audit, 'en').split('\n')[1]).toBe('Audit EA/1 (2026-11-20): 6 points, Saved, not confirmed');
  });

  const drillData = {
    kind: 'mock_drill',
    v: 1,
    stage: 'filed',
    drillDate: '2026-11-24',
    startTime: '06:45',
    allClear: '2026-11-24T01:20:00.000Z',
    durationMinutes: 35,
    personsPresent: 4,
    photos: [],
    rows: [],
  } as unknown as MockDrillData;

  it('the mock drill headline and share read English units and clock for an Urdu reader, as before', () => {
    const ur = withoutIsolates(drill.share(drillData, 'ur'));
    const en = withoutIsolates(drill.share(drillData, 'en'));
    expect(ur).not.toMatch(/منٹ|صبح|شام|رات|دوپہر/);
    expect(ur.split('\n').slice(1)).toEqual(en.split('\n').slice(1));
    expect(withoutIsolates(drill.headline(drillData, 'ur'))).toMatch(/35 min$/);
  });

  it('Hindi keeps its own frame and units in the same lines', () => {
    expect(withoutIsolates(drill.headline(drillData, 'hi'))).toMatch(/35 मिनट$/);
    expect(withoutIsolates(drill.share(drillData, 'hi'))).toContain('शुरू: सुबह 6:45');
  });
});
