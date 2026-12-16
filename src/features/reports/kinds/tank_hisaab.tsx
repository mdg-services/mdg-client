import type { ReactElement } from 'react';

import { ArtIcon } from '@/components/ArtIcon';
import type { IconArt } from '@/lib/art';
import { rtlReady } from '@/lib/textDir';
import type { Lang } from '@/store/lang';
import { isRtl, type TankHisaabData } from '@dk/shared/types';

import { fuelArt } from '../nozzle';
import type { KindAlert, KindView, OverlayProps, Words } from '../types';

import { dayWords, fill as fillWords, fuelName, instantWords, litres, num, say, shareLines } from './_fmtTankerMoney';

/**
 * Tank Hisaab (ADR 0063): one tank from a low point to its next low point, as the sum a dealer does
 * on paper. What was in it, plus what the tankers brought, less what the nozzles sold, is what
 * should be left; beside it, what was left.
 *
 * The page never says who is at fault. Fuel that is missing came short in the tanker or was lost
 * afterwards, and these figures cannot tell the two apart.
 */

const T = {
  short: { hi: 'कम {n}', hl: 'Kam {n}', en: 'Short {n}' },
  ok: { hi: 'तेल का हिसाब पूरा है', hl: 'Tel ka hisaab poora hai', en: 'The fuel adds up' },
  over: { hi: 'हिसाब से {n} ज़्यादा', hl: 'Hisaab se {n} zyada', en: '{n} more than it should be' },
  normalLoss: {
    hi: 'इतनी बिक्री पर {n} तक की कमी सामान्य है।',
    hl: 'Itni bikri par {n} tak ki kami normal hai.',
    en: 'On this much sale, a loss of up to {n} is normal.',
  },
  okLess: { hi: 'सिर्फ़ {n} कम है, जो सामान्य है।', hl: 'Sirf {n} kam hai, jo normal hai.', en: 'Only {n} less, which is normal.' },
  okMore: { hi: 'सिर्फ़ {n} ज़्यादा है, जो सामान्य है।', hl: 'Sirf {n} zyada hai, jo normal hai.', en: 'Only {n} more, which is normal.' },
  sum: { hi: 'हिसाब', hl: 'Hisaab', en: 'How it adds up' },
  start: { hi: 'टैंक में था', hl: 'Tank mein tha', en: 'Was in the tank' },
  came: { hi: 'टैंकर से आया', hl: 'Tanker se aaya', en: 'Came by tanker' },
  sold: { hi: 'नोज़ल से बिका', hl: 'Nozzle se bika', en: 'Sold from the nozzles' },
  expected: { hi: 'इतना बचना चाहिए था', hl: 'Itna bachna chahiye tha', en: 'Should be left' },
  found: { hi: 'इतना बचा', hl: 'Itna bacha', en: 'Was left' },
  tankers: { hi: 'बीच में आए टैंकर', hl: 'Beech mein aaye tanker', en: 'Tankers in between' },
  noNumber: { hi: 'टैंकर नंबर दर्ज नहीं', hl: 'Tanker number darj nahi', en: 'Tanker number not recorded' },
  nozzles: { hi: 'हर नोज़ल की बिक्री', hl: 'Har nozzle ki bikri', en: 'Sold from each nozzle' },
  nozzle: { hi: 'नोज़ल {n}', hl: 'Nozzle {n}', en: 'Nozzle {n}' },
  tank: { hi: 'टैंक {n}', hl: 'Tank {n}', en: 'Tank {n}' },
  method: {
    hi: 'यह हिसाब टैंक के एक बार ख़ाली होने से अगली बार ख़ाली होने तक का है, क्योंकि तेल कम होने पर डिप सबसे सही आती है। नोज़ल की टेस्टिंग का तेल बिक्री में नहीं गिना है।',
    hl: 'Yeh hisaab tank ke ek baar khaali hone se agli baar khaali hone tak ka hai, kyunki tel kam hone par dip sabse sahi aati hai. Nozzle ki testing ka tel bikri mein nahi gina hai.',
    en: 'This is counted from one low point of the tank to the next, because the dip is most exact when the tank is low. Fuel used to test the nozzles is not counted as sold.',
  },
  shortTip: {
    hi: 'यह तेल या तो टैंकर में कम आया, या उसके बाद कम हुआ। अगला टैंकर ख़ाली कराने से पहले और बाद में डिप ज़रूर लीजिए।',
    hl: 'Yeh tel ya to tanker mein kam aaya, ya uske baad kam hua. Agla tanker khaali karane se pehle aur baad mein dip zaroor lijiye.',
    en: 'This fuel either came short in the tanker or was lost after that. Please take the dip before and after the next tanker is unloaded.',
  },
  overTip: {
    hi: 'ऐसा तब होता है जब कोई नोज़ल मीटर से कम तेल दे रहा हो, या टैंकर में तेल ज़्यादा आया हो। नोज़ल को 5 लीटर के माप से जाँच लीजिए।',
    hl: 'Aisa tab hota hai jab koi nozzle meter se kam tel de raha ho, ya tanker mein tel zyada aaya ho. Nozzle ko 5 litre ke maap se jaanch lijiye.',
    en: 'This happens when a nozzle gives less than its meter shows, or a tanker brought more. Please check the nozzles with the 5 litre measure.',
  },
  headOk: { hi: 'टैंक {t}: हिसाब पूरा है', hl: 'Tank {t}: hisaab poora hai', en: 'Tank {t}: the fuel adds up' },
  headShort: { hi: 'टैंक {t}: {n} कम', hl: 'Tank {t}: {n} kam', en: 'Tank {t}: {n} short' },
  headOver: { hi: 'टैंक {t}: {n} ज़्यादा', hl: 'Tank {t}: {n} zyada', en: 'Tank {t}: {n} extra' },
  alertLine: {
    hi: 'यह सामान्य कमी से ज़्यादा है। रिपोर्ट देख लीजिए।',
    hl: 'Yeh normal kami se zyada hai. Report dekh lijiye.',
    en: 'This is more than the normal loss. Please look at the report.',
  },
  alertOverLine: {
    hi: 'नोज़ल की जाँच करा लीजिए। रिपोर्ट देख लीजिए।',
    hl: 'Nozzle ki jaanch kara lijiye. Report dekh lijiye.',
    en: 'Please get the nozzles checked. The report has the details.',
  },
} satisfies Record<string, Words>;

