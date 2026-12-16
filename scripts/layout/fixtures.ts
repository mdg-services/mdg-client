/**
 * The Today data the layout check draws (scripts/layoutCheck.mjs). Built from a real answer of the
 * local test pump (feed.seed.json, kavach.seed.json), then set to known figures so the page looks
 * the same on every run:
 *
 * - `owner`: the owner's own phone on 14 Dec 2026 (three fuels, ₹10,64,004.70 due tomorrow, a
 *   delivered tanker), the screen the cards were redesigned against.
 * - `stress`: the longest figures and the most facts a card can be given (a crore-sized due, four
 *   fuels, three fuels out of limit, missed water checks, a long tanker number). Nothing may spill
 *   out of a card even here.
 */
import { serviceLabel } from '@dk/shared';
import type { DealerService, GuideVideoListItem, KavachDealerView, ReportDetail, TodayFeed, TodayReport } from '@dk/shared/types';
import type { CatalogService } from '@/features/help/ServiceCatalog';
import type { Lang } from '@/store/lang';

import { loadPlanData, salesData, variationData, variationBlock } from '@/features/reports/kinds/dsr_sales/fixtures';

import feedSeed from './feed.seed.json';
import kavachSeed from './kavach.seed.json';

type AnyReport = TodayFeed['reports'][number];
type Data = Record<string, unknown>;

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function edit(feed: TodayFeed, kind: string, day: string, change: (data: Data) => void): void {
  const report = feed.reports.find((r) => r.kind === kind) as AnyReport | undefined;
  if (!report) throw new Error(`the seed has no ${kind} report`);
  report.day = day;
  change((report as unknown as { data: Data }).data);
}

const tanks = (fuelKey: string, litres: number[], dead = 0) => ({
  fuelKey,
  prodCode: '100',
  totalL: litres.reduce((a, b) => a + b, 0),
  tanksRead: litres.length,
  tanksNoReading: dead,
  tanks: [
    ...litres.map((l, i) => ({ tankNo: i + 1, litres: l, waterL: 0, at: '2026-12-11T16:30:00.000Z', gaugeOk: true })),
    ...Array.from({ length: dead }, (_, i) => ({ tankNo: 9 + i, litres: null, waterL: null, at: '2026-12-11T16:30:00.000Z', gaugeOk: false })),
  ],
});

const variationOf = (key: string, variationL: number, tone: 'ok' | 'low' | 'high') => ({
  key,
  tankNos: [1],
  variation: {
    tone,
    variationL,
    permissibleL: 420,
    offL: tone === 'ok' ? 0 : variationL - (tone === 'low' ? -420 : 310),
    lowEdgeL: -420,
    highEdgeL: 310,
    band: { stockPct: 4, stockL: 310, leakPct: 0.5, leakL: 110, leakApplies: true },
    sinceDate: '2026-10-12',
    receiptSinceL: 120000,
    testSinceL: 640,
  },
});

function waterDay(total: number, done: number) {
  return (data: Data) => {
    Object.assign(data, {
      businessDate: '2026-12-12',
      dayState: 'finished',
      totalSlots: total,
      recordedSlots: done,
      missedSlots: total - done,
      openSlots: 0,
      compliancePercent: Math.round((done / total) * 100),
      slots: Array.from({ length: total }, (_, i) => ({
        label: `${i * 2}-${i * 2 + 2}`,
        startMin: i * 120,
        endMin: i * 120 + 120,
        state: i < done ? 'recorded' : 'missed',
        byService: true,
        updatedOn: '2026-12-12',
      })),
    });
  };
}

export function ownerFeed(): TodayFeed {
  const feed = clone(feedSeed) as unknown as TodayFeed;
  // The owner's pump has no tanker plan: the tanker card is the delivered order.
  feed.reports = feed.reports.filter((r) => r.kind !== 'load_plan');
  edit(feed, 'stock_check', '2026-12-14', (d) => {
    Object.assign(d, {
      readingAt: '2026-12-11T16:30:00.000Z',
      capturedAt: '2026-12-11T16:30:00.000Z',
      stale: true,
      fuels: [tanks('MS', [3427]), tanks('XP', [1543]), tanks('HSD', [9000, 6553], 1)],
      cover: null,
    });
  });
  edit(feed, 'credit_dod', '2026-12-13', (d) => {
    Object.assign(d, {
      asOf: '2026-12-13',
      verdict: 'due_soon',
      money: { amount: 1064004.7, dueAmount: 1064004.7, date: '2026-12-15', daysLeft: 1, dateIsApprox: false, daysIsMinimum: false, deadlines: null },
    });
  });
  edit(feed, 'dsr_variation', '2026-12-12', (d) => {
    Object.assign(d, { businessDate: '2026-12-12', products: [variationOf('MS', -120, 'ok'), variationOf('XP', 40, 'ok'), variationOf('HSD', -200, 'ok')] });
  });
  edit(feed, 'water_ingress', '2026-12-12', waterDay(3, 3));
  edit(feed, 'fuel_order', '2026-12-12', (d) => {
    Object.assign(d, {
      event: 'closed_on_portal',
      stage: 'closed',
      ttNo: 'BR09GA9598',
      deliveryDay: '2026-12-12',
      lines: [{ product: 'HSD', material: 'HIGH SPEED DIESEL', kl: 18 }],
      totalKl: 18,
    });
  });
  return feed;
}

