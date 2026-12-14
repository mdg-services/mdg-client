import { Info } from 'lucide-react';
import type { ReactElement } from 'react';

import { ArtIcon } from '@/components/ArtIcon';
import { useT } from '@/lib/i18n';

import { isTallScript } from '@/lib/tallScript';
import { rtlReady } from '@/lib/textDir';
import type { Lang } from '@/store/lang';
import { isRtl, type CalibrationClaimData } from '@dk/shared/types';

import { sayWords, type KindView, type OverlayProps, type Words } from '../types';

import { FiledByLine, GlyphBox, Lead, Line, fmtDay, fmtNozzles, fmtNum, fmtRs, istOf, lineHeight, words, tw } from './_paperwork';

/**
 * Calibration subsidy claim (ADR 0056), for owners only: a CHEQUE STUB. A perforated left
 * edge with notches, the amount large in a frame, and one small nozzle icon per nozzle,
 * grouped by dispenser. A stub with a perforation and a rupee amount is the only
 * "money coming" picture in the app.
 */

type Data = CalibrationClaimData;
type Unit = Data['units'][number];

const t = {
  notInClaim: words('इस दावे में नहीं', 'Is claim mein nahi', 'Not in this claim'),
  dispensers: words('डिस्पेंसर', 'Dispenser', 'Dispensers'),
  reference: (ref: string): Words => tw(words(`IndianOil रेफरेंस: ${ref}`, `IndianOil reference: ${ref}`, `IndianOil reference ${ref}`), 'IndianOil reference {ref}', { ref }),
  noReference: words('पोर्टल ने कोई रेफरेंस नहीं दिखाया।', 'Portal ne koi reference nahi dikhaya.', 'No reference shown by the portal.'),
  stubYear: words('साल', 'Saal', 'Year'),
};

function lead(data: Data, lang: Lang): string {
  const fy = data.financialYear;
  return sayWords(
    tw(words(
      `हमने आपका कैलिब्रेशन सब्सिडी का दावा ${fy} के लिए जमा कर दिया है।`,
      `Humne aapka calibration subsidy ka claim ${fy} ke liye jama kar diya hai.`,
      `We filed your calibration subsidy claim for ${fy}.`,
    ), 'We filed your calibration subsidy claim for {fy}.', { fy }),
    lang,
  );
}

/** "for 12 nozzles (₹1,050 each)" or, when some were left out, "for 10 of 12 nozzles". */
export function nozzleLine(data: Data, lang: Lang): string {
  const each = fmtRs(data.amountPerNozzle, lang);
  const partial = data.nozzlesIncluded < data.nozzleCount;
  if (partial) {
    return sayWords(
      tw(
        words(
          `${data.nozzleCount} में से ${data.nozzlesIncluded} नोज़ल के लिए (हर नोज़ल ${each})`,
          `${data.nozzleCount} mein se ${data.nozzlesIncluded} nozzle ke liye (har nozzle ${each})`,
          `for ${data.nozzlesIncluded} of ${data.nozzleCount} nozzles (${each} each)`,
        ),
        'for {nozzlesIncluded} of {nozzleCount} nozzles ({each} each)',
        { nozzlesIncluded: data.nozzlesIncluded, nozzleCount: data.nozzleCount, each },
      ),
      lang,
    );
  }
  return sayWords(
    tw(
      words(`${fmtNozzles(data.nozzlesIncluded, 'hi')} के लिए (हर नोज़ल ${each})`, `${fmtNozzles(data.nozzlesIncluded, 'hl')} ke liye (har nozzle ${each})`, `for ${fmtNozzles(data.nozzlesIncluded, 'en')} (${each} each)`),
      'for {fmtNozzles} ({each} each)',
      (l) => ({ fmtNozzles: fmtNozzles(data.nozzlesIncluded, l), each }),
    ),
    lang,
  );
}

/** The amount as a screen reader should say it. */
function spokenAmount(n: number, lang: Lang): string {
  return sayWords(tw(words(`${fmtNum(n)} रुपये`, `${fmtNum(n)} rupaye`, `${fmtNum(n)} rupees`), '{fmtNum} rupees', { fmtNum: fmtNum(n) }), lang);
}

// ── the stub ────────────────────────────────────────────────────────────────