/**
 * The pictures of this page, in one place. Each is a stand-in from another report until this one's
 * own are drawn: put the new name here and nothing else changes.
 */
const ART = {
  ok: 'tt-fine',
  short: 'tt-short',
  over: 'stock-size-unknown',
  start: 'stock-low',
  came: 'tanker',
  expected: 'tank-stock',
  found: 'stock-variation',
  tanker: 'tt-arrived',
  method: 'info',
  tip: 'tt-note',
} as const satisfies Record<string, IconArt>;

/** A figure or a date keeps its own order inside an Urdu sentence. */
const ltr = (text: string, lang: Lang): string => (isRtl(lang) ? rtlReady(text) : text);

function fill(w: Words, lang: Lang, vars: Record<string, string>): string {
  return fillWords(w, lang, Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, ltr(v, lang)])));
}

const gapOf = (d: TankHisaabData): string => litres(Math.abs(Math.round(d.shortL)));

function bigOf(d: TankHisaabData, lang: Lang): { art: IconArt; tone: string; title: string; sub: string } {
  const normal = fill(T.normalLoss, lang, { n: litres(d.allowedL) });
  if (d.verdict === 'short') return { art: ART.short, tone: 'rose', title: fill(T.short, lang, { n: gapOf(d) }), sub: normal };
  if (d.verdict === 'over') return { art: ART.over, tone: 'amber', title: fill(T.over, lang, { n: gapOf(d) }), sub: '' };
  const gap = Math.round(d.shortL);
  return {
    art: ART.ok,
    tone: 'mint',
    title: say(T.ok, lang),
    sub: gap === 0 ? '' : fill(gap > 0 ? T.okLess : T.okMore, lang, { n: gapOf(d) }),
  };
}

