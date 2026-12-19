import { ChevronDown } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { ArtIcon } from '@/components/ArtIcon';
import type { IconArt } from '@/lib/art';
import type { Lang } from '@/store/lang';
import type { TankHisaabData } from '@dk/shared/types';

import { fuelArt } from '../nozzle';
import type { KindAlert, KindView, OverlayProps, Words } from '../types';

import { dayWords, fuelName, instantWords, litres, num, say, shareLines } from './_fmtTankerMoney';
import { fill, ltr, signedGap } from './_hisaabFmt';
import { T } from './_hisaabWords';

/**
 * Tank Hisaab (ADR 0063): one tank from a low point to its next low point, as the sum a dealer does
 * on paper. What was in it, plus what the tankers brought, less what the nozzles sold, is what
 * should be left; beside it, what was left.
 *
 * The page never says who is at fault. Fuel that is missing came short in the tanker or was lost
 * afterwards, and these figures cannot tell the two apart.
 */

/** The pictures of this page, in one place. */
const ART = {
  ok: 'hisaab-ok',
  short: 'hisaab-short',
  over: 'hisaab-over',
  start: 'hisaab-was',
  came: 'hisaab-came',
  expected: 'hisaab-should',
  tanker: 'hisaab-tanker',
  tip: 'hisaab-tip',
  how1: 'calendar',
  how2: 'hisaab',
  how3: 'hisaab-should',
  how4: 'stock-variation',
  why: 'kavach-target',
} as const satisfies Record<string, IconArt>;

const gapOf = (d: TankHisaabData): string => litres(Math.abs(Math.round(d.shortL)));

const BIG = {
  ok: { art: ART.ok, tone: 'mint', title: T.ok, line: T.okLine },
  short: { art: ART.short, tone: 'rose', title: T.short, line: T.shortLine },
  over: { art: ART.over, tone: 'amber', title: T.over, line: T.overLine },
} as const;

const bigTitle = (d: TankHisaabData, lang: Lang): string => fill(BIG[d.verdict].title, lang, { n: gapOf(d) });

/** What the difference means: inside the loss the rules allow, or not. Extra fuel has no such rule. */
function meaningOf(d: TankHisaabData, lang: Lang): string {
  if (d.verdict === 'over') return say(T.extraCheck, lang);
  if (d.verdict === 'short') return fill(T.limit, lang, { n: litres(d.allowedL) });
  return d.shortL < 0 ? say(T.extraFine, lang) : fill(T.within, lang, { n: litres(d.allowedL) });
}

/** One tanker's number, or how many came. */
function tankersLine(d: TankHisaabData, lang: Lang): string {
  const n = d.tankers.length + d.droppedTankers;
  if (n > 1) return fill(T.manyTankers, lang, { n: String(n) });
  return d.tankers[0]?.vehicleNo ?? '';
}

/**
 * The one page, on a phone and in the chat panel alike, to the owner's design (16 Dec 2026): the
 * answer, the sum, what was left, the other tanks, and how it is worked out. The design is a wide
 * one; on a phone the steps of how it works are two rows of two.
 */