export function stressFeed(): TodayFeed {
  const feed = ownerFeed();
  edit(feed, 'stock_check', '2026-12-14', (d) => {
    Object.assign(d, { fuels: [tanks('MS', [21_427, 20_000]), tanks('XP', [11_543]), tanks('HSD', [29_000, 28_553], 2), tanks('XG', [7_200])] });
  });
  edit(feed, 'credit_dod', '2026-12-14', (d) => {
    Object.assign(d, {
      verdict: 'overdue',
      money: { amount: 12_345_678.9, dueAmount: 12_345_678.9, date: '2026-11-27', daysLeft: -17, dateIsApprox: false, daysIsMinimum: false, deadlines: null },
    });
  });
  edit(feed, 'dsr_variation', '2026-12-12', (d) => {
    Object.assign(d, { products: [variationOf('HSD', -12_520, 'low'), variationOf('MS', 4_310, 'high'), variationOf('XP', -980, 'low')] });
  });
  edit(feed, 'water_ingress', '2026-12-12', waterDay(12, 7));
  edit(feed, 'fuel_order', '2026-12-12', (d) => {
    Object.assign(d, {
      event: 'tanker_assigned',
      stage: 'tanker_assigned',
      ttNo: 'MH12AB12345678',
      deliveryDay: '2026-12-16',
      lines: [
        { product: 'HSD', material: 'HIGH SPEED DIESEL', kl: 12 },
        { product: 'MS', material: 'MOTOR SPIRIT', kl: 8 },
      ],
      totalKl: 20,
    });
  });
  return feed;
}

export function kavachView(): KavachDealerView {
  return clone(kavachSeed) as unknown as KavachDealerView;
}

export function guides(): GuideVideoListItem[] {
  return [
    {
      id: 'svc_fuel_orders',
      title: { en: 'Fuel orders from the chat', hi: 'चैट से ईंधन ऑर्डर', hl: 'Chat se fuel order' },
      summary: { en: 'Order fuel by writing in the chat.', hi: 'चैट में लिखकर ईंधन मंगाएँ।' },
      durationMs: 86_000,
      service: 'fuel_orders',
      available: true,
      posterUrl: null,
    },
    {
      id: 'add_manager',
      title: { en: 'Add your manager', hi: 'अपने मैनेजर को जोड़ें', hl: 'Apne manager ko jodein' },
      summary: { en: 'Give your manager their own sign-in.', hi: 'मैनेजर को अपना साइन-इन दें।' },
      durationMs: 69_000,
      service: null,
      available: true,
      posterUrl: null,
    },
  ];
}

/** The daily DSR message as the server sends it: one report carrying both sheets, tagged as the variation. */
export function dsrDetail(): ReportDetail {
  const sales = salesData().products;
  const data = variationData({
    sheets: ['variation', 'sales'],
    products: [
      { key: 'HSD', tankNos: [4, 6, 8], variation: variationBlock({ tone: 'ok', variationL: -200 }), sales: sales[0]!.sales },
      { key: 'MS', tankNos: [1], variation: variationBlock(), sales: sales[1]!.sales },
    ],
  });
  return {
    id: 'dsr1',
    kind: 'dsr_variation',
    status: 'ok',
    day: '2026-11-23',
    sentAt: '2026-11-24T01:32:00.000Z',
    headline: 'Your DSR for 23 Nov is ready.',
    attachments: [],
    conversationId: 'conv1',
    messageId: 'dsr1',
    data,
    live: {},
  } as unknown as ReportDetail;
}

export const CASES = { owner: ownerFeed, stress: stressFeed } as const;
export type CaseName = keyof typeof CASES;

/** An outlet's services as the Your services page shows them (view=services). */
export function catalogRows(lang: Lang): CatalogService[] {
  const rows: Array<[string, DealerService['status'], DealerService['cadence'], string | null, string | null]> = [
    ['dsr-report', 'ACTIVE', 'ON_DEMAND', null, null],
    ['load-planner', 'PAUSED', 'DAILY', '12 Dec, 10:30 am', null],
    ['fuel-indent', 'ACTIVE', 'DAILY', '12 Dec, 10:30 am', null],
    ['credit-dod-monitoring', 'ACTIVE', 'DAILY', '12 Dec, 10:30 am', '13 Dec, 9:30 am'],
    ['water-ingress-testing', 'ACTIVE', 'DAILY', null, null],
    ['ro-supply-status', 'ACTIVE', 'ON_DEMAND', '12 Dec, 10:30 am', '13 Dec, 9:30 am'],
    ['stock-check', 'ACTIVE', 'ON_DEMAND', '12 Dec, 10:30 am', '13 Dec, 9:30 am'],
    ['inspection-reports', 'ACTIVE', 'DAILY', null, '13 Dec, 9:30 am'],
    ['iras-shift-data', 'ACTIVE', 'ON_DEMAND', '12 Dec, 10:30 am', null],
    ['tt-density', 'ACTIVE', 'DAILY', null, '13 Dec, 9:30 am'],
    ['darpan', 'ACTIVE', 'DAILY', '12 Dec, 5:30 pm', '13 Dec, 5:30 pm'],
    ['custom-request', 'ACTIVE', 'ON_DEMAND', '12 Dec, 5:30 pm', null],
  ];
  const cadence: Record<DealerService['cadence'], string> = { DAILY: 'Runs daily', WEEKLY: 'Runs weekly', MONTHLY: 'Runs monthly', YEARLY: 'Runs yearly', ON_DEMAND: 'Runs when needed' };
  return rows.map(([serviceId, status, cad, last, next], i) => {
    const label = serviceLabel(serviceId);
    return {
      service: { id: `svc-${i}`, serviceId, status, cadence: cad } as DealerService,
      title: lang === 'en' ? label.en : label.hi,
      cadence: cadence[cad],
      last,
      next: status === 'ACTIVE' ? next : null,
    };
  });
}

