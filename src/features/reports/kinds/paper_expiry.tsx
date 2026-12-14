import type { ReactElement } from 'react';

import { ArtIcon } from '@/components/ArtIcon';
import type { IconArt } from '@/lib/art';
import { useT } from '@/lib/i18n';
import { isTallScript } from '@/lib/tallScript';
import { templateWords, type LineWords } from '@/lib/templateWords';
import type { Lang } from '@/store/lang';
import { hasOwnWords } from '@dk/shared';
import type { PaperExpiryData } from '@dk/shared/types';

import { StatusBadge } from '../StatusBadge';
import { plainWords, sayWords, type KindAlert, type KindView, type OverlayProps, type ReportStatusKey, type Words } from '../types';

import { GlyphBox, Lead, Line, fmtDay, fmtDays, lineHeight, words, tw } from './_paperwork';
import { daysFromToday, istDay } from './dsr_sales/fmt';

/**
 * Papers running out (ADR 0056): TEAR-OFF CALENDAR LEAVES. Each paper is a small calendar
 * leaf with a coloured top band, a big day count and a bar; a paper that has run out has a
 * torn corner and an octagon. A row of leaves per vehicle is only this report, and the
 * big number is the answer. A paper that carries its end date is counted again from that date
 * against today (a card kept on Today for days must not say "ends in 3 days" on the day it ends in
 * one); only a paper with no date keeps the count it was sent with, and the footer then says so.
 */

type Data = PaperExpiryData;
type Item = Data['items'][number];

/**
 * The snapshot with each paper's days counted again from its own end date, against today. When every
 * paper had a date, "days counted from" is today; if any kept its sent count, the footer keeps the day
 * it was sent. `allLapsed` follows the new counts.
 */
export function liveData(data: Data, now: number = Date.now()): Data {
  if (data.items.length === 0) return data;
  let allLive = true;
  const items = data.items.map((i) => {
    const n = daysFromToday(i.validUntil, now);
    if (n === null) {
      allLive = false;
      return i;
    }
    return { ...i, daysLeft: n };
  });
  return {
    ...data,
    items,
    allLapsed: allLive ? items.every((i) => i.daysLeft < 0) : data.allLapsed,
    sentOn: allLive ? istDay(now) || data.sentOn : data.sentOn,
  };
}

/** The most vehicles drawn; the rest are counted in one line. */
export const MAX_VEHICLES = 8;

const DOC_NAMES: Record<string, Words> = {
  'road-permit': words('रोड परमिट', 'Road permit', 'Road permit'),
  'explosive-license': words('विस्फोटक लाइसेंस', 'Explosive licence', 'Explosive licence'),
  'vehicle-insurance': words('गाड़ी का बीमा', 'Gaadi ka beema', 'Insurance'),
  'fitness-license': words('फ़िटनेस सर्टिफ़िकेट', 'Fitness certificate', 'Fitness certificate'),
  'pollution-under-control': words('प्रदूषण (PUC)', 'Pollution (PUC)', 'Pollution (PUC)'),
  'calibration-certificate': words('कैलिब्रेशन सर्टिफ़िकेट', 'Calibration certificate', 'Calibration certificate'),
  'date-of-manufacture': words('निर्माण की तारीख़', 'Nirmaan ki date', 'Date of manufacture'),
};

/** The words the app has for a paper's name, or null for a paper only the portal names. */
function knownDocName(item: Pick<Item, 'docType'>): Words | null {
  return DOC_NAMES[item.docType.replace(/-by-rto$/, '')] ?? null;
}

/** The paper's name in the reader's language; an unknown one is shown as the portal wrote it. */
export function docName(item: Pick<Item, 'docType' | 'docLabel'>, lang: Lang): string {
  const known = knownDocName(item);
  if (known) return sayWords(known, lang);
  const label = (item.docLabel || item.docType).replace(/^\s*license type\s*[-:]\s*/i, '').trim();
  return label || item.docType;
}

/** Ran out or last day = problem (octagon); within 15 days = needs a look (triangle); else info. */
export function leafStatus(daysLeft: number): ReportStatusKey {
  if (daysLeft <= 1) return 'problem';
  if (daysLeft <= 15) return 'attention';
  return 'info';
}