/** The one page, on a phone and in the chat panel alike. */
export function HisaabPage({ data: d, lang }: { data: TankHisaabData; lang: Lang }): ReactElement {
  const big = bigOf(d, lang);
  const sum: Array<{ key: string; art: IconArt; label: Words; when?: string; value: string; strong?: boolean }> = [
    { key: 'start', art: ART.start, label: T.start, when: d.from.at, value: litres(d.from.litres) },
    { key: 'came', art: ART.came, label: T.came, value: `+ ${litres(d.invoicedL)}` },
    { key: 'sold', art: fuelArt(d.fuelKey), label: T.sold, value: `− ${litres(d.soldL)}` },
    { key: 'expected', art: ART.expected, label: T.expected, value: litres(d.expectedL), strong: true },
    { key: 'found', art: ART.found, label: T.found, when: d.to.at, value: litres(d.to.litres), strong: true },
  ];
  return (
    <div className="rp-page" data-kind-view="tank_hisaab" data-verdict={d.verdict}>
      <section className="rp-big" data-tone={big.tone} data-testid="hisaab-big">
        <ArtIcon name={big.art} size={104} />
        <div>
          <p>
            {fill(T.tank, lang, { n: String(d.tankNo) })} · {fuelName(d.fuelKey, lang)}
          </p>
          <h2>{big.title}</h2>
          {big.sub ? <p>{big.sub}</p> : null}
        </div>
      </section>

      {d.verdict === 'ok' ? null : (
        <div className="rp-note" data-tone={d.verdict === 'short' ? 'rose' : 'amber'} data-testid="hisaab-tip">
          <ArtIcon name={ART.tip} size={46} />
          <p>{say(d.verdict === 'short' ? T.shortTip : T.overTip, lang)}</p>
        </div>
      )}

      <section className="rp-section">
        <h2>{say(T.sum, lang)}</h2>
        <ul className="rp-sum" data-testid="hisaab-sum">
          {sum.map((row) => (
            <li key={row.key} data-strong={row.strong ? '' : undefined}>
              <ArtIcon name={row.art} size={40} />
              <div>
                <span>{say(row.label, lang)}</span>
                {row.when ? <small>{ltr(instantWords(row.when, lang), lang)}</small> : null}
              </div>
              <bdi dir="ltr">{row.value}</bdi>
            </li>
          ))}
        </ul>
      </section>

      {d.tankers.length > 0 ? (
        <section className="rp-section">
          <h2>{say(T.tankers, lang)}</h2>
          <ul className="rp-invoices">
            {d.tankers.map((t) => (
              <li key={t.at} data-testid="hisaab-tanker">
                <ArtIcon name={ART.tanker} size={56} />
                <div className="rp-invoices__main">
                  {t.vehicleNo ? <strong dir="ltr">{t.vehicleNo}</strong> : <span>{say(T.noNumber, lang)}</span>}
                  <span className="rp-chip">{ltr(instantWords(t.at, lang), lang)}</span>
                </div>
                <div className="rp-invoices__side">{t.litres === null ? null : <bdi dir="ltr">{litres(t.litres)}</bdi>}</div>
              </li>
            ))}
          </ul>
          {d.droppedTankers > 0 ? <p className="rp-more">+{num(d.droppedTankers)}</p> : null}
        </section>
      ) : null}

      {d.nozzles.length > 1 ? (
        <section className="rp-section">
          <h2>{say(T.nozzles, lang)}</h2>
          <ul className="rp-facts">
            {d.nozzles.map((n) => (
              <li key={n.nozzleNo}>
                <small>{fill(T.nozzle, lang, { n: String(n.nozzleNo) })}</small>
                <strong dir="ltr">{litres(n.litres)}</strong>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="rp-note" data-tone="sky">
        <ArtIcon name={ART.method} size={46} />
        <p>{say(T.method, lang)}</p>
      </div>
    </div>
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
    bigOf(d, lang).title,
    d.verdict === 'short' && bigOf(d, lang).sub,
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