const CREDIT_STATES = {
  overdue: { verdict: 'overdue', money: { amount: 124000, dueAmount: 124000, date: '2026-11-27', daysLeft: -15, dateIsApprox: false, daysIsMinimum: false, deadlines: 1 } },
  lag: { verdict: 'overdue_lag', money: { amount: 124000, dueAmount: 124000, date: '2026-12-11', daysLeft: -1, dateIsApprox: false, daysIsMinimum: false, deadlines: 1 } },
  today: { verdict: 'due_today', money: { amount: 86500, dueAmount: 86500, date: '2026-12-14', daysLeft: 0, dateIsApprox: false, daysIsMinimum: false, deadlines: 1 } },
  soon: { verdict: 'due_soon', money: { amount: 86500, dueAmount: 86500, date: '2026-12-16', daysLeft: 2, dateIsApprox: false, daysIsMinimum: false, deadlines: 1 } },
  due: { verdict: 'due', money: { amount: 86500, dueAmount: 86500, date: '2026-12-22', daysLeft: 8, dateIsApprox: false, daysIsMinimum: false, deadlines: 1 } },
  advance: { verdict: 'advance', money: { amount: 29670, dueAmount: -29670, date: null, daysLeft: null, dateIsApprox: false, daysIsMinimum: false, deadlines: null } },
  settled: { verdict: 'settled', money: { amount: 0, dueAmount: 0, date: null, daysLeft: null, dateIsApprox: false, daysIsMinimum: false, deadlines: null } },
  locked: { verdict: 'due', money: { amount: 86500, dueAmount: 86500, date: '2026-12-22', daysLeft: 8, dateIsApprox: false, daysIsMinimum: false, deadlines: 1 }, review: { on: '2026-12-01', daysUntil: -11, lapsed: true }, limit: { form: 'CASH & CARRY', current: 6000000, availed: 4725310.4, available: 1274689.6, usedPct: null } },
  full: { verdict: 'due', money: { amount: 86500, dueAmount: 86500, date: '2026-12-22', daysLeft: 8, dateIsApprox: false, daysIsMinimum: false, deadlines: 1 }, limit: { form: 'CREDIT', current: 6000000, availed: 5520000, available: 480000, usedPct: 92 } },
} as const;
export type CreditState = keyof typeof CREDIT_STATES;

/** A Credit & DOD report (view=report&kind=credit&state=), 17 days overdue on a DOD limit unless a state is named. */
export function creditDetail(state: CreditState = 'overdue'): ReportDetail {
  const pick = CREDIT_STATES[state] ?? CREDIT_STATES.overdue;
  return {
    id: 'credit1',
    kind: 'credit_dod',
    status: 'problem',
    day: '2026-12-12',
    sentAt: '2026-12-12T05:00:00.000Z',
    headline: '₹1,24,000 overdue',
    attachments: [],
    conversationId: 'conv1',
    messageId: 'credit1',
    data: {
      kind: 'credit_dod', v: 1, outletCode: 'DEMO', asOf: '2026-12-12', capturedAt: '2026-12-12T05:00:00.000Z',
      backdated: false, festivalKey: null,
      limit: { form: 'DOD', current: 6000000, availed: 4725310.4, available: 1274689.6, usedPct: 78.76 },
      review: { on: '2027-03-31', daysUntil: 109, lapsed: false },
      lots: [],
      ...pick,
    },
    live: {},
  } as unknown as ReportDetail;
}

