import { Profiler, type ProfilerOnRenderCallback } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type * as ApiModule from '@/lib/api';
import { api } from '@/lib/api';
import { PumpTile } from '@/features/today/PumpTile';
import { TILE_SLOTS, type TileItem } from '@/features/today/todayView';
import { lineHeight } from '@/features/reports/kinds/_paperwork';
import { reportOf as paperReportOf } from '@/features/reports/kinds/_paperwork.fixtures';
import { creditData, reportOf as moneyReportOf } from '@/features/reports/kinds/_tankerMoney.fixtures';
import { view as calibrationView } from '@/features/reports/kinds/calibration_claim';
import { LimitRing, view as creditView } from '@/features/reports/kinds/credit_dod';
import { fakeReport, loadPlanData } from '@/features/reports/kinds/dsr_sales/fixtures';
import { view as loadPlanView } from '@/features/reports/kinds/load_plan';
import { view as paperView } from '@/features/reports/kinds/paper_expiry';
import type { KindTile } from '@/features/reports/types';
import { useLangStore, type Lang } from '@/store/lang';
import { renderWithProviders, signIn } from '@/test/utils';
import { registerWords } from '@dk/shared';
import type { CalibrationClaimData, PaperExpiryData, TodayReport, User } from '@dk/shared/types';

import { words as mrWords } from '../shared/src/words/mr';

vi.mock('@/lib/api', async (orig) => {
  const actual = await orig<typeof ApiModule>();
  return {
    ...actual,
    api: { ...actual.api, get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), del: vi.fn() },
  };
});

const { TeamSection } = await import('@/pages/settings/TeamSection');

/**
 * What the nine tall scripts (Odia, Bengali, Telugu, Tamil, Gujarati, Kannada, Malayalam, Gurmukhi, Urdu) may change
 * in six places, and what Hindi, Hinglish, English and Marathi must keep drawing exactly as before: the same
 * elements and the very same class strings. The stylesheet rules are pinned in tallScriptRules.test.ts.
 */
const MAIN: Lang[] = ['hi', 'hl', 'en', 'mr'];
const TALL: Lang[] = ['ta', 'ml', 'ur'];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-24T06:00:00.000Z'));
});
afterEach(() => {
  vi.useRealTimers();
  registerWords('mr', mrWords);
});

const cls = (el: Element | null | undefined): string | null => (el ? el.getAttribute('class') : null);

// ── Credit & DOD ────────────────────────────────────────────────────────────

describe('credit ring: the word under the percentage', () => {
  /** The second line inside the ring: the word that follows the percentage. */
  const wordOf = (container: HTMLElement): HTMLElement | null => {
    const spans = container.querySelectorAll('[data-testid="limit-ring"] > div > span');
    return (spans[1] as HTMLElement | undefined) ?? null;
  };

  it.each(MAIN)('%s: the word is always the one span at body size, whatever its length', (lang) => {
    const { container } = render(<LimitRing pct={79} locked={false} lang={lang} />);
    const spans = container.querySelectorAll('[data-testid="limit-ring"] > div > span');
    expect(spans).toHaveLength(2);
    expect(cls(spans[0])).toBe('text-[36px] font-semibold leading-none text-text');
    expect(cls(spans[1])).toBe('text-body text-text-muted');
    expect(spans[1]!.textContent!.length).toBeGreaterThan(0);
  });

  it('Marathi with a very long word still draws it, at body size (only the nine may leave it out)', () => {
    registerWords('mr', { used: 'अतिशयदीर्घशब्दयेथेवापरलेला' });
    const { container } = render(<LimitRing pct={79} locked={false} lang="mr" />);
    const word = wordOf(container)!;
    expect(word.textContent).toBe('अतिशयदीर्घशब्दयेथेवापरलेला');
    expect(word.textContent!.length).toBeGreaterThan(12);
    expect(cls(word)).toBe('text-body text-text-muted');
  });

  it('Gujarati, a short word: body size, as before', () => {
    const { container } = render(<LimitRing pct={79} locked={false} lang="gu" />);
    expect(wordOf(container)!.textContent).toBe('વપરાયું');
    expect(cls(wordOf(container))).toBe('text-body text-text-muted');
  });

  it('Malayalam, a longer word: the small size', () => {
    const { container } = render(<LimitRing pct={79} locked={false} lang="ml" />);
    expect(wordOf(container)!.textContent).toBe('ഉപയോഗിച്ചത്');
    expect(cls(wordOf(container))).toBe('text-meta text-text-muted');
  });

  it('Tamil, a very long word: left out, the percentage stands alone', () => {
    const { container } = render(<LimitRing pct={79} locked={false} lang="ta" />);
    expect(container.querySelectorAll('[data-testid="limit-ring"] > div > span')).toHaveLength(1);
    expect(screen.queryByText('பயன்படுத்தியது')).toBeNull();
  });
});