/** The vehicles in the order they first appear (most urgent first), each with its papers. */
export function groupByVehicle(items: Item[]): Array<{ vehicleReg: string | null; items: Item[] }> {
  const order: Array<{ vehicleReg: string | null; items: Item[] }> = [];
  for (const item of items) {
    const reg = item.vehicleReg ?? null;
    let group = order.find((g) => g.vehicleReg === reg);
    if (!group) {
      group = { vehicleReg: reg, items: [] };
      order.push(group);
    }
    group.items.push(item);
  }
  return order;
}

const t = {
  daysLeft: words('दिन बाकी', 'din baaki', 'days left'),
  dayLeft: words('दिन बाकी', 'din baaki', 'day left'),
  daysAgo: words('दिन पहले', 'din pehle', 'days ago'),
  dayAgo: words('दिन पहले', 'din pehle', 'day ago'),
  ranOut: words('खत्म हो गया', 'Khatam ho gaya', 'Ran out'),
  lastDay: words('आख़िरी दिन', 'Aakhri din', 'Last day'),
  papersLabel: words('कागज़', 'Kagaz', 'Papers'),
};

/**
 * "3 days" as a line of its own, the piece a tail like "ends in 3 days" is written from: a language reads that tail
 * only when it has its word for days, so the tail is never half its language and half English.
 */
function daysWords(n: number): LineWords {
  return templateWords(n === 1 ? '{n} day' : '{n} days', { n }, { hi: `${n} दिन`, hl: `${n} din` });
}

/**
 * "Ends in 3 days", "ends today", "ran out 2 days ago" as the tail of a sentence. Built when drawn, not when the
 * module loads: the word tables are installed after this file is read.
 */
function timingWords(daysLeft: number): Words {
  if (daysLeft < 0) {
    const n = -daysLeft;
    return tw(
      words(`${n} दिन पहले खत्म हो गया`, `${n} din pehle khatam ho gaya`, `ran out ${fmtDays(n, 'en')} ago`),
      'ran out {fmtDays} ago',
      (l) => ({ fmtDays: fmtDays(n, l) }),
      [daysWords(n)],
    );
  }
  if (daysLeft === 0) return words('आज खत्म हो रहा है', 'aaj khatam ho raha hai', 'ends today');
  return tw(
    words(`${daysLeft} दिन में खत्म होगा`, `${daysLeft} din mein khatam hoga`, `ends in ${fmtDays(daysLeft, 'en')}`),
    'ends in {fmtDays}',
    (l) => ({ fmtDays: fmtDays(daysLeft, l) }),
    [daysWords(daysLeft)],
  );
}

/**
 * The tail that goes beside a paper's name in a line joined from the two (an alert, a share line, the line a screen reader
 * speaks). It is in the reader's own language only when the name is too (Hindi, Hinglish and English always are): a paper's
 * name in English, or the portal's own label for a paper we do not name, is never followed by words in another script.
 */
function tailBesideName(item: Pick<Item, 'docType' | 'daysLeft'>, lang: Lang): string {
  const when = timingWords(item.daysLeft);
  const known = knownDocName(item);
  const written = lang === 'hi' || lang === 'hl' || lang === 'en' || (known !== null && hasOwnWords(known, lang));
  return sayWords(written ? when : { hi: when.hi, hl: when.hl, en: when.en }, lang);
}

/**
 * One item as a sentence, as words: "Road permit of BR01GA1234 ends in 3 days." The paper's name and the tail are lines
 * of their own given as values, so a language reads the sentence only when it has words for the sentence, the name and
 * the tail; otherwise the whole sentence is the English. A paper only the portal names (its own English label) has no
 * words of its own in any other language, so that sentence is the English everywhere but Hindi and Hinglish.
 */