type StockTank = { tankNo: number; litres: number | null; waterL: number | null; at: string; gaugeOk: boolean; capacityL?: number | null; lowLineL?: number | null; capacityEstimated?: boolean };
const AT = '2026-12-14T04:44:00.000Z';
const tank = (tankNo: number, litres: number | null, more: Partial<StockTank> = {}): StockTank => ({ tankNo, litres, waterL: 0, at: AT, gaugeOk: litres !== null, ...more });
const fuel = (fuelKey: string, tanks: StockTank[]) => {
  const read = tanks.filter((x) => x.litres !== null && x.gaugeOk);
  return { fuelKey, prodCode: fuelKey, totalL: read.reduce((n, x) => n + (x.litres ?? 0), 0), tanksRead: read.length, tanksNoReading: tanks.length - read.length, tanks };
};
const STOCK_STATES = {
  normal: { stale: false, fuels: [
    fuel('HSD', [tank(4, 6200, { capacityL: 10000, lowLineL: 1500, waterL: 0.4, at: '2026-12-14T04:44:00.000Z' }), tank(6, 10000, { capacityL: 12000, lowLineL: 1500, at: '2026-12-14T04:14:00.000Z' }), tank(8, null, { waterL: null, gaugeOk: false })]),
    fuel('MS', [tank(1, 8130, { capacityL: 15000, lowLineL: 1500 })]),
  ] },
  old: { stale: true, readingAt: '2026-12-11T04:14:00.000Z', fuels: [fuel('HSD', [tank(4, 6200, { capacityL: 10000 }), tank(6, 10000, { capacityL: 12000 })]), fuel('MS', [tank(1, 8130, { capacityL: 15000 })])] },
  low: { stale: false, fuels: [fuel('HSD', [tank(4, 1200, { capacityL: 10000, lowLineL: 1500, waterL: 2.5 }), tank(6, 9800, { capacityL: 12000, lowLineL: 1500 })]), fuel('MS', [tank(1, 8130, { capacityL: 15000, lowLineL: 1500 })])] },
  nosize: { stale: false, fuels: [fuel('HSD', [tank(4, 6200, { capacityL: 10000, capacityEstimated: true }), tank(6, 10000)]), fuel('MS', [tank(1, 8130)])] },
  silent: { stale: false, fuels: [fuel('HSD', [tank(4, null, { waterL: null, gaugeOk: false }), tank(6, null, { waterL: null, gaugeOk: false })]), fuel('MS', [tank(1, 8130, { capacityL: 15000 })])] },
  cover: { stale: false, fuels: [fuel('HSD', [tank(4, 6200, { capacityL: 10000 }), tank(6, 10000, { capacityL: 12000 })]), fuel('MS', [tank(1, 8130, { capacityL: 15000 })])],
    cover: { planDay: '2026-12-14', fuels: [{ fuelKey: 'HSD', daysLeft: 3.2, runOutOn: '2026-12-17' }, { fuelKey: 'MS', daysLeft: 5, runOutOn: '2026-12-19' }] } },
} as const;
export type StockState = keyof typeof STOCK_STATES;

/** A Stock check report (view=report&kind=stock&state=normal|old|low|nosize|silent|cover). */
export function stockDetail(state: StockState = 'normal'): ReportDetail {
  const pick = STOCK_STATES[state] ?? STOCK_STATES.normal;
  return {
    id: 'stock1', kind: 'stock_check', status: 'ok', day: '2026-12-14', sentAt: AT, headline: 'Stock', attachments: [],
    conversationId: 'conv1', messageId: 'stock1',
    data: { kind: 'stock_check', v: 1, capturedAt: AT, outletCode: 'DEMO', readingAt: AT, cover: null, ...pick } as Record<string, unknown>,
    live: {},
  } as unknown as ReportDetail;
}

/** The plan's days moved to the harness's day (14 Dec), so it reads as today's plan. */
function planOfToday(): ReturnType<typeof loadPlanData> {
  const d = loadPlanData({ capturedAt: '2026-12-14T02:30:00.000Z', planDay: '2026-12-14' });
  d.pools = d.pools.map((p) => (p.runOutOn ? { ...p, runOutOn: p.runOutOn === '2026-11-26' ? '2026-12-16' : '2026-12-23' } : p));
  d.order = { ...d.order!, orderOn: '2026-12-14', loadOn: '2026-12-15', arriveOn: '2026-12-15', arriveDate: '2026-12-15' };
  d.projection = d.projection.map((c, i) => ({ ...c, date: `2026-12-${14 + i}` }));
  d.depotClosed = ['2026-12-16'];
  d.inTransit = d.inTransit.map((x) => ({ ...x, invoiceDate: '2026-12-12' }));
  return d;
}
const PLAN_STATES = {
  today: () => planOfToday(),
  urgent: () => ({ ...planOfToday(), severity: 'urgent' as const, verdict: { ...planOfToday().verdict, code: 'ORDER_NOW_RUNNING_OUT' as const } }),
  calm: () => ({ ...planOfToday(), severity: 'calm' as const, verdict: { ...planOfToday().verdict, code: 'NEXT_ORDER' as const, tankers: 0, nextOrderOn: '2026-12-17' }, order: null, credit: { availableRs: 250_000, shortByRs: 0 } }),
  old: () => ({ ...planOfToday(), planDay: '2026-12-11', capturedAt: '2026-12-11T02:30:00.000Z' }),
  two: () => {
    const d = planOfToday();
    d.verdict = { ...d.verdict, tankers: 2 };
    d.order = { ...d.order!, trucks: [d.order!.trucks[0]!, { full: false, chambers: [{ litres: 4_000, product: 'MS', poolKey: 'MS-1', tankNo: 1 }, { litres: 0, product: null, poolKey: null, tankNo: null }] }] };
    return d;
  },
  manager: () => ({ ...planOfToday(), credit: null, inTransit: [] }),
};
export type PlanState = keyof typeof PLAN_STATES;