describe('credit figure tiles', () => {
  const figures = (lang: Lang) => {
    const Overlay = creditView.Overlay;
    render(<Overlay data={creditData()} report={moneyReportOf('credit_dod')} lang={lang} />);
    return screen.getByTestId('limit-figures');
  };
  const ORIGINAL_TILE = 'min-w-0 rounded-xl border border-border bg-surface px-2 py-2 text-center';

  it.each(MAIN)('%s: a grid of three with the tiles\' own classes, as before', (lang) => {
    const box = figures(lang);
    expect(cls(box)).toBe('grid grid-cols-3 gap-2');
    expect(box.children).toHaveLength(3);
    for (const tile of Array.from(box.children)) expect(cls(tile)).toBe(ORIGINAL_TILE);
  });

  it.each(TALL)('%s: the same classes plus the marker that lets the tiles wrap (index.css)', (lang) => {
    const box = figures(lang);
    expect(cls(box)).toBe('grid grid-cols-3 gap-2 credit-figures-row');
    expect(box.children).toHaveLength(3);
    for (const tile of Array.from(box.children)) expect(cls(tile)).toBe(`${ORIGINAL_TILE} credit-figure-tile`);
  });
});

// ── Today tile ──────────────────────────────────────────────────────────────

describe('Today tile: the name beside the glyph', () => {
  const slot = (id: string) => TILE_SLOTS.find((s) => s.id === id)!;
  const tile: KindTile = { value: '₹1,24,000', sub: 'by 27 Nov · 3 days left', status: 'problem' };
  const item: TileItem = {
    slot: slot('dues'),
    kind: 'credit_dod',
    tile,
    day: '2026-11-26',
    report: { messageId: 'm-dues', conversationId: 'c1', kind: 'credit_dod', sentAt: '2026-11-26T01:00:00.000Z' } as TodayReport,
  };
  const head = (lang: Lang) => {
    useLangStore.setState({ lang, explicit: true });
    const { container } = renderWithProviders(
      <ul>
        <PumpTile item={item} today="2026-11-26" onOpen={() => {}} />
      </ul>,
    );
    const glyphBox = container.querySelector('button > span > span[aria-hidden]')!;
    return { row: glyphBox.parentElement!, name: glyphBox.nextElementSibling! };
  };

  it.each(MAIN)('%s: a plain row and a name that may shrink, as before', (lang) => {
    const { row, name } = head(lang);
    expect(cls(row)).toBe('flex items-center gap-2');
    expect(cls(name)).toBe('min-w-0 break-words text-meta font-medium text-text-muted');
  });

  it.each(TALL)('%s: the same classes plus the markers that let the name take a line of its own', (lang) => {
    const { row, name } = head(lang);
    expect(cls(row)).toBe('flex items-center gap-2 today-tile-head');
    expect(cls(name)).toBe('min-w-0 break-words text-meta font-medium text-text-muted today-tile-name');
  });
});

// ── Papers running out ──────────────────────────────────────────────────────

describe('papers running out: a leaf\'s name beside its badge', () => {
  const data: PaperExpiryData = {
    kind: 'paper_expiry',
    v: 1,
    scope: 'outlet',
    allLapsed: false,
    items: [{ docType: 'vehicle-insurance', docLabel: 'License Type - Vehicle Insurance', daysLeft: 12, validUntil: '2026-12-06' }],
    moreCount: 0,
    askId: 'a1',
    sentOn: '2026-11-24',
  };
  const leaf = (lang: Lang) => {
    const Overlay = paperView.Overlay;
    const { container } = render(<Overlay data={data} report={paperReportOf('paper_expiry')} lang={lang} />);
    const head = container.querySelector('li > div > div')!;
    const name = Array.from(head.children).find((c) => c.tagName === 'SPAN' && !c.classList.contains('absolute') && c.textContent!.length > 0)!;
    return { head, name };
  };

  it.each(MAIN)('%s: the header and the name keep the classes they had', (lang) => {
    const { head, name } = leaf(lang);
    expect(cls(head)).toBe('relative flex items-start gap-1.5 px-1.5 pb-1.5 pt-3');
    expect(cls(name)).toBe(`min-w-0 text-subheading text-white ${lineHeight(lang)}`);
  });

  it.each(TALL)('%s: the same classes plus the markers that let the name take the line under the badge', (lang) => {
    const { head, name } = leaf(lang);
    expect(cls(head)).toBe('relative flex items-start gap-1.5 px-1.5 pb-1.5 pt-3 leaf-head');
    expect(cls(name)).toBe(`min-w-0 text-subheading text-white ${lineHeight(lang)} leaf-name`);
  });
});