/** The torn-off edge (the left one, the right one in Urdu): semicircle notches top and bottom and a dotted perforation between. */
function Perforation(): ReactElement {
  return (
    <svg width="22" height="100%" viewBox="0 0 22 120" preserveAspectRatio="none" aria-hidden="true" focusable="false" className="shrink-0 text-kind-claim-ink" style={{ minHeight: 120 }}>
      <line x1="11" y1="14" x2="11" y2="106" stroke="currentColor" strokeWidth="3" strokeDasharray="1 8" strokeLinecap="round" />
    </svg>
  );
}

function Stub({ data, lang }: { data: Data; lang: Lang }): ReactElement {
  const tall = isTallScript(lang);
  const yearStrip = (
    <div className={`flex w-16 shrink-0 flex-col items-center justify-center gap-1 bg-kind-claim px-1 py-2 text-center text-white${tall ? ' claim-stub-year' : ''}`}>
      <span aria-hidden="true" className="text-subheading leading-tight">{sayWords(t.stubYear, lang)}</span>
      <span aria-hidden="true" className="text-subheading leading-tight">{data.financialYear}</span>
    </div>
  );
  return (
    <div data-cheque-stub className="relative flex overflow-hidden rounded-xl border border-kind-claim bg-kind-claim-soft">
      {/* 64 px. In the nine tall scripts only (index.css) it is at least 64 px and widens for a longer word (Telugu
          "సంవత్సరం" was cut at both edges), so there the notches sit on a wrapper that grows with the strip and the
          perforation; everywhere else they stay at 67 px from the card's edge, as they have always been. */}
      {tall ? (
        <div className="relative flex shrink-0">
          {yearStrip}
          <Perforation />
          {/* notches cut into the stub's edge of the paper (`start`, so they follow the stub in Urdu), like a torn stub */}
          <span aria-hidden="true" className="absolute -top-2 h-4 w-4 rounded-full bg-surface claim-stub-notch" />
          <span aria-hidden="true" className="absolute -bottom-2 h-4 w-4 rounded-full bg-surface claim-stub-notch" />
        </div>
      ) : (
        <>
          {yearStrip}
          <Perforation />
        </>
      )}
      <div className="min-w-0 flex-1 py-3 pe-3">
        <p className="m-0 text-[40px] font-semibold leading-none text-kind-claim-ink" aria-hidden="true">
          <bdi dir="ltr">{fmtRs(data.totalAmount, lang)}</bdi>
        </p>
        <p className="sr-only">{spokenAmount(data.totalAmount, lang)}</p>
        <p className={`mt-2 text-body text-text ${lineHeight(lang)}`}>{nozzleLine(data, lang)}</p>
      </div>
      {tall ? null : (
        <>
          {/* notches cut into the stub's edge of the paper (`start`, so they follow the stub in Urdu), like a torn stub */}
          <span aria-hidden="true" className="absolute -top-2 start-[67px] h-4 w-4 rounded-full bg-surface" />
          <span aria-hidden="true" className="absolute -bottom-2 start-[67px] h-4 w-4 rounded-full bg-surface" />
        </>
      )}
    </div>
  );
}

// ── the nozzles ─────────────────────────────────────────────────────────────