/** A Load planner report (view=report&kind=plan&state=today|urgent|calm|old|two|manager). */
export function planDetail(state: PlanState = 'today'): ReportDetail {
  const data = (PLAN_STATES[state] ?? PLAN_STATES.today)();
  return {
    id: 'plan1', kind: 'load_plan', status: 'attention', day: data.planDay, sentAt: data.capturedAt, headline: 'Plan', attachments: [],
    conversationId: 'conv1', messageId: 'plan1', data, live: {},
  } as unknown as ReportDetail;
}

/** RO supply status (view=report&kind=supply&state=pending|stopped|stoppedclean|clear|unclear|old|partial). */
function supplyOf(over: Record<string, unknown> = {}) {
  return {
    kind: 'ro_supply', v: 1, outletCode: '12E', capturedAt: '2026-12-14T02:44:00.000Z', read: 'ok', blocked: false,
    failingCount: 2, unknownCount: 0, lastGoodIsOld: false,
    rows: [
      { cond: 'pending_otp', mark: 'NO', portalText: 'Pending OTP' },
      { cond: 'mock_drill', mark: 'NO', portalText: 'Quaterly Mock Drill Not Conducted' },
      { cond: 'automation_data', mark: 'YES', portalText: 'Automation data not received' },
      { cond: 'sdms_dar_block', mark: 'YES', portalText: 'Blocked in SDMS-DAR' },
      { cond: 'du_tank_comm', mark: 'YES', portalText: 'DU/Tank Not Comunicated in 24 hrs' },
      { cond: 'electrical_audit', mark: 'YES', portalText: 'Electrical Audit Not Done' },
      { cond: 'ro_not_auto', mark: 'YES', portalText: 'RO Not Automated' },
    ],
    ...over,
  };
}
const SUPPLY_STATES = {
  pending: () => supplyOf(),
  stopped: () => supplyOf({ blocked: true, failingCount: 1, rows: [{ cond: 'sdms_dar_block', mark: 'NO', portalText: 'Blocked in SDMS-DAR' }, ...(supplyOf().rows as unknown[]).slice(0, 1).map((r) => ({ ...(r as object), mark: 'YES' })), { cond: 'other', mark: 'NO', portalText: 'Stock reconciliation pending' }] }),
  stoppedclean: () => supplyOf({ blocked: true, failingCount: 0, rows: (supplyOf().rows as Array<Record<string, unknown>>).map((r) => ({ ...r, mark: 'YES' })) }),
  clear: () => supplyOf({ failingCount: 0, rows: (supplyOf().rows as Array<Record<string, unknown>>).map((r) => ({ ...r, mark: 'YES' })) }),
  unclear: () => supplyOf({ read: 'unclear', blocked: null, failingCount: 0, rows: [] }),
  old: () => supplyOf({ lastGoodIsOld: true }),
  partial: () => supplyOf({ read: 'partial', unknownCount: 2, failingCount: 1, rows: [{ cond: 'pending_otp', mark: 'NO', portalText: 'Pending OTP' }, { cond: 'mock_drill', mark: 'UNKNOWN', portalText: 'Quaterly Mock Drill Not Conducted' }, { cond: 'electrical_audit', mark: 'UNKNOWN', portalText: 'Electrical Audit Not Done' }, { cond: 'automation_data', mark: 'YES', portalText: 'Automation data not received' }] }),
};
export type SupplyState = keyof typeof SUPPLY_STATES;
export function supplyDetail(state: SupplyState = 'pending'): ReportDetail {
  const data = (SUPPLY_STATES[state] ?? SUPPLY_STATES.pending)();
  return {
    id: 'sup1', kind: 'ro_supply', status: 'attention', day: '2026-12-14', sentAt: data.capturedAt, headline: 'Supply', attachments: [],
    conversationId: 'conv1', messageId: 'sup1', data, live: {},
  } as unknown as ReportDetail;
}