// ── Calibration claim ───────────────────────────────────────────────────────

describe('calibration claim: the year strip', () => {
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
    units: [{ serial: 'DU-101', make: 'Gilbarco', nozzles: 4, included: true }],
  };
  const draw = (lang: Lang) => {
    const Overlay = calibrationView.Overlay;
    return render(<Overlay data={claim} report={paperReportOf('calibration_claim')} lang={lang} />).container;
  };
  const strip = (lang: Lang) => {
    const container = draw(lang);
    return (container.querySelector('.claim-stub-year') ?? container.querySelector('[data-cheque-stub] > div'))!;
  };
  const ORIGINAL = 'flex w-16 shrink-0 flex-col items-center justify-center gap-1 bg-kind-claim px-1 py-2 text-center text-white';

  it.each(MAIN)('%s: a strip of 64 px (w-16), as before', (lang) => {
    expect(cls(strip(lang))).toBe(ORIGINAL);
  });

  it.each(TALL)('%s: the same classes plus the marker that lets it widen for a longer word', (lang) => {
    expect(cls(strip(lang))).toBe(`${ORIGINAL} claim-stub-year`);
  });

  it.each(MAIN)('%s: the two notches stay on the card, 67 px from its edge, and no wrapper is added', (lang) => {
    const card = draw(lang).querySelector('[data-cheque-stub]')!;
    const notches = [...card.children].filter((el) => el.getAttribute('aria-hidden') === 'true' && el.tagName === 'SPAN');
    expect(notches.map((n) => cls(n))).toEqual([
      'absolute -top-2 start-[67px] h-4 w-4 rounded-full bg-surface',
      'absolute -bottom-2 start-[67px] h-4 w-4 rounded-full bg-surface',
    ]);
    expect(card.querySelector('.claim-stub-notch')).toBeNull();
    expect(card.firstElementChild!.className).toBe(ORIGINAL);
  });

  it.each(TALL)('%s: the notches ride on a wrapper that grows with the strip, not at a fixed 67 px', (lang) => {
    const card = draw(lang).querySelector('[data-cheque-stub]')!;
    expect(card.innerHTML).not.toContain('start-[67px]');
    const wrapper = card.firstElementChild!;
    expect(cls(wrapper)).toBe('relative flex shrink-0');
    expect([...wrapper.children].map((el) => el.tagName.toLowerCase())).toEqual(['div', 'svg', 'span', 'span']);
    expect(wrapper.querySelectorAll('.claim-stub-notch')).toHaveLength(2);
  });
});

// ── Load plan: the next days ────────────────────────────────────────────────