function itemSentenceWords(item: Item): Words {
  const plate = item.vehicleReg;
  const when = timingWords(item.daysLeft);
  const at = (lang: 'hi' | 'hl' | 'en'): { name: string; when: string } => ({ name: docName(item, lang), when: plainWords(when, lang) });
  const [hi, hl, en] = [at('hi'), at('hl'), at('en')];
  const base = plate
    ? words(`${plate} का ${hi.name} ${hi.when}।`, `${plate} ka ${hl.name} ${hl.when}.`, `${en.name} of ${plate} ${en.when}.`)
    : words(`${hi.name} ${hi.when}।`, `${hl.name} ${hl.when}.`, `${en.name} ${en.when}.`);
  const known = knownDocName(item);
  if (!known) return base;
  const written = plate
    ? tw(base, '{name} of {vehicleReg} {when}.', (l) => ({ name: plainWords(known, l), vehicleReg: plate, when: plainWords(when, l) }), [known, when])
    : tw(base, '{name} {when}.', (l) => ({ name: plainWords(known, l), when: plainWords(when, l) }), [known, when]);
  // Odia keeps reading what it read before (its own name for the paper, where its table has one, inside a sentence that is
  // otherwise English, and the tail as the old reading gave it: Odia's table line for the tail's exact words, else English)
  // until its table has a line for this sentence.
  const odiaName = docName(item, 'or');
  const odiaWhen = sayWords({ hi: when.hi, hl: when.hl, en: when.en }, 'or');
  return written.or !== undefined ? written : { ...written, or: plate ? `${odiaName} of ${plate} ${odiaWhen}.` : `${odiaName} ${odiaWhen}.` };
}

/** One item as a sentence: "Road permit of BR01GA1234 ends in 3 days." */
export function itemSentence(item: Item, lang: Lang): string {
  return sayWords(itemSentenceWords(item), lang);
}

/** How many more papers there are than the leaves drawn. */
export function hiddenCount(data: Data): number {
  const groups = groupByVehicle(data.items);
  const shown = groups.slice(0, MAX_VEHICLES).reduce((n, g) => n + g.items.length, 0);
  return data.items.length - shown + Math.max(0, data.moreCount);
}

// ── the leaf ────────────────────────────────────────────────────────────────