/** One small fuel nozzle: a handle, a spout and a hose. Decorative; the count is in words. */
function Nozzle({ included }: { included: boolean }): ReactElement {
  return (
    <svg width="22" height="26" viewBox="0 0 22 26" aria-hidden="true" focusable="false" className={included ? 'text-kind-claim-ink' : 'text-text-muted'}>
      <path
        d="M4 24V9a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3h2.5a2 2 0 0 1 2 2v6.5a1.8 1.8 0 0 1-3.6 0V15.5H16V24"
        fill={included ? 'currentColor' : 'none'}
        fillOpacity={included ? 0.18 : undefined}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={included ? undefined : '2.5 2.5'}
      />
      <rect x="6.5" y="8.5" width="7" height="4" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function UnitCard({ unit, lang }: { unit: Unit; lang: Lang }): ReactElement {
  const label = [unit.serial, unit.make].filter(Boolean).join(' · ');
  const count = Math.min(Math.max(unit.nozzles, 0), 16);
  return (
    <li
      data-included={unit.included ? 'yes' : 'no'}
      className={`rounded-xl p-3 ${unit.included ? 'border border-border bg-surface' : 'border border-dashed border-border-strong bg-surface-2'}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <p className={`text-subheading text-text ${lineHeight(lang)}`}>{label}</p>
        <p className={`text-body text-text ${lineHeight(lang)}`}>{isRtl(lang) ? rtlReady(fmtNozzles(unit.nozzles, lang)) : fmtNozzles(unit.nozzles, lang)}</p>
      </div>
      <div className="mt-1 flex flex-wrap gap-1" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <Nozzle key={i} included={unit.included} />
        ))}
      </div>
      {unit.included ? (
        <p className={`mt-1 flex items-center gap-1 text-subheading text-kind-claim-ink ${lineHeight(lang)}`}>
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <circle cx="10" cy="10" r="9" className="fill-kind-claim" />
            <path d="M5.5 10.4l3 3 6-6.4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {sayWords(words('दावे में शामिल', 'Claim mein shaamil', 'In this claim'), lang)}
        </p>
      ) : (
        <p className={`mt-1 text-subheading text-text ${lineHeight(lang)}`}>{sayWords(t.notInClaim, lang)}</p>
      )}
    </li>
  );
}

/**
 * The reference line: the same sentence the share text carries (one line of the word tables, the number copied in), with
 * the number itself drawn bold and selectable in one tap wherever the reader's words put it. If the number cannot be
 * found in the line, the line is drawn whole.
 */
function ReferenceLine({ reference, lang }: { reference: string; lang: Lang }): ReactElement {
  const text = sayWords(t.reference(reference), lang);
  // The last place it appears: the sentence's own words come before the number in most languages, and a short code
  // must not match a letter of "IndianOil" at the start.
  const at = text.lastIndexOf(reference);
  return (
    <Line lang={lang}>
      {at < 0 ? (
        text
      ) : (
        <>
          {text.slice(0, at)}
          <span className="select-all font-semibold">{reference}</span>
          {text.slice(at + reference.length)}
        </>
      )}
    </Line>
  );
}

function Overlay({ data, lang }: OverlayProps<'calibration_claim'>): ReactElement {
  const units = data.units.slice(0, 12);
  return (
    <div data-kind="calibration_claim" className="space-y-4 p-4">
      <Lead lang={lang}>{lead(data, lang)}</Lead>
      <Stub data={data} lang={lang} />
      {units.length > 0 ? (
        <section aria-label={sayWords(t.dispensers, lang)} className="space-y-2">
          <h3 className={`text-subheading text-kind-claim-ink ${lineHeight(lang)}`}>{sayWords(t.dispensers, lang)}</h3>
          <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
            {units.map((u) => (
              <UnitCard key={u.serial} unit={u} lang={lang} />
            ))}
          </ul>
        </section>
      ) : null}
      {data.reference ? (
        <ReferenceLine reference={data.reference} lang={lang} />
      ) : (
        <Line lang={lang} className="text-text-muted">{sayWords(t.noReference, lang)}</Line>
      )}
      <FiledByLine lang={lang} />
    </div>
  );
}

// ── the phone page (owner's design, 14 Dec 2026) ─────────────────────────────

/**
 * Calibration subsidy claim as one page (owner's design, 14 Dec 2026): the big status, then the year, the nozzles and
 * the amount once each, every dispenser with its nozzles, and IndianOil's reference. The detailed-report fold repeated
 * the amount, the year and the nozzle count.
 */
export function ClaimPage({ data, lang }: { data: Data; lang: Lang }): ReactElement {
  const tr = useT();
  const units = data.units.slice(0, 12);
  const partial = data.nozzlesIncluded < data.nozzleCount;
  return (
    <div className="rp-page" data-kind="calibration_claim">
      <section className="rp-big" data-tone="mint" data-testid="claim-big">
        <ArtIcon name="claim-filed" size={104} />
        <div>
          <h2>{tr('report.claim.filed')}</h2>
          <p>{tr('report.claim.notPaid')}</p>
        </div>
      </section>

      <div className="rp-cards">
        <div className="rp-card" data-tone="sky">
          <ArtIcon name="claim-year" size={52} />
          <small>{tr('report.specialist.financialYear')}</small>
          <strong>{data.financialYear}</strong>
        </div>
        <div className="rp-card" data-tone="peach">
          <ArtIcon name="claim-nozzles" size={52} />
          <small>{tr('report.claim.nozzles')}</small>
          <strong>{partial ? `${data.nozzlesIncluded}/${data.nozzleCount}` : data.nozzlesIncluded}</strong>
        </div>
        <div className="rp-card" data-tone="lilac">
          <ArtIcon name="claim-amount" size={52} />
          <small>{tr('report.claim.amount')}</small>
          <strong data-testid="claim-total"><bdi>{fmtRs(data.totalAmount, lang)}</bdi></strong>
          <em>{tr('report.claim.each', { amount: fmtRs(data.amountPerNozzle, lang) })}</em>
        </div>
      </div>

      {units.length > 0 ? (
        <section className="rp-section">
          <h2>{`${sayWords(t.dispensers, lang)} (${units.length})`}</h2>
          <ul className="rp-units">
            {units.map((u) => {
              const count = Math.min(Math.max(u.nozzles, 0), 16);
              return (
                <li key={u.serial} data-included={u.included ? 'yes' : 'no'}>
                  <ArtIcon name="claim-dispenser" size={64} />
                  <div className="rp-units__words">
                    <strong>{[u.serial, u.make].filter(Boolean).join(' · ')}</strong>
                    <span className="rp-units__nozzles" aria-hidden>
                      {Array.from({ length: count }, (_, i) => (
                        <ArtIcon key={i} name={i % 2 === 0 ? 'claim-nozzle-green' : 'claim-nozzle-blue'} size={22} />
                      ))}
                    </span>
                  </div>
                  <div className="rp-units__side">
                    <span className="rp-chip">{isRtl(lang) ? rtlReady(fmtNozzles(u.nozzles, lang)) : fmtNozzles(u.nozzles, lang)}</span>
                    <span className="rp-chip" data-tone={u.included ? 'mint' : 'plain'}>
                      {u.included ? sayWords(words('दावे में शामिल', 'Claim mein shaamil', 'In this claim'), lang) : sayWords(t.notInClaim, lang)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <p className="rp-note" data-tone="sky">
        <Info size={18} aria-hidden />
        {data.reference ? <ReferenceLine reference={data.reference} lang={lang} /> : <span>{sayWords(t.noReference, lang)}</span>}
      </p>
    </div>
  );
}

/** The 40 x 28 mini signature: a cheque stub with a perforation. */
function Glyph({ size = 28 }: { size?: number }): ReactElement {
  return (
    <GlyphBox size={size}>
      <rect x="3" y="5" width="34" height="18" rx="3" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M12 7.5v13" stroke="currentColor" strokeWidth="1.8" strokeDasharray="1.6 2.6" strokeLinecap="round" />
      <path d="M17 14h15" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M17 19h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </GlyphBox>
  );
}

function headline(data: Data, lang: Lang): string {
  return sayWords(
    tw(
      words(
        `सब्सिडी दावा जमा ${fmtRs(data.totalAmount, 'hi')}, ${fmtNozzles(data.nozzlesIncluded, 'hi')}`,
        `Subsidy claim jama ${fmtRs(data.totalAmount, 'hl')}, ${fmtNozzles(data.nozzlesIncluded, 'hl')}`,
        `Subsidy claim filed ${fmtRs(data.totalAmount, 'en')}, ${fmtNozzles(data.nozzlesIncluded, 'en')}`,
      ),
      'Subsidy claim filed {fmtRs}, {fmtNozzles}',
      (l) => ({ fmtRs: fmtRs(data.totalAmount, l), fmtNozzles: fmtNozzles(data.nozzlesIncluded, l) }),
    ),
    lang,
  );
}

function share(data: Data, lang: Lang): string {
  const filed = istOf(data.filedAt)?.day;
  const lines = [
    sayWords(
      tw(words(
        `कैलिब्रेशन सब्सिडी दावा ${data.financialYear}: ${fmtRs(data.totalAmount, 'hi')}`,
        `Calibration subsidy claim ${data.financialYear}: ${fmtRs(data.totalAmount, 'hl')}`,
        `Calibration subsidy claim ${data.financialYear}: ${fmtRs(data.totalAmount, 'en')}`,
      ), 'Calibration subsidy claim {financialYear}: {fmtRs}', (l) => ({ financialYear: data.financialYear, fmtRs: fmtRs(data.totalAmount, l) })),
      lang,
    ),
    nozzleLine(data, lang),
  ];
  if (filed) lines.push(sayWords(tw(words(`जमा: ${fmtDay(filed, 'hi')}`, `Jama: ${fmtDay(filed, 'hl')}`, `Filed ${fmtDay(filed, 'en')}`), 'Filed {fmtDay}', (l) => ({ fmtDay: fmtDay(filed, l) })), lang));
  if (data.reference) lines.push(sayWords(t.reference(data.reference), lang));
  return lines.join('\n');
}

export const view: KindView<'calibration_claim'> = {
  kind: 'calibration_claim',
  Overlay,
  Glyph,
  tile: () => null,
  alert: () => null,
  headline,
  share,
};