// ── the next five reports (view=report&kind=drill|claim|order|density|ttack&state=…) ──
const DAY = '2026-12-14';
const drillBase = {
  kind: 'mock_drill', v: 1, outletCode: '12E', stage: 'filed', submissionId: 'md1', mode: 'new',
  scenario: { id: 'fire-forecourt', family: 'fire', label: 'Fire at the forecourt' },
  drillDay: DAY, startTime: '06:45', durationMinutes: 35, allClear: `${DAY} 07:20`, level: '1', personsPresent: 4,
  response: [{ step: 0, expectedSec: 30, actualSec: 25 }, { step: 1, expectedSec: 60, actualSec: 55 }, { step: 3, expectedSec: 120, actualSec: 150 }],
  photos: [], receivedAt: `${DAY}T01:30:00.000Z`, filedAt: `${DAY}T02:10:00.000Z`, portalState: 'pending_approval',
};
const claimBase = {
  kind: 'calibration_claim', v: 1, financialYear: '2026-27', nozzleCount: 12, nozzlesIncluded: 12, totalAmount: 12600, amountPerNozzle: 1050,
  reference: '99120', filedAt: `${DAY}T08:00:00.000Z`,
  units: [
    { serial: 'DU-101', make: 'Gilbarco', nozzles: 4, included: true },
    { serial: 'DU-102', make: 'Tokheim', nozzles: 4, included: true },
    { serial: 'DU-103', make: null, nozzles: 4, included: true },
  ],
};
const orderBase = {
  kind: 'fuel_order', v: 1, event: 'tanker_assigned', indentId: 'ind1', orderNo: '4500012345', source: 'portal', stage: 'tanker_assigned',
  asOf: `${DAY}T08:05:00.000Z`, deliveryDay: '2026-12-15', lines: [{ product: 'HSD', material: 'HIGH SPEED DIESEL', kl: 12 }, { product: 'MS', material: 'MOTOR SPIRIT', kl: 4 }],
  totalKl: 16, ttNo: 'BR01GA1234', shipmentAt: `${DAY} 15:20:00`,
};
const densityBase = {
  kind: 'tanker_density', v: 1, capturedAt: `${DAY}T10:45:00.000Z`, outletCode: '15E', invoiceNo: '7010045406', vehicleNo: 'BR09GC8009', vehicleKey: 'BR09GC8009',
  invoiceDate: DAY, invoiceTime: '16:10',
  lines: [
    { family: 'DIESEL', productKey: 'HSD', density15Raw: '820.500', quantity: 8, unit: 'KL', tankNo: 'T018' },
    { family: 'PETROL', productKey: 'MS', density15Raw: '742.300', quantity: 4, unit: 'KL', tankNo: 'T011' },
  ],
  droppedLines: 0,
};
const ttBase = {
  kind: 'tt_ack', v: 1, capturedAt: `${DAY}T13:35:00.000Z`, outletCode: '15E', vehicleNo: 'BR09GC8009', vehicleKey: 'BR09GC8009', ackedAt: `${DAY}T13:35:00.000Z`,
  condition: 'Excellent',
  rows: [{ invoiceNo: '7010045406', invoiceDate: DAY, short: 'none', totalShortL: 0, claimShortL: 0, products: [{ code: 'HSD', totalShortL: 0, claimShortL: 0 }, { code: 'MS', totalShortL: 0, claimShortL: 0 }] }],
  anyShort: false,
};