export function HisaabPage({ data: d, lang, tanks }: { data: TankHisaabData; lang: Lang; tanks?: ReactNode }): ReactElement {
  const big = BIG[d.verdict];
  const meaning = meaningOf(d, lang);
  const sum: Array<{ key: string; sign?: string; art: IconArt; label: Words; value: number; at?: string }> = [
    { key: 'start', art: ART.start, label: T.start, value: d.from.litres, at: d.from.at },
    { key: 'came', sign: '+', art: ART.came, label: T.came, value: d.invoicedL },
    { key: 'sold', sign: '−', art: fuelArt(d.fuelKey), label: T.sold, value: d.soldL },
    { key: 'expected', sign: '=', art: ART.expected, label: T.expected, value: d.expectedL },
  ];
  const how: Array<[IconArt, Words]> = [
    [ART.how1, T.how1],
    [ART.how2, T.how2],
    [ART.how3, T.how3],
    [ART.how4, T.how4],
  ];
  return (
    <div className="rp-page hs" data-kind-view="tank_hisaab" data-verdict={d.verdict} data-tone={big.tone}>
      <section className="hs-big" data-testid="hisaab-big" data-tone={big.tone}>
        <ArtIcon name={big.art} size={92} />
        <div>
          <p className="hs-big__tank">
            {fill(T.tank, lang, { n: String(d.tankNo) })} · {fuelName(d.fuelKey, lang)}
          </p>
          <h2>{bigTitle(d, lang)}</h2>
          <p>{say(big.line, lang)}</p>
        </div>
        <div className="hs-big__net">
          <span>{say(T.net, lang)}</span>
          <strong dir="ltr">{signedGap(d)}</strong>
          <em>{meaning}</em>
        </div>
      </section>

      {d.verdict === 'ok' ? null : (
        <div className="rp-note" data-tone={big.tone} data-testid="hisaab-tip">
          <ArtIcon name={ART.tip} size={46} />
          <p>{say(d.verdict === 'short' ? T.shortTip : T.overTip, lang)}</p>
        </div>
      )}

      <ul className="hs-card hs-sum" data-testid="hisaab-sum" data-wide={sum.some((c) => c.value >= 99_999.5) || undefined}>
        {sum.map((c) => (
          <li key={c.key} data-cell={c.key}>
            {c.sign ? <i aria-hidden>{c.sign}</i> : null}
            <ArtIcon name={c.art} size={44} />
            <span>
              {say(c.label, lang)}
              {c.at ? <ReadAt at={c.at} lang={lang} /> : null}
            </span>
            <strong dir="ltr">{litres(c.value)}</strong>
          </li>
        ))}
      </ul>

      <section className="hs-card hs-left" data-testid="hisaab-left">
        <h2>{say(T.actual, lang)}</h2>
        <dl>
          <div>
            <dt>{say(T.calculated, lang)}</dt>
            <dd dir="ltr">{litres(d.expectedL)}</dd>
          </div>
          <div>
            <dt>
              {say(T.dip, lang)}
              <small>{ltr(instantWords(d.to.at, lang), lang)}</small>
            </dt>
            <dd dir="ltr">{litres(d.to.litres)}</dd>
          </div>
        </dl>
        <p className="hs-left__gap" data-tone={big.tone}>
          <span>{say(T.difference, lang)}</span>
          <strong dir="ltr">{signedGap(d)}</strong>
        </p>
      </section>

      <Readings data={d} lang={lang} />

      {tanks}

      {d.tankers.length > 0 || (!hasReadings(d) && d.nozzles.length > 1) ? <Tankers data={d} lang={lang} /> : null}

      <section className="hs-card hs-how">
        <h2>{say(T.how, lang)}</h2>
        <ol>
          {how.map(([art, w], i) => (
            <li key={i}>
              <ArtIcon name={art} size={46} lazy />
              <span>{say(w, lang)}</span>
            </li>
          ))}
        </ol>
        <p>{say(T.testing, lang)}</p>
      </section>

      <section className="hs-why">
        <ArtIcon name={ART.why} size={52} lazy />
        <div>
          <h2>{say(T.why, lang)}</h2>
          <p>{say(T.whyLine, lang)}</p>
        </div>
      </section>
    </div>
  );
}

