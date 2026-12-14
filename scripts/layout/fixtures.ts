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
import type { GuideVideoListItem, KavachDealerView, ReportDetail, TodayFeed } from '@dk/shared/types';

import { salesData, variationData, variationBlock } from '@/features/reports/kinds/dsr_sales/fixtures';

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