// ── the third five (view=report&kind=paper|ledger|duotp|decl|audit&state=…) ──
const paperBase = {
  kind: 'paper_expiry', v: 1, scope: 'tanker', allLapsed: false, moreCount: 0, sentOn: DAY,
  items: [
    { vehicleReg: 'BR01GA1234', docType: 'fitness-license', docLabel: 'Fitness certificate', daysLeft: 6, validUntil: '2026-12-20' },
    { vehicleReg: 'BR01GA1234', docType: 'vehicle-insurance', docLabel: 'Insurance', daysLeft: 12, validUntil: '2026-12-26' },
    { vehicleReg: 'BR09GC8009', docType: 'explosive-license', docLabel: 'Explosive licence', daysLeft: -3, validUntil: '2026-12-11' },
  ],
};
const ledgerBase = {
  kind: 'ledger_watch', v: 1, outletCode: '15E', generatedAt: `${DAY}T04:16:00.000Z`, window: null, totalMovements: 3, totalsScope: 'shown',
  charged: 1652, received: 63877, topSeverity: 'NOTICE',
  movements: [
    { date: '2026-12-12', amount: 1062, direction: 'CHARGED', class: 'INTEREST', flagKind: 'OTHER_MOVEMENT', severity: 'NOTICE', title: { en: 'Interest charged on the outstanding', hi: 'बकाया पर ब्याज लगा' } },
    { date: '2026-12-10', amount: 590, direction: 'CHARGED', class: 'FEE', flagKind: 'OTHER_MOVEMENT', severity: 'INFO', title: { en: 'Card machine rent', hi: 'कार्ड मशीन का किराया' } },
    { date: '2026-12-09', amount: 63877, direction: 'RECEIVED', class: 'COMMISSION', flagKind: 'OTHER_MOVEMENT', severity: 'INFO', title: { en: 'Commission paid to you', hi: 'आपको कमीशन मिला' } },
  ],
};
const otpEvent = (n: string, serial: string, reason: string) => ({
  otpId: `otp${n}`, duMake: 'Gilbarco', duModel: 'Encore 500', duSerial: serial, nozzleNo: n, transactionDate: '2026-12-13', transactionDateText: '13-12-2026',
  portalStatus: 'OTP pending', groupKey: serial, reasons: [reason], papers: { certificate: true, serviceReport: true, other: false }, vcNumber: 'VC-2231', calibrationDate: '2026-12-13',
});
const duBase = {
  kind: 'du_otp', v: 1, outletCode: '12E', phase: 'submitted', supplyBlocked: false, readAt: `${DAY}T03:10:00.000Z`, submittedAt: `${DAY}T03:40:00.000Z`,
  events: [otpEvent('1', 'GB-44021', 'e_calibration'), otpEvent('2', 'GB-44021', 'e_calibration'), otpEvent('5', 'TK-90113', 'Pulsar Repair')], moreCount: 0, ref: 'OTP-55120',
};
const declBase = {
  kind: 'declaration_filed', v: 1, declaration: 'safety', how: 'submitted', day: DAY, filedAt: `${DAY}T03:05:00.000Z`, late: false, everyDays: 1,
  nextDueDay: '2026-12-15', outletCode: '12E', streak: 12, recentDays: ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', DAY], previousDay: '2026-12-13', ref: 'DCL-8812',
};
const auditBase = {
  kind: 'electrical_audit', v: 1, outcome: 'submitted', pointsTotal: 14, filedAt: `${DAY}T05:20:00.000Z`,
  audits: [{ auditNo: 'EA-2026-118', auditDate: '2026-12-02', points: 9, confirmed: true }, { auditNo: 'EA-2026-131', auditDate: '2026-12-09', points: 5, confirmed: true }],
};
/** One tank's result; the figures are real ones of December 2026. */
const hisaab = (over: object) => ({
  kind: 'tank_hisaab', v: 1, capturedAt: '2026-12-16T01:20:00.000Z', outletCode: '1E', cycleId: 'c5b', tankNo: 5, fuelKey: 'MS', verdict: 'ok',
  from: { at: '2026-12-12T13:30:00.000Z', litres: 1897.4 }, to: { at: '2026-12-15T09:30:00.000Z', litres: 1196 },
  tankers: [{ at: '2026-12-12T13:38:00.000Z', vehicleNo: 'BR10GA7611', invoiceNo: '7014177591', litres: 4000 }], droppedTankers: 0,
  nozzles: [{ nozzleNo: 23, litres: 925.7 }, { nozzleNo: 26, litres: 199.6 }, { nozzleNo: 27, litres: 3624 }],
  invoicedL: 4000, soldL: 4749.3, testL: 30, expectedL: 1148.1, shortL: -47.9, allowedL: 65.6,
  ...over,
});
const hisaabBase = hisaab({});
const hisaabShort = hisaab({
  cycleId: 's1', tankNo: 1, verdict: 'short', from: { at: '2026-11-30T17:00:00.000Z', litres: 2634.8 }, to: { at: '2026-12-09T09:30:00.000Z', litres: 1483.8 },
  tankers: [{ at: '2026-11-30T17:20:00.000Z', vehicleNo: 'BR09GB9346', invoiceNo: '7013700854', litres: 3000 }],
  nozzles: [{ nozzleNo: 12, litres: 1428.4 }, { nozzleNo: 13, litres: 2632 }], invoicedL: 3000, soldL: 4060.4, testL: 88.2, expectedL: 1574.4, shortL: 90.6, allowedL: 60.5,
});
/** A big diesel tank: six figures, three tankers and a surplus, the widest the page gets. */
const hisaabOver = hisaab({
  cycleId: 'o1', tankNo: 2, fuelKey: 'HSD', verdict: 'over', from: { at: '2026-12-03T15:01:00.000Z', litres: 1086 }, to: { at: '2026-12-09T13:01:00.000Z', litres: 2698.8 },
  tankers: ['BR10GC5000', 'NL02AA1331', 'BR09GC2831'].map((vehicleNo, i) => ({ at: `2026-12-0${4 + i}T10:00:00.000Z`, vehicleNo, invoiceNo: `70138634${i}0`, litres: 35166 })),
  nozzles: [{ nozzleNo: 10, litres: 60000 }, { nozzleNo: 11, litres: 44337.2 }], invoicedL: 105500, soldL: 104337.2, testL: 75, expectedL: 2248.8, shortL: -450, allowedL: 290.8,
});
/** The other Tank Hisaab reports this outlet was sent. */
export function hisaabSent(): TodayReport[] {
  return [
    hisaab({ cycleId: 'c5a', from: { at: '2026-12-09T11:30:00.000Z', litres: 1514.8 }, to: { at: '2026-12-12T13:30:00.000Z', litres: 1897.4 }, shortL: 53.1, allowedL: 56.7 }),
    hisaab({ cycleId: 'c6', tankNo: 6, fuelKey: 'HSD', from: { at: '2026-12-07T00:30:00.000Z', litres: 2411 }, to: { at: '2026-12-10T07:30:00.000Z', litres: 2100 }, shortL: -72.8, allowedL: 61 }),
    hisaab({ cycleId: 'c7', tankNo: 7, fuelKey: 'XP', from: { at: '2026-11-28T00:30:00.000Z', litres: 2200 }, to: { at: '2026-12-14T15:00:00.000Z', litres: 1281 }, shortL: -28.3, allowedL: 67.1 }),
  ].map((data, i) => ({ id: `hs${i}`, kind: 'tank_hisaab', status: 'ok', sentAt: '2026-12-16T01:20:00.000Z', headline: '', attachments: [], conversationId: 'conv1', messageId: `hs${i}`, data }) as unknown as TodayReport);
}
const FIVE: Record<string, Record<string, () => Record<string, unknown>>> = {
  news: {
    new: () => ({ kind: 'announcement', v: 1, announcementId: 'an-1', title: 'TT Acknowledgement: from today our team will do it at night', tone: 'new', body: 'Our team will now do the TT acknowledgement at night.\nDetail: https://mdgservices.in/guide/tt-ack', serviceId: null, videoId: null, sentAt: '2026-12-12T04:17:00.000Z', ackable: false }),
  },
  paper: {
    tanker: () => paperBase,
    lapsed: () => ({ ...paperBase, allLapsed: true, items: paperBase.items.map((i) => ({ ...i, daysLeft: -4 })) }),
    outlet: () => ({ ...paperBase, scope: 'outlet', items: [{ docType: 'calibration-certificate', docLabel: 'Calibration certificate', daysLeft: 20, validUntil: '2027-01-03' }, { docType: 'trade-licence', docLabel: 'License Type - Trade licence', daysLeft: 9, validUntil: '2026-12-23' }] }),
  },
  ledger: { notice: () => ledgerBase, alert: () => ({ ...ledgerBase, topSeverity: 'ALERT', movements: [{ ...ledgerBase.movements[0], flagKind: 'DUPLICATE', severity: 'ALERT', title: { en: 'The same charge twice', hi: 'एक ही चार्ज दो बार' } }, ...ledgerBase.movements.slice(1)] }) },
  duotp: { submitted: () => duBase, pending: () => ({ ...duBase, phase: 'pending', submittedAt: undefined }), blocked: () => ({ ...duBase, phase: 'pending', supplyBlocked: true, submittedAt: undefined }) },
  decl: { safety: () => declBase, late: () => ({ ...declBase, late: true, streak: 1 }), washroom: () => ({ ...declBase, declaration: 'washroom', everyDays: 7, nextDueDay: '2026-12-21', streak: 4, recentDays: ['2026-11-23', '2026-11-30', '2026-12-07', DAY] }) },
  audit: {
    submitted: () => auditBase,
    nothing: () => ({ ...auditBase, outcome: 'nothing_open', audits: [], pointsTotal: 0 }),
    partly: () => ({ ...auditBase, outcome: 'partly', audits: [auditBase.audits[0], { ...auditBase.audits[1], confirmed: false }] }),
    failed: () => ({ ...auditBase, outcome: 'login_rejected', audits: [] }),
  },
  drill: {
    filed: () => drillBase,
    received: () => ({ ...drillBase, stage: 'received', filedAt: undefined, portalState: 'none' }),
    returned: () => ({ ...drillBase, portalState: 'returned' }),
    short: () => ({ ...drillBase, headCountShort: 2, personsPresent: 2 }),
  },
  claim: {
    filed: () => claimBase,
    partly: () => ({ ...claimBase, nozzlesIncluded: 8, totalAmount: 8400, units: [...claimBase.units.slice(0, 2), { serial: 'DU-103', make: null, nozzles: 4, included: false }] }),
  },
  order: {
    assigned: () => orderBase,
    waiting: () => ({ ...orderBase, event: 'placed', stage: 'waiting', ttNo: null, shipmentAt: null }),
    invoiced: () => ({ ...orderBase, event: 'tanker_details_added', stage: 'invoiced', loadAt: `${DAY} 17:05:00` }),
    refused: () => ({ ...orderBase, event: 'refused', stage: 'refused', ttNo: null, shipmentAt: null, portalReason: 'Shortage of funds', reasonCode: 'shortage_of_funds', shortByRs: 42000 }),
    cancelled: () => ({ ...orderBase, event: 'cancelled', stage: 'cancelled', ttNo: null, shipmentAt: null }),
  },
  hisaab: { ok: () => hisaabBase, short: () => hisaabShort, over: () => hisaabOver },
  density: { two: () => densityBase, one: () => ({ ...densityBase, lines: densityBase.lines.slice(0, 1) }) },
  ttack: {
    ok: () => ttBase,
    short: () => ({ ...ttBase, anyShort: true, rows: [{ ...ttBase.rows[0], short: 'short', totalShortL: 60, claimShortL: 35, products: [{ code: 'HSD', totalShortL: 60, claimShortL: 35 }, { code: 'MS', totalShortL: 0, claimShortL: 0 }] }] }),
  },
};
const FIVE_KIND: Record<string, string> = { news: 'announcement', paper: 'paper_expiry', ledger: 'ledger_watch', duotp: 'du_otp', decl: 'declaration_filed', audit: 'electrical_audit', drill: 'mock_drill', claim: 'calibration_claim', order: 'fuel_order', density: 'tanker_density', ttack: 'tt_ack', hisaab: 'tank_hisaab' };
/** The report status the server sends for a state, where it is not 'ok' (drives the date bar's pill). */
const FIVE_STATUS: Record<string, string> = { 'hisaab.short': 'attention', 'hisaab.over': 'attention', 'drill.returned': 'attention', 'ttack.short': 'attention', 'order.refused': 'problem', 'order.cancelled': 'info', 'paper.lapsed': 'problem', 'paper.tanker': 'attention', 'ledger.alert': 'attention', 'duotp.pending': 'attention', 'duotp.blocked': 'problem', 'decl.late': 'attention', 'audit.partly': 'attention', 'audit.failed': 'problem' };
export function fiveKinds(): string[] { return Object.keys(FIVE); }
export function fiveDetail(kind: string, state?: string | null): ReportDetail {
  const states = FIVE[kind]!;
  const make = (state && states[state]) || Object.values(states)[0]!;
  const data = make();
  return {
    id: `${kind}1`, kind: FIVE_KIND[kind], status: FIVE_STATUS[`${kind}.${state}`] ?? 'ok', day: DAY, sentAt: `${DAY}T08:00:00.000Z`, headline: kind, attachments: [],
    conversationId: 'conv1', messageId: `${kind}1`, data, live: {},
  } as unknown as ReportDetail;
}
