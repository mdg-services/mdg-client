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
import type { DealerService, GuideVideoListItem, KavachDealerView, ReportDetail, TodayFeed } from '@dk/shared/types';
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