describe('load plan: the next-days cards', () => {
  const FOUR_TO_A_ROW = 'grid grid-cols-[repeat(auto-fit,minmax(76px,1fr))] gap-2';

  /** Every card reports that its words overflow it, as a narrow phone would. */
  function overflowing() {
    const scroll = vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(120);
    const client = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(79);
    return { scroll, client };
  }

  function open(lang: Lang) {
    const phases: string[] = [];
    const onRender: ProfilerOnRenderCallback = (_id, phase) => {
      phases.push(phase);
    };
    const Overlay = loadPlanView.Overlay;
    const { container } = render(
      <Profiler id="plan" onRender={onRender}>
        <Overlay data={loadPlanData()} report={fakeReport('load_plan')} lang={lang} />
      </Profiler>,
    );
    const list = container.querySelector('ul[class*="grid"]') as HTMLElement;
    return { list, phases };
  }

  it.each(MAIN)('%s: four to a row; even when a card reports overflow nothing is measured, set or drawn again', (lang) => {
    const { scroll, client } = overflowing();
    const { list, phases } = open(lang);
    expect(cls(list)).toBe(FOUR_TO_A_ROW);
    expect(list.hasAttribute('data-two')).toBe(false);
    // Not one reading of a card's width, and one render only: the mounting one.
    expect(scroll).not.toHaveBeenCalled();
    expect(client).not.toHaveBeenCalled();
    expect(phases).toEqual(['mount']);
  });

  it.each(['ta', 'ml'] as Lang[])('%s: a card that overflows sends the cards two to a row', (lang) => {
    const { scroll } = overflowing();
    const { list, phases } = open(lang);
    expect(scroll).toHaveBeenCalled();
    expect(cls(list)).toBe('grid grid-cols-2 gap-2');
    expect(list.getAttribute('data-two')).toBe('true');
    // The one extra render is the layout effect's own state change, made before the first paint.
    expect(phases).toEqual(['mount', 'nested-update']);
  });

  it('Tamil with room for every word stays four to a row, and is measured', () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(70);
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(79);
    const { list, phases } = open('ta');
    expect(scroll).toHaveBeenCalled();
    expect(cls(list)).toBe(FOUR_TO_A_ROW);
    expect(list.hasAttribute('data-two')).toBe(false);
    expect(phases).toEqual(['mount']);
  });

  it('a reader who changes from Tamil to Hindi gets the four-to-a-row list back', () => {
    overflowing();
    const Overlay = loadPlanView.Overlay;
    const ui = (lang: Lang) => <Overlay data={loadPlanData()} report={fakeReport('load_plan')} lang={lang} />;
    const { container, rerender } = render(ui('ta'));
    expect(container.querySelector('ul[data-two="true"]')).not.toBeNull();
    rerender(ui('hi'));
    const list = container.querySelector('ul[class*="grid"]')!;
    expect(cls(list)).toBe(FOUR_TO_A_ROW);
    expect(list.hasAttribute('data-two')).toBe(false);
  });
});

// ── Team list ───────────────────────────────────────────────────────────────

describe('Team list: names and contacts', () => {
  const member = (over: Partial<User>): User =>
    ({
      id: 'u2',
      name: 'Pump Manager',
      email: 'manager@pump.in',
      role: 'dealer-staff',
      status: 'ACTIVE',
      dealerId: 'd1',
      ...over,
    }) as User;

  async function team(lang: Lang) {
    useLangStore.setState({ lang, explicit: true });
    signIn({ id: 'u1', dealerId: 'd1', role: 'dealer-owner' });
    vi.mocked(api.get).mockResolvedValue([
      member({}),
      member({ id: 'u3', name: 'Suresh', email: '', phone: '9876543210' }),
    ] as never);
    const { container } = renderWithProviders(<TeamSection />);
    await waitFor(() => expect(container.querySelectorAll('li')).toHaveLength(2));
    const [first, second] = Array.from(container.querySelectorAll('li')).map((li) => ({
      name: li.querySelector('div.min-w-0 > div > p')!,
      contact: li.querySelector('div.min-w-0 > p')!,
    }));
    return { container, first: first!, second: second! };
  }

  it.each(MAIN)('%s: one truncated line each, the e-mail as plain text', async (lang) => {
    const { container, first, second } = await team(lang);
    expect(cls(first.name)).toBe('truncate text-meta font-medium text-text');
    expect(cls(first.contact)).toBe('truncate text-meta text-text-muted');
    expect(first.contact.innerHTML).toBe('manager@pump.in');
    expect(cls(second.contact)).toBe('truncate text-meta text-text-muted');
    expect(second.contact.innerHTML).toBe('9876543210');
    expect(container.querySelector('wbr')).toBeNull();
  });

  it.each(TALL)('%s: the same classes plus the markers that show them whole; the e-mail may break after its @', async (lang) => {
    const { container, first, second } = await team(lang);
    expect(cls(first.name)).toBe('truncate text-meta font-medium text-text team-member-name');
    expect(cls(first.contact)).toBe('truncate text-meta text-text-muted team-member-contact');
    expect(first.contact.innerHTML).toBe('manager@<wbr>pump.in');
    expect(first.contact.textContent).toBe('manager@pump.in');
    // A mobile number has no @: no break is added.
    expect(cls(second.contact)).toBe('truncate text-meta text-text-muted team-member-contact');
    expect(second.contact.innerHTML).toBe('9876543210');
    expect(container.querySelectorAll('wbr')).toHaveLength(1);
  });
});