/** Whole-leaf outline; a lapsed paper has a torn, zig-zag bottom-right corner. */
function LeafShape({ torn }: { torn: boolean }): ReactElement {
  const d = torn
    ? 'M3,0 H97 Q100,0 100,3 V74 L93,79 L98,84 L89,89 L95,94 L84,100 H3 Q0,100 0,97 V3 Q0,0 3,0 Z'
    : 'M3,0 H97 Q100,0 100,3 V97 Q100,100 97,100 H3 Q0,100 0,97 V3 Q0,0 3,0 Z';
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false" className="absolute inset-0 h-full w-full text-border-strong">
      <path d={d} className="fill-surface" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Leaf({ item, lang, big = false }: { item: Item; lang: Lang; big?: boolean }): ReactElement {
  const status = leafStatus(item.daysLeft);
  const lapsed = item.daysLeft < 0;
  const n = Math.abs(item.daysLeft);
  const name = docName(item, lang);
  const tall = isTallScript(lang);
  const spoken = `${name}, ${lapsed ? tailBesideName(item, lang) : item.daysLeft === 0 ? sayWords(t.lastDay, lang) : `${n} ${sayWords(n === 1 ? t.dayLeft : t.daysLeft, lang)}`}`;
  const fill = lapsed ? 0 : Math.min(Math.max(item.daysLeft, 0), 30) / 30;
  const caption = lapsed
    ? sayWords(n === 1 ? t.dayAgo : t.daysAgo, lang)
    : item.daysLeft === 0
      ? sayWords(t.lastDay, lang)
      : sayWords(n === 1 ? t.dayLeft : t.daysLeft, lang);
  return (
    <li
      data-status={status}
      data-lapsed={lapsed ? 'yes' : 'no'}
      className={`relative flex flex-col ${big ? 'w-full max-w-[240px]' : 'w-[148px]'}`}
      style={{ minHeight: big ? 150 : 112 }}
    >
      <LeafShape torn={lapsed} />
      <span className="sr-only">{spoken}</span>
      <div className="relative flex flex-1 flex-col overflow-hidden rounded-[6px]" aria-hidden="true">
        {/* In the nine tall scripts only (index.css), the name stays beside the badge while its longest word fits
            there, else takes the line under it (Malayalam "ഇൻഷുറൻസ്" broke mid-word in the 148 px leaf). */}
        <div className={`relative flex items-start gap-1.5 px-1.5 pb-1.5 pt-3${tall ? ' leaf-head' : ''}`} style={{ backgroundColor: `var(--status-${status})` }}>
          {/* the two holes a tear-off calendar hangs from */}
          <span className="absolute left-3 top-1 h-1.5 w-1.5 rounded-full bg-surface" />
          <span className="absolute right-3 top-1 h-1.5 w-1.5 rounded-full bg-surface" />
          <StatusBadge status={status} lang={lang} showWord={false} className="!h-6 !w-6 shrink-0" />
          <span className={`min-w-0 text-subheading text-white ${lineHeight(lang)}${tall ? ' leaf-name' : ''}`} style={{ overflowWrap: 'break-word', hyphens: 'auto' }}>
            {name}
          </span>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center px-1 py-1 text-center">
          {lapsed ? <span className={`text-subheading text-status-problem-ink ${lineHeight(lang)}`}>{sayWords(t.ranOut, lang)}</span> : null}
          {item.daysLeft === 0 ? (
            <span className={`text-subheading text-text ${lineHeight(lang)}`}>{sayWords(t.lastDay, lang)}</span>
          ) : (
            <>
              <span className={`${big ? 'text-5xl' : 'text-4xl'} font-semibold leading-none text-text`}>{n}</span>
              <span className={`text-body text-text ${lineHeight(lang)}`}>{caption}</span>
            </>
          )}
          {item.validUntil ? (
            <span className={`mt-0.5 text-body text-text-muted ${lineHeight(lang)}`}>
              {sayWords(
                tw(words(`तक: ${fmtDay(item.validUntil, 'hi')}`, `Tak: ${fmtDay(item.validUntil, 'hl')}`, `Until ${fmtDay(item.validUntil, 'en')}`), 'Until {fmtDay}', (l) => ({ fmtDay: fmtDay(item.validUntil, l) })),
                lang,
              )}
            </span>
          ) : null}
        </div>
        <div className="mx-2 mb-2 h-1.5 overflow-hidden rounded-full bg-border">
          <div className="h-full rounded-full" style={{ width: `${Math.round(fill * 100)}%`, backgroundColor: `var(--status-${status})` }} />
        </div>
      </div>
    </li>
  );
}

function VehicleBlock({ group, lang }: { group: { vehicleReg: string | null; items: Item[] }; lang: Lang }): ReactElement {
  const outlet = group.vehicleReg === null;
  return (
    <section aria-label={group.vehicleReg ?? sayWords(t.papersLabel, lang)} data-vehicle={group.vehicleReg ?? 'outlet'} className="space-y-2">
      {outlet ? null : (
        <h3 dir="ltr" className="inline-block rounded-md border border-border-strong bg-surface px-2 py-0.5 text-subheading tracking-wider text-text">{group.vehicleReg}</h3>
      )}
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {group.items.map((item) => (
          <Leaf key={`${item.docType}-${item.validUntil ?? item.daysLeft}`} item={item} lang={lang} big={outlet && group.items.length === 1} />
        ))}
      </ul>
    </section>
  );
}

function leadOf(data: Data, lang: Lang): string {
  const first = data.items[0];
  if (!first) {
    return sayWords(words('कोई कागज़ खत्म होने वाला नहीं है।', 'Koi kagaz khatam hone wala nahi hai.', 'No paper is running out.'), lang);
  }
  return itemSentence(first, lang);
}

function whatToDo(data: Data, lang: Lang): string {
  if (data.scope === 'tanker') {
    return sayWords(
      words(
        'अथॉरिटी से रिन्यू करवाएँ। नई तारीख़ हमें रोज़ की जाँच में दिख जाएगी। आपको कुछ अपलोड नहीं करना।',
        'Authority se renew karwayein. Nayi date hamein roz ki jaanch mein dikh jayegi. Aapko kuch upload nahi karna.',
        'Renew with the authority. We will see the new date in our daily read. Nothing to upload.',
      ),
      lang,
    );
  }
  return sayWords(
    data.askId
      ? words('कृपया नया कागज़ हमें भेज दीजिए। फाइल हम कर देंगे।', 'Kripya naya kagaz hamein bhej dijiye. File hum kar denge.', 'Please send us the new paper. We will file it.')
      : words('अथॉरिटी से रिन्यू करवाएँ, फिर नया कागज़ हमें भेज दीजिए।', 'Authority se renew karwayein, phir naya kagaz hamein bhej dijiye.', 'Renew it with the authority, then send us the new paper.'),
    lang,
  );
}

/** "and 3 more papers": one line for one paper and one for several, so the noun is part of the line and never a word handed in. */
function morePapers(more: number): Words {
  const base = (en: string): Words => words(`और ${more} कागज़`, `Aur ${more} kagaz`, en);
  return more === 1
    ? tw(base(`and ${more} more paper`), 'and {more} more paper', { more })
    : tw(base(`and ${more} more papers`), 'and {more} more papers', { more });
}

function Overlay({ data: sent, lang }: OverlayProps<'paper_expiry'>): ReactElement {
  const data = liveData(sent);
  const groups = groupByVehicle(data.items).slice(0, MAX_VEHICLES);
  const more = hiddenCount(data);
  return (
    <div data-kind="paper_expiry" className="space-y-4 p-4">
      <Lead lang={lang}>{leadOf(data, lang)}</Lead>
      {data.allLapsed && data.items.length > 1 ? (
        <Line lang={lang}>{sayWords(words('इस सूची के सभी कागज़ खत्म हो चुके हैं।', 'Is list ke sabhi kagaz khatam ho chuke hain.', 'Every paper on this list has run out.'), lang)}</Line>
      ) : null}
      <div className="space-y-4">
        {groups.map((g) => (
          <VehicleBlock key={g.vehicleReg ?? 'outlet'} group={g} lang={lang} />
        ))}
      </div>
      {more > 0 ? (
        <Line lang={lang} className="font-semibold">
          {sayWords(morePapers(more), lang)}
        </Line>
      ) : null}
      {data.items.length > 0 ? <Line lang={lang}>{whatToDo(data, lang)}</Line> : null}
      <Line lang={lang} className="text-text-muted">
        {sayWords(tw(words(`दिनों की गिनती ${fmtDay(data.sentOn, 'hi')} से`, `Din ki ginti ${fmtDay(data.sentOn, 'hl')} se`, `Days counted from ${fmtDay(data.sentOn, 'en')}`), 'Days counted from {fmtDay}', (l) => ({ fmtDay: fmtDay(data.sentOn, l) })), lang)}
      </Line>
    </div>
  );
}

// ── the phone page (owner's design, 14 Dec 2026) ─────────────────────────────

/** The picture for each paper; one only the portal names gets the plain paper. */
const DOC_ART: Record<string, IconArt> = {
  'fitness-license': 'paper-fitness',
  'vehicle-insurance': 'paper-insurance',
  'explosive-license': 'paper-peso',
  'road-permit': 'paper-permit',
  'pollution-under-control': 'paper-puc',
  'calibration-certificate': 'paper-calibration',
  'date-of-manufacture': 'paper-made',
};
function docArt(item: Pick<Item, 'docType'>): IconArt {
  return DOC_ART[item.docType.replace(/-by-rto$/, '')] ?? 'paper-other';
}

/** The days-left ring: fills over 30 days, amber while counting down, full red once it ran out. */
function DaysRing({ item, lang }: { item: Item; lang: Lang }): ReactElement {
  const lapsed = item.daysLeft < 0;
  const n = Math.abs(item.daysLeft);
  const share = lapsed ? 1 : Math.min(Math.max(item.daysLeft, 0), 30) / 30;
  const C = 2 * Math.PI * 26;
  const caption = lapsed ? sayWords(n === 1 ? t.dayAgo : t.daysAgo, lang) : item.daysLeft === 0 ? '' : sayWords(n === 1 ? t.dayLeft : t.daysLeft, lang);
  return (
    <span className="rp-ring" data-lapsed={lapsed || undefined} data-status={leafStatus(item.daysLeft)} aria-hidden="true">
      <svg viewBox="0 0 64 64" focusable="false">
        <circle cx="32" cy="32" r="26" className="rp-ring__track" />
        <circle cx="32" cy="32" r="26" className="rp-ring__fill" strokeDasharray={`${C * share} ${C}`} transform="rotate(-90 32 32)" />
      </svg>
      <span className="rp-ring__text">
        {lapsed ? <small className="rp-ring__out">{sayWords(t.ranOut, lang)}</small> : null}
        {item.daysLeft === 0 ? <small>{sayWords(t.lastDay, lang)}</small> : <b>{n}</b>}
        {caption ? <small>{caption}</small> : null}
      </span>
    </span>
  );
}

/**
 * Papers running out as one page (owner's design, 14 Dec 2026): how many need attention (how many ran out, how many end
 * soon), then the papers under each tanker's plate, each with its picture, a days-left ring and its last date, then
 * what to do. Each paper once: the detailed-report fold drew every paper, its days and its date a second time.
 */
export function PaperPage({ data: sent, lang }: { data: Data; lang: Lang }): ReactElement {
  const tr = useT();
  const data = liveData(sent);
  const groups = groupByVehicle(data.items).slice(0, MAX_VEHICLES);
  const more = hiddenCount(data);
  const out = data.items.filter((i) => i.daysLeft < 0).length;
  const soon = data.items.length - out;
  const n = data.items.length;
  return (
    <div className="rp-page" data-kind="paper_expiry">
      <section className="rp-big" data-tone={n === 0 ? 'mint' : data.allLapsed ? 'rose' : 'amber'} data-testid="paper-big">
        <ArtIcon name={n === 0 ? 'paper-fine' : 'paper-attention'} size={104} />
        <div>
          <h2>{n === 0 ? sayWords(words('कोई कागज़ खत्म होने वाला नहीं है।', 'Koi kagaz khatam hone wala nahi hai.', 'No paper is running out.'), lang) : n === 1 ? tr('report.paper.needOne') : tr('report.paper.need', { n })}</h2>
          {n > 0 ? (
            <p className="rp-chips">
              {out > 0 ? <span className="rp-chip" data-tone="rose"><b>{out}</b> {tr('report.paper.ranOut')}</span> : null}
              {soon > 0 ? <span className="rp-chip" data-tone="amber"><b>{soon}</b> {tr('report.paper.soon')}</span> : null}
            </p>
          ) : null}
        </div>
      </section>

      {groups.map((g) => (
        <section key={g.vehicleReg ?? 'outlet'} className="rp-group" data-vehicle={g.vehicleReg ?? 'outlet'}>
          <header>
            <ArtIcon name={g.vehicleReg ? 'paper-tanker' : 'paper-outlet'} size={48} />
            {g.vehicleReg ? <span className="rp-plate-pill" dir="ltr">{g.vehicleReg}</span> : <strong>{sayWords(t.papersLabel, lang)}</strong>}
          </header>
          <ul>
            {g.items.map((item) => (
              <li key={`${item.docType}-${item.validUntil ?? item.daysLeft}`} className="rp-paper" data-status={leafStatus(item.daysLeft)} data-lapsed={item.daysLeft < 0 ? 'yes' : 'no'}>
                <span className="sr-only">{itemSentence(item, lang)}</span>
                <ArtIcon name={docArt(item)} size={56} />
                <strong aria-hidden="true">{docName(item, lang)}</strong>
                <DaysRing item={item} lang={lang} />
                {item.validUntil ? (
                  <span className="rp-paper__until" aria-hidden="true">
                    <ArtIcon name="calendar" size={22} />
                    <span>
                      <small>{tr('report.paper.until')}</small>
                      <b>{fmtDay(item.validUntil, lang)}</b>
                    </span>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {more > 0 ? <p className="rp-quiet">{sayWords(morePapers(more), lang)}</p> : null}

      {n > 0 ? (
        <div className="rp-note" data-tone="amber">
          <ArtIcon name="paper-renew" size={44} />
          <p><span>{whatToDo(data, lang)}</span></p>
        </div>
      ) : null}
    </div>
  );
}

/** The 40 x 28 mini signature: a tear-off calendar leaf. */
function Glyph({ size = 28 }: { size?: number }): ReactElement {
  return (
    <GlyphBox size={size}>
      <path d="M11 4.5h18a2 2 0 0 1 2 2V23l-3 2.5-2-2-2 2-2-2-2 2H11a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M9 10h22" stroke="currentColor" strokeWidth="5" />
      <circle cx="14.5" cy="3.5" r="1.4" fill="currentColor" />
      <circle cx="25.5" cy="3.5" r="1.4" fill="currentColor" />
      <path d="M15 17.5h10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </GlyphBox>
  );
}

function headline(sent: Data, lang: Lang): string {
  const data = liveData(sent);
  const first = data.items[0];
  if (!first) return sayWords(words('कागज़ खत्म होने वाले', 'Kagaz khatam hone wale', 'Papers running out'), lang);
  const more = data.items.length - 1 + Math.max(0, data.moreCount);
  // The sentence's own full stop goes before the count. On an Urdu page the stop may be Urdu's (۔), and an
  // English sentence ends in an invisible isolate mark (U+2069), so the stop is found just before it; other
  // pages end in the stop itself.
  const sentence = itemSentenceWords(first);
  const base = sayWords(sentence, lang).replace(/[.।۔](\u2069*)$/, '$1');
  // The count is in the reader's own words only when the sentence beside it is: an English sentence is never followed by a
  // count in another language (Hindi, Hinglish, English and Odia read as they always did).
  const plus = tw(words(`और ${more}`, `aur ${more}`, `+${more} more`), '+{more} more', { more });
  const plain = lang === 'hi' || lang === 'hl' || lang === 'en' || lang === 'or' || hasOwnWords(sentence, lang);
  return more > 0 ? `${base} (${sayWords(plain ? plus : { hi: plus.hi, hl: plus.hl, en: plus.en }, lang)})` : base;
}

/** Anything within 15 days (or already out) is worth a card; further than that is not. */
function alert(sent: Data, lang: Lang): KindAlert | null {
  const data = liveData(sent);
  const urgent = data.items.reduce<Item | null>((best, i) => (best === null || i.daysLeft < best.daysLeft ? i : best), null);
  if (!urgent || urgent.daysLeft > 15) return null;
  const name = docName(urgent, lang);
  const when = tailBesideName(urgent, lang);
  const head = urgent.vehicleReg ? `${urgent.vehicleReg}: ${name} ${when}` : `${name} ${when}`;
  return {
    headline: head,
    line: data.scope === 'tanker' ? sayWords(words('अथॉरिटी से रिन्यू करवाएँ। आपको कुछ अपलोड नहीं करना।', 'Authority se renew karwayein. Aapko kuch upload nahi karna.', 'Renew it with the authority. Nothing to upload.'), lang) : whatToDo(data, lang),
    severity: leafStatus(urgent.daysLeft) === 'problem' ? 'problem' : 'attention',
  };
}

function share(sent: Data, lang: Lang): string {
  const data = liveData(sent);
  const lines = [
    sayWords(tw(words(`कागज़ खत्म होने वाले (${fmtDay(data.sentOn, 'hi')} तक का हाल)`, `Kagaz khatam hone wale (${fmtDay(data.sentOn, 'hl')} tak ka haal)`, `Papers running out (as of ${fmtDay(data.sentOn, 'en')})`), 'Papers running out (as of {fmtDay})', (l) => ({ fmtDay: fmtDay(data.sentOn, l) })), lang),
  ];
  for (const item of data.items) {
    const who = item.vehicleReg ? `${item.vehicleReg} · ` : '';
    const until = item.validUntil ? ` (${fmtDay(item.validUntil, lang)})` : '';
    lines.push(`${who}${docName(item, lang)}: ${tailBesideName(item, lang)}${until}`);
  }
  if (data.moreCount > 0) {
    lines.push(sayWords(tw(words(`और ${data.moreCount} कागज़`, `Aur ${data.moreCount} kagaz`, `and ${data.moreCount} more`), 'and {moreCount} more', { moreCount: data.moreCount }), lang));
  }
  return lines.join('\n');
}

export const view: KindView<'paper_expiry'> = {
  kind: 'paper_expiry',
  Overlay,
  Glyph,
  tile: () => null,
  alert,
  headline,
  share,
};