/** Each tanker and each nozzle, folded: the sum above already holds their totals. */
function Tankers({ data: d, lang }: { data: TankHisaabData; lang: Lang }): ReactElement {
  const came = tankersLine(d, lang);
  const onlyTankers = hasReadings(d);
  return (
    <details className="hs-card hs-more">
      <summary>
        <ArtIcon name={ART.tanker} size={40} lazy />
        <span>
          {say(onlyTankers ? T.tankers : T.more, lang)}
          {came ? <small>{came}</small> : null}
        </span>
        <ChevronDown size={20} aria-hidden />
      </summary>
      {d.tankers.length > 0 ? (
        <section>
          {onlyTankers ? null : <h3>{say(T.tankers, lang)}</h3>}
          <ul>
            {d.tankers.map((t) => (
              <li key={t.at} data-testid="hisaab-tanker">
                <div>
                  {t.vehicleNo ? <b dir="ltr">{t.vehicleNo}</b> : <span>{say(T.noNumber, lang)}</span>}
                  <small>{ltr(instantWords(t.at, lang), lang)}</small>
                </div>
                {t.litres === null ? null : <strong dir="ltr">{litres(t.litres)}</strong>}
              </li>
            ))}
          </ul>
          {d.droppedTankers > 0 ? <p className="rp-more">+{num(d.droppedTankers)}</p> : null}
        </section>
      ) : null}
      {!onlyTankers && d.nozzles.length > 1 ? (
        <section>
          <h3>{say(T.nozzles, lang)}</h3>
          <ul>
            {d.nozzles.map((n) => (
              <li key={n.nozzleNo}>
                <b>{fill(T.nozzle, lang, { n: String(n.nozzleNo) })}</b>
                <strong dir="ltr">{litres(n.litres)}</strong>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </details>
  );
}

/** Reports sent before 19 Dec 2026 carry no meter readings. */
const hasReadings = (d: TankHisaabData): boolean => d.nozzles.some((n) => n.meterStart !== undefined && n.meterEnd !== undefined);

/** "15 Dec" over "3:00 pm": the day and the time of one reading, on two lines. */
function ReadAt({ at, lang }: { at: string; lang: Lang }): ReactElement {
  const words = instantWords(at, lang);
  const cut = words.indexOf(', ');
  const day = cut < 0 ? words : words.slice(0, cut);
  const time = cut < 0 ? '' : words.slice(cut + 2);
  return (
    <small className="hs-at">
      <span>{ltr(day, lang)}</span>
      {time ? <span>{ltr(time, lang)}</span> : null}
    </small>
  );
}

/** A meter as the pump prints it: Indian grouping, two decimals. */
const fixed = (n: number | undefined, digits: number): string =>
  n === undefined ? '—' : new Intl.NumberFormat('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
const meter = (n: number | undefined): string => fixed(n, 2);

/**
 * The meter readings the sale was worked out from (owner, 19 Dec 2026): every nozzle's meter at the two
 * low points, read once in the header. Folded: the answer comes first, the proof under it. Through the
 * meters, less testing, is the "Sold from the nozzles" of the sum above, to the litre.
 */
function Readings({ data: d, lang }: { data: TankHisaabData; lang: Lang }): ReactElement {
  const known = hasReadings(d);
  const meterL = d.soldL + d.testL;
  return (
    <details className="hs-card hs-more hs-read" data-testid="hisaab-readings">
      <summary>
        <ArtIcon name={fuelArt(d.fuelKey)} size={40} lazy />
        <span>
          {say(T.readings, lang)}
          <small className="hs-read__span" dir="ltr">
            <span>{instantWords(d.from.at, lang)}</span> → <span>{instantWords(d.to.at, lang)}</span>
          </small>
        </span>
        <ChevronDown size={20} aria-hidden />
      </summary>
      {known ? (
        <section>
          <table>
            <thead>
              <tr>
                <th scope="col">{say(T.nozzleCol, lang)}</th>
                <th scope="col">
                  {say(T.opening, lang)}
                  <ReadAt at={d.from.at} lang={lang} />
                </th>
                <th scope="col">
                  {say(T.closing, lang)}
                  <ReadAt at={d.to.at} lang={lang} />
                </th>
                <th scope="col">{say(T.litresCol, lang)}</th>
              </tr>
            </thead>
            <tbody>
              {d.nozzles.map((n) => (
                <tr key={n.nozzleNo} data-testid="hisaab-reading">
                  <th scope="row">{num(n.nozzleNo)}</th>
                  <td dir="ltr">{meter(n.meterStart)}</td>
                  <td dir="ltr">{meter(n.meterEnd)}</td>
                  <td dir="ltr">{fixed(n.meterL, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl>
            {d.testL > 0 ? (
              <>
                <div>
                  <dt>{say(T.throughMeters, lang)}</dt>
                  <dd dir="ltr">{litres(meterL)}</dd>
                </div>
                <div>
                  <dt>{say(T.testingOut, lang)}</dt>
                  <dd dir="ltr">−{litres(d.testL)}</dd>
                </div>
              </>
            ) : null}
            <div data-total>
              <dt>{say(T.sold, lang)}</dt>
              <dd dir="ltr">{litres(d.soldL)}</dd>
            </div>
          </dl>
          <p>{say(T.readNote, lang)}</p>
        </section>
      ) : (
        <section>
          <p>{say(T.noReadings, lang)}</p>
        </section>
      )}
    </details>
  );
}

function Overlay({ data, lang }: OverlayProps<'tank_hisaab'>): ReactElement {
  return (
    <div className="p-4">
      <HisaabPage data={data} lang={lang} />
    </div>
  );
}

/** 40 x 28 mini: a tank on its side with its level low, and a tick or a stop on it. */
function Glyph({ size = 28 }: { size?: number }): ReactElement {
  return (
    <svg width={Math.round((size * 40) / 28)} height={size} viewBox="0 0 40 28" aria-hidden="true" focusable="false">
      <rect x="4" y="6" width="32" height="17" rx="8.5" fill="#ffffff" stroke="currentColor" strokeWidth="2" />
      <path d="M6.2 18 H33.8 Q31.5 22 27.5 22 H12.5 Q8.5 22 6.2 18 Z" fill="currentColor" opacity="0.55" />
      <path d="M20 2 V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function headline(d: TankHisaabData, lang: Lang): string {
  const w = d.verdict === 'short' ? T.headShort : d.verdict === 'over' ? T.headOver : T.headOk;
  return fill(w, lang, { t: String(d.tankNo), n: gapOf(d) });
}

function alert(d: TankHisaabData, lang: Lang): KindAlert | null {
  if (d.verdict === 'ok') return null;
  return {
    headline: headline(d, lang),
    line: say(d.verdict === 'short' ? T.alertLine : T.alertOverLine, lang),
    severity: d.verdict === 'short' ? 'problem' : 'attention',
  };
}

function share(d: TankHisaabData, lang: Lang): string {
  const at = (iso: string): string => instantWords(iso, lang);
  return shareLines([
    `${say(NAMES, lang)} · ${fill(T.tank, lang, { n: String(d.tankNo) })} (${fuelName(d.fuelKey, lang)})`,
    `${say(T.start, lang)} (${at(d.from.at)}): ${litres(d.from.litres)}`,
    `${say(T.came, lang)}: ${litres(d.invoicedL)}`,
    ...d.tankers.map((t) => `  ${dayWords(t.at, lang)}: ${t.vehicleNo ?? say(T.noNumber, lang)}${t.litres === null ? '' : `, ${litres(t.litres)}`}`),
    `${say(T.sold, lang)}: ${litres(d.soldL)}`,
    `${say(T.expected, lang)}: ${litres(d.expectedL)}`,
    `${say(T.found, lang)} (${at(d.to.at)}): ${litres(d.to.litres)}`,
    bigTitle(d, lang),
    d.verdict === 'short' && fill(T.normalLoss, lang, { n: litres(d.allowedL) }),
  ]);
}

/** The report's name, the same words `kindStyle` prints in the header. */
const NAMES: Words = { hi: 'टैंक का हिसाब', hl: 'Tank ka hisaab', en: 'Tank Hisaab' };

export const view: KindView<'tank_hisaab'> = {
  kind: 'tank_hisaab',
  Overlay,
  Glyph,
  // It comes after a tanker is sold down, not every day: a card when fuel is missing, else a row in Reports.
  tile: () => null,
  alert,
  headline,
  share,
};
