import { Bomb, Camera, Car, CloudLightning, Cross, Droplets, Flame, Fuel, ShieldAlert, Zap, type LucideIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import { ArtIcon } from '@/components/ArtIcon';
import type { IconArt } from '@/lib/art';
import { useT } from '@/lib/i18n';
import { joinLines } from '@/lib/templateWords';
import { rtlReady } from '@/lib/textDir';
import type { Lang } from '@/store/lang';
import type { TemplateValues } from '@dk/shared';
import { isRtl, type MockDrillData, type MockDrillSnapFamily } from '@dk/shared/types';

import { sayWords, type KindView, type OverlayProps, type ReportAction, type ReportActionContext, type Words } from '../types';

import {
  FiledByLine,
  GlyphBox,
  Lead,
  Line,
  PhotoFrame,
  QuotedBox,
  TickPath,
  fmtClock,
  fmtDay,
  fmtMinutes,
  fmtSeconds,
  frameLang,
  tw,
  istOf,
  lineHeight,
  photoUrl,
  usePhotoViewer,
  words,
} from './_paperwork';

/**
 * Mock drill (ADR 0056): a STOPWATCH DIAL with the drill's length, above a RESPONSE-TIME
 * BAR LINE, expected seconds as a thin outline bar and actual seconds as a thick filled
 * bar, with both numbers printed. Outline against filled tells them apart without colour.
 */

type Data = MockDrillData;

const FAMILY: Record<MockDrillSnapFamily, { Icon: LucideIcon; name: Words }> = {
  fire: { Icon: Flame, name: words('आग', 'Aag', 'Fire') },
  spill: { Icon: Droplets, name: words('तेल गिरना', 'Tel girna', 'Fuel spill') },
  leak: { Icon: Fuel, name: words('रिसाव', 'Risaav', 'Leak') },
  electric: { Icon: Zap, name: words('बिजली', 'Bijli', 'Electrical') },
  vehicle: { Icon: Car, name: words('गाड़ी', 'Gaadi', 'Vehicle') },
  injury: { Icon: Cross, name: words('चोट', 'Chot', 'Injury') },
  security: { Icon: ShieldAlert, name: words('सुरक्षा ख़तरा', 'Suraksha khatra', 'Security threat') },
  natural: { Icon: CloudLightning, name: words('प्राकृतिक आपदा', 'Kudrati aapda', 'Natural disaster') },
  explosion: { Icon: Bomb, name: words('धमाका', 'Dhamaka', 'Explosion') },
};

/** The portal's nine response rows, by their index (siren first). */
const STEP_NAMES: readonly Words[] = [
  words('सायरन', 'Siren', 'Siren'),
  words('मुख्य नियंत्रक', 'Mukhya niyantrak', 'Chief controller'),
  words('साइट नियंत्रक', 'Site niyantrak', 'Site controller'),
  words('फायर टीम', 'Fire team', 'Fire team'),
  words('मेडिकल टीम', 'Medical team', 'Medical team'),
  words('सिक्योरिटी', 'Security', 'Security'),
  words('पड़ोसी मदद', 'Padosi madad', 'Mutual aid'),
  words('इमरजेंसी टीम', 'Emergency team', 'Emergency team'),
  words('दूसरे', 'Doosre', 'Others'),
];

const t = {
  iocSays: words('IndianOil ने लिखा', 'IndianOil ne likha', 'IndianOil says'),
  responseTitle: words('कितनी देर में काम शुरू हुआ', 'Kitni der mein kaam shuru hua', 'How fast each step started'),
  expected: words('तय समय', 'Tay samay', 'Expected'),
  actual: words('असल में', 'Asal mein', 'Actual'),
  photo1: words('फोटो 1', 'Photo 1', 'Photo 1'),
  photo2: words('फोटो 2', 'Photo 2', 'Photo 2'),
  progressTitle: words('अब तक का हाल', 'Ab tak ka haal', 'Where it stands'),
  stDone: words('हो गया', 'Ho gaya', 'Done'),
  stNow: words('अभी', 'Abhi', 'Now'),
  stNext: words('आगे', 'Aage', 'Next'),
  stLook: words('ध्यान दें', 'Dhyan dein', 'Needs a look'),
};

/**
 * A length of time drawn here or filled into a sentence ("30 min", "1 min 15 s"). On a right-to-left page
 * (Urdu) it reads left to right where it stands, never "min 30" or "s 45"; every other page gets the same text.
 */
function ltrSpan(text: string, lang: Lang): string {
  return isRtl(lang) ? rtlReady(text) : text;
}

/** The time part of the portal's `YYYY-MM-DD HH:mm`. */
function clockOf(stamp: string | undefined): string | null {
  const m = /(\d{1,2}:\d{2})\s*$/.exec(stamp ?? '');
  return m ? m[1]! : null;
}

function drillDay(data: Data): string | null {
  return data.drillDay ?? istOf(data.filedAt ?? data.receivedAt)?.day ?? null;
}

function stepName(step: number, lang: Lang): string {
  const w = STEP_NAMES[step];
  return w ? sayWords(w, lang) : sayWords(tw(words(`कदम ${step + 1}`, `Kadam ${step + 1}`, `Step ${step + 1}`), 'Step {n1}', { n1: step + 1 }), lang);
}

/** The response rows that were used (a row with both times 0 is a step the drill did not run). */
export function usedResponse(data: Data): NonNullable<Data['response']> {
  return [...(data.response ?? [])].filter((r) => r.expectedSec > 0 || r.actualSec > 0).sort((a, b) => a.step - b.step);
}

function lead(data: Data, lang: Lang): string {
  return sayWords(
    data.stage === 'received'
      ? words('हम आपकी फोटो जाँच रहे हैं। उसके बाद रिपोर्ट जमा करेंगे।', 'Hum aapki photo jaanch rahe hain. Uske baad report jama karenge.', 'We are checking your photos. Then we file it.')
      : words('हमने आपकी मॉक ड्रिल रिपोर्ट IndianOil के पोर्टल पर जमा कर दी है।', 'Humne aapki mock drill report IndianOil ke portal par jama kar di hai.', "We filed your mock drill report on IndianOil's portal."),
    lang,
  );
}

// ── the dial ────────────────────────────────────────────────────────────────

const CX = 66;
const CY = 70;
const R = 58;

function polar(r: number, deg: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + r * Math.sin(rad), y: CY - r * Math.cos(rad) };
}

function Dial({ minutes, lang }: { minutes: number | null; lang: Lang }): ReactElement {
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const major = i % 5 === 0;
    const a = polar(major ? R - 9 : R - 5, i * 6);
    const b = polar(R - 1, i * 6);
    return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="currentColor" strokeWidth={major ? 2.2 : 1} strokeLinecap="round" />;
  });
  let wedge: ReactElement | null = null;
  let hand: ReactElement | null = null;
  if (minutes !== null && minutes > 0) {
    const full = minutes % 60 === 0;
    const deg = full ? 360 : (minutes % 60) * 6;
    const end = polar(R - 12, full ? 359.99 : deg);
    const start = polar(R - 12, 0);
    wedge = full ? (
      <circle cx={CX} cy={CY} r={R - 12} className="fill-kind-paperwork" fillOpacity="0.18" />
    ) : (
      <path d={`M ${CX} ${CY} L ${start.x} ${start.y} A ${R - 12} ${R - 12} 0 ${deg > 180 ? 1 : 0} 1 ${end.x} ${end.y} Z`} className="fill-kind-paperwork" fillOpacity="0.18" />
    );
    const tip = polar(R - 14, full ? 0 : deg);
    hand = <line x1={CX} y1={CY} x2={tip.x} y2={tip.y} stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />;
  }
  const spoken = minutes === null ? '' : fmtMinutes(minutes, lang);
  return (
    <svg role="img" aria-label={spoken} width="132" height="140" viewBox="0 0 132 140" focusable="false" className="shrink-0 text-kind-paperwork-ink">
      {/* the crown and the stem of a stopwatch */}
      <rect x="57" y="1" width="18" height="7" rx="2" fill="currentColor" />
      <rect x="62" y="7" width="8" height="6" fill="currentColor" />
      <circle cx={CX} cy={CY} r={R} className="fill-kind-paperwork-soft" stroke="currentColor" strokeWidth="3.5" />
      {wedge}
      {ticks}
      {hand}
      <circle cx={CX} cy={CY} r="4.5" fill="currentColor" />
      <text x={CX} y={CY + 36} textAnchor="middle" fontSize="16" fontWeight="800" fill="currentColor">
        {minutes === null ? '—' : ltrSpan(fmtMinutes(minutes, lang), lang)}
      </text>
    </svg>
  );
}

function Scenario({ data, lang }: { data: Data; lang: Lang }): ReactElement {
  const f = FAMILY[data.scenario.family];
  // Hindi, Hinglish and English draw exactly this. For the nine tall scripts index.css keeps the box at least 8rem
  // wide beside the stopwatch: when the stopwatch's lines are long (Malayalam, Telugu, Punjabi at 360 px) the box
  // goes under it at full width instead of being squeezed to one word a line.
  return (
    <div className="mock-drill-scenario min-w-0 flex-1 space-y-2">
      <div className="flex items-center gap-2">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-kind-paperwork text-white">
          <f.Icon aria-hidden="true" className="h-6 w-6" />
        </span>
        <span className={`text-subheading text-text ${lineHeight(lang)}`}>{sayWords(f.name, lang)}</span>
      </div>
      {data.scenario.label ? (
        <QuotedBox title={sayWords(t.iocSays, lang)} lang={lang}>
          {data.scenario.label}
        </QuotedBox>
      ) : null}
    </div>
  );
}

// ── the response bars ───────────────────────────────────────────────────────

function ResponseBars({ rows, lang }: { rows: NonNullable<Data['response']>; lang: Lang }): ReactElement {
  const max = Math.max(1, ...rows.flatMap((r) => [r.expectedSec, r.actualSec]));
  const pct = (sec: number): number => (sec <= 0 ? 0.6 : Math.max(0.6, (sec / max) * 100));
  return (
    <section aria-label={sayWords(t.responseTitle, lang)} className="space-y-2 rounded-xl bg-kind-paperwork-soft p-3">
      <h3 className={`text-subheading text-kind-paperwork-ink ${lineHeight(lang)}`}>{sayWords(t.responseTitle, lang)}</h3>
      <ul className="m-0 list-none space-y-3 p-0">
        {rows.map((r) => (
          <li key={r.step} data-step={r.step}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className={`text-subheading text-text ${lineHeight(lang)}`}>{stepName(r.step, lang)}</span>
              <span className={`text-body text-text ${lineHeight(lang)}`}>
                {sayWords(
                  tw(words(
                    `${fmtSeconds(r.actualSec, 'hi')} में (तय समय: ${fmtSeconds(r.expectedSec, 'hi')})`,
                    `${fmtSeconds(r.actualSec, 'hl')} mein (tay samay: ${fmtSeconds(r.expectedSec, 'hl')})`,
                    `In ${fmtSeconds(r.actualSec, 'en')} (expected ${fmtSeconds(r.expectedSec, 'en')})`,
                  ), 'In {fmtSeconds} (expected {fmtSeconds2})', (l) => ({ fmtSeconds: ltrSpan(fmtSeconds(r.actualSec, l), l), fmtSeconds2: ltrSpan(fmtSeconds(r.expectedSec, l), l) })),
                  lang,
                )}
              </span>
            </div>
            <svg viewBox="0 0 100 16" preserveAspectRatio="none" width="100%" height="16" aria-hidden="true" focusable="false" className="mt-1 block text-kind-paperwork-ink">
              <rect x="0" y="1" width={pct(r.expectedSec)} height="4" fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              <rect x="0" y="7" width={pct(r.actualSec)} height="8" fill="currentColor" />
            </svg>
          </li>
        ))}
      </ul>
      <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-body text-text" aria-hidden="true">
        <li className="flex items-center gap-1.5">
          <svg width="28" height="10" viewBox="0 0 28 10" focusable="false" className="text-kind-paperwork-ink">
            <rect x="1" y="2" width="26" height="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          {sayWords(t.expected, lang)}
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="28" height="10" viewBox="0 0 28 10" focusable="false" className="text-kind-paperwork-ink">
            <rect x="0" y="0" width="28" height="10" fill="currentColor" />
          </svg>
          {sayWords(t.actual, lang)}
        </li>
      </ul>
    </section>
  );
}

// ── the progress list ───────────────────────────────────────────────────────

type StepState = 'done' | 'now' | 'next' | 'look';

interface Step {
  state: StepState;
  text: string;
}

/** The four steps. The last is drawn from the portal state as it was known at sending, and says so. */
export function progressSteps(data: Data, lang: Lang): Step[] {
  const filed = data.stage === 'filed';
  const day = fmtDay(istOf(data.filedAt)?.day ?? drillDay(data), lang);
  const say = (hi: string, hl: string, en: string): string => sayWords(words(hi, hl, en), lang);
  const sayT = (hi: string, hl: string, en: string, template: string, values: TemplateValues): string => sayWords(tw(words(hi, hl, en), template, values), lang);
  let officer: Step;
  if (!filed) {
    officer = { state: 'next', text: say('IndianOil के अफसर की मंज़ूरी', 'IndianOil officer ki manzoori', "IndianOil's officer approves") };
  } else if (data.portalState === 'pending_approval') {
    officer = {
      state: 'now',
      text: sayT(`IndianOil के अफसर का इंतज़ार (${day} तक का हाल)`, `IndianOil officer ka intezaar (${day} tak ka haal)`, `Waiting for IndianOil's officer (as of ${day})`, "Waiting for IndianOil's officer (as of {day})", { day }),
    };
  } else if (data.portalState === 'returned') {
    officer = {
      state: 'look',
      text: say('IndianOil ने इसे लौटा दिया है। चैट में फोटो दोबारा भेजें।', 'IndianOil ne ise lauta diya hai. Chat mein photo dobara bhejein.', 'IndianOil sent it back. Please send the photos again in the chat.'),
    };
  } else {
    officer = {
      state: 'next',
      text: sayT(`${day} को जमा हुई। मंज़ूरी IndianOil के हाथ में है।`, `${day} ko jama hui. Manzoori IndianOil ke haath mein hai.`, `Filed ${day}. The approval is IndianOil's.`, "Filed {day}. The approval is IndianOil's.", { day }),
    };
  }
  return [
    { state: 'done', text: say('आपकी रिपोर्ट मिल गई', 'Aapki report mil gayi', 'Your report arrived') },
    { state: filed ? 'done' : 'now', text: say('हमने फोटो जाँच लीं', 'Humne photo jaanch li', 'We checked the photos') },
    { state: filed ? 'done' : 'next', text: say('पोर्टल पर जमा हुई', 'Portal par jama hui', 'Filed on the portal') },
    officer,
  ];
}

function StepIcon({ state }: { state: StepState }): ReactElement {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false" className="shrink-0 text-kind-paperwork-ink">
      {state === 'done' ? (
        <>
          <circle cx="14" cy="14" r="12" fill="currentColor" />
          <TickPath x={4} y={4} stroke="#fff" width={2.6} />
        </>
      ) : state === 'now' ? (
        <>
          <circle cx="14" cy="14" r="11" {...common} />
          <path d="M14 8v6l4 2.5" {...common} />
        </>
      ) : state === 'look' ? (
        <>
          <polygon points="14,3 26,24 2,24" {...common} />
          <path d="M14 11v6" {...common} />
          <circle cx="14" cy="20.5" r="1.2" fill="currentColor" />
        </>
      ) : (
        <circle cx="14" cy="14" r="11" {...common} strokeDasharray="3 4" />
      )}
    </svg>
  );
}

const STATE_WORD: Record<StepState, Words> = { done: t.stDone, now: t.stNow, next: t.stNext, look: t.stLook };

function Progress({ data, lang }: { data: Data; lang: Lang }): ReactElement {
  const steps = progressSteps(data, lang);
  return (
    <section className="space-y-2">
      <h3 className={`text-subheading text-kind-paperwork-ink ${lineHeight(lang)}`}>{sayWords(t.progressTitle, lang)}</h3>
      <ol aria-label={sayWords(t.progressTitle, lang)} className="m-0 list-none space-y-2 p-0">
        {steps.map((s, i) => (
          <li key={i} data-state={s.state} className="flex min-h-12 items-center gap-3">
            <StepIcon state={s.state} />
            <span className={`text-body text-text ${lineHeight(lang)}`}>
              <span className="sr-only">{`${sayWords(STATE_WORD[s.state], lang)}: `}</span>
              {s.text}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ── the overlay ─────────────────────────────────────────────────────────────

/**
 * "People present 14." and, when the head count was off, " Head count short 2." Each sentence is a line of its own, joined
 * by a space, so a language reads the pair only when it has words for both; otherwise the whole thing is the English.
 */
function peopleLine(present: number, short: number | undefined): Words {
  const here = tw(words(`मौजूद लोग: ${present}।`, `Maujood log: ${present}.`, `People present ${present}.`), 'People present {present}.', { present });
  if (short === undefined) return here;
  const missing = tw(words(`गिनती में कम: ${short}।`, `Ginti mein kam: ${short}.`, `Head count short ${short}.`), 'Head count short {short}.', { short });
  return joinLines([here, missing], ' ');
}

function Overlay({ data, report, lang }: OverlayProps<'mock_drill'>): ReactElement {
  const rows = usedResponse(data);
  const start = data.startTime ? fmtClock(data.startTime, lang) : null;
  const clear = clockOf(data.allClear);
  const present = data.personsPresent;
  const short = data.headCountShort;
  const photos = data.photos.slice(0, 2);
  const photoLabel = (i: number) => sayWords(i === 0 ? t.photo1 : t.photo2, lang);
  // The signed copies come from the report route; a tap opens the app's own picture viewer, never a new tab.
  const { open: openPhoto, viewer: photoViewer } = usePhotoViewer(
    report,
    photos.map((p, i) => ({ key: p.key, label: photoLabel(i), mime: p.mime })),
  );
  return (
    <div data-kind="mock_drill" className="space-y-4 p-4">
      <Lead lang={lang}>{lead(data, lang)}</Lead>
      <div className="flex flex-wrap items-start gap-4">
        <div className="mx-auto flex flex-col items-center sm:mx-0">
          <Dial minutes={data.durationMinutes} lang={lang} />
          <ul className={`m-0 list-none p-0 text-center text-body text-text ${lineHeight(lang)}`}>
            {start ? <li>{sayWords(tw(words(`शुरू: ${start}`, `Shuru: ${start}`, `Started ${start}`), 'Started {start}', { start }), lang)}</li> : null}
            {clear ? <li>{sayWords(tw(words(`सब ठीक: ${fmtClock(clear, lang)}`, `All clear: ${fmtClock(clear, lang)}`, `All clear ${fmtClock(clear, lang)}`), 'All clear {fmtClock}', { fmtClock: fmtClock(clear, lang) }), lang)}</li> : null}
          </ul>
        </div>
        <Scenario data={data} lang={lang} />
      </div>
      {rows.length > 0 ? <ResponseBars rows={rows} lang={lang} /> : null}
      <div className="space-y-1">
        {present !== undefined ? (
          <Line lang={lang}>{sayWords(peopleLine(present, short), lang)}</Line>
        ) : null}
        <Line lang={lang} className="text-text-muted">
          {sayWords(tw(words(`ड्रिल का लेवल ${data.level}`, `Drill ka level ${data.level}`, `Level ${data.level} drill`), 'Level {level} drill', { level: data.level }), lang)}
        </Line>
      </div>
      {photos.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          {photos.map((p, i) => (
            <PhotoFrame
              key={p.key}
              src={photoUrl(report, p.key)}
              label={photoLabel(i)}
              size={148}
              lang={lang}
              onOpen={() => openPhoto(p.key)}
            />
          ))}
        </div>
      ) : null}
      {photoViewer}
      <Progress data={data} lang={lang} />
      {data.stage === 'filed' ? <FiledByLine lang={lang} /> : null}
    </div>
  );
}

// ── the phone page (owner's design, 14 Dec 2026) ─────────────────────────────

const FAMILY_ART: Record<MockDrillSnapFamily, IconArt> = {
  fire: 'drill-fire', spill: 'drill-spill', leak: 'drill-leak', electric: 'drill-electric', vehicle: 'drill-vehicle',
  injury: 'drill-injury', security: 'drill-security', natural: 'drill-natural', explosion: 'drill-explosion',
};
/** The portal's nine response rows, by index: siren, chief controller, site controller, fire, medical, security, mutual aid, emergency, others. */
const STEP_ART: readonly IconArt[] = ['drill-siren', 'drill-chief', 'drill-site', 'drill-fire-team', 'drill-medical', 'drill-guard', 'drill-mutual', 'drill-emergency', 'drill-others'];
const PROGRESS_ART: readonly IconArt[] = ['drill-report', 'drill-photos', 'drill-portal', 'drill-officer'];

/**
 * Mock drill as one page (owner's design, 14 Dec 2026): the big status, the drill in four facts, the people and the
 * level, how fast each response step started, the photos and the four filing steps. Each fact once: the detailed-report
 * fold drew the stopwatch, the scenario and the steps a second time.
 */
export function DrillPage({ data, report, lang }: { data: Data; report: OverlayProps<'mock_drill'>['report']; lang: Lang }): ReactElement {
  const tr = useT();
  const rows = usedResponse(data);
  const start = data.startTime ? fmtClock(data.startTime, lang) : null;
  const clear = clockOf(data.allClear);
  const photos = data.photos.slice(0, 2);
  const photoLabel = (i: number) => sayWords(i === 0 ? t.photo1 : t.photo2, lang);
  const { open: openPhoto, viewer: photoViewer } = usePhotoViewer(report, photos.map((p, i) => ({ key: p.key, label: photoLabel(i), mime: p.mime })));
  const returned = data.portalState === 'returned';
  const received = data.stage !== 'filed';
  const look = returned
    ? { art: 'drill-returned' as IconArt, tone: 'rose', title: tr('report.drill.returned') }
    : received
      ? { art: 'drill-checking' as IconArt, tone: 'amber', title: tr('report.drill.checking') }
      : { art: 'drill-filed' as IconArt, tone: 'mint', title: tr('report.drill.filed') };
  const steps = progressSteps(data, lang);
  const max = Math.max(1, ...rows.flatMap((r) => [r.expectedSec, r.actualSec]));
  const pct = (sec: number): number => (sec <= 0 ? 2 : Math.max(2, (sec / max) * 100));
  const facts: Array<{ art: IconArt; label: string; value: string }> = [
    { art: FAMILY_ART[data.scenario.family] ?? 'drill-fire', label: tr('report.drill.scenario'), value: sayWords(FAMILY[data.scenario.family]?.name ?? words('', '', data.scenario.label), lang) },
    ...(data.durationMinutes !== null ? [{ art: 'drill-duration' as IconArt, label: tr('report.drill.duration'), value: ltrSpan(fmtMinutes(data.durationMinutes, lang), lang) }] : []),
    ...(start ? [{ art: 'drill-start' as IconArt, label: tr('report.drill.started'), value: start }] : []),
    ...(clear ? [{ art: 'drill-clear' as IconArt, label: tr('report.drill.allClear'), value: fmtClock(clear, lang) }] : []),
  ];
  return (
    <div className="rp-page" data-kind="mock_drill">
      <section className="rp-big" data-tone={look.tone} data-testid="drill-big">
        <ArtIcon name={look.art} size={104} />
        <div>
          <h2>{look.title}</h2>
          <p>{returned ? steps[3]?.text : data.scenario.label || lead(data, lang)}</p>
        </div>
      </section>

      <ul className="rp-facts">
        {facts.map((f) => (
          <li key={f.label}>
            <ArtIcon name={f.art} size={34} />
            <small>{f.label}</small>
            <strong>{f.value}</strong>
          </li>
        ))}
      </ul>

      <div className="rp-tiles">
        {data.personsPresent !== undefined ? (
          <div className="rp-tile" data-tone={data.headCountShort ? 'amber' : undefined}>
            <ArtIcon name={data.headCountShort ? 'drill-short' : 'drill-people'} size={58} />
            <p>
              <small>{tr('report.drill.people')}</small>
              <strong>{data.personsPresent}</strong>
              {data.headCountShort ? <em>{tr('report.drill.short', { n: data.headCountShort })}</em> : null}
            </p>
          </div>
        ) : null}
        <div className="rp-tile">
          <ArtIcon name="drill-level" size={54} />
          <p>
            <small>{tr('report.drill.level')}</small>
            <strong>{data.level}</strong>
          </p>
        </div>
      </div>

      {rows.length > 0 ? (
        <section className="rp-section">
          <h2>{sayWords(t.responseTitle, lang)}</h2>
          <ul className="rp-steps">
            {rows.map((r) => {
              const late = r.actualSec > r.expectedSec;
              return (
                <li key={r.step} data-step={r.step} data-late={late || undefined}>
                  <ArtIcon name={STEP_ART[r.step] ?? 'drill-others'} size={46} />
                  <strong className="rp-steps__name">{stepName(r.step, lang)}</strong>
                  <span className="rp-steps__time">
                    <b>{ltrSpan(fmtSeconds(r.actualSec, lang), lang)}</b>
                    <small>{sayWords(tw(words(`तय समय ${fmtSeconds(r.expectedSec, 'hi')}`, `Tay samay ${fmtSeconds(r.expectedSec, 'hl')}`, `expected ${fmtSeconds(r.expectedSec, 'en')}`), 'expected {fmtSeconds}', (l) => ({ fmtSeconds: ltrSpan(fmtSeconds(r.expectedSec, l), l) })), lang)}</small>
                  </span>
                  <span className="rp-steps__bars" aria-hidden>
                    <i className="rp-steps__expected" style={{ inlineSize: `${pct(r.expectedSec)}%` }} />
                    <i className="rp-steps__actual" style={{ inlineSize: `${pct(r.actualSec)}%` }} />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {photos.length > 0 ? (
        <div className="rp-photos">
          {photos.map((p, i) => (
            <PhotoFrame key={p.key} src={photoUrl(report, p.key)} label={photoLabel(i)} size={148} lang={lang} onOpen={() => openPhoto(p.key)} />
          ))}
        </div>
      ) : null}
      {photoViewer}

      <section className="rp-section">
        <h2>{sayWords(t.progressTitle, lang)}</h2>
        <ol className="rp-track" aria-label={sayWords(t.progressTitle, lang)}>
          {steps.map((s, i) => (
            <li key={i} data-state={s.state}>
              <ArtIcon name={i === 3 && s.state === 'look' ? 'drill-returned' : PROGRESS_ART[i]!} size={48} />
              <span className="rp-track__dot" aria-hidden>{s.state === 'done' ? '✓' : s.state === 'look' ? '!' : ''}</span>
              <span className="rp-track__text">
                <span className="sr-only">{`${sayWords(STATE_WORD[s.state], lang)}: `}</span>
                {s.text}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/** The 40 x 28 mini signature: a small stopwatch. */
function Glyph({ size = 28 }: { size?: number }): ReactElement {
  return (
    <GlyphBox size={size}>
      <rect x="17" y="1" width="6" height="3" rx="1" fill="currentColor" />
      <circle cx="20" cy="16" r="10" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M20 16V9.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M20 16l4.5 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M29 6.5l2 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </GlyphBox>
  );
}

function headline(data: Data, lang: Lang): string {
  if (data.stage === 'received') {
    return sayWords(words('मॉक ड्रिल मिली, फोटो जाँच रहे हैं', 'Mock drill mili, photo jaanch rahe hain', 'Mock drill received, checking the photos'), lang);
  }
  const d = fmtDay(drillDay(data), lang);
  const len = data.durationMinutes !== null ? `, ${fmtMinutes(data.durationMinutes, frameLang(lang))}` : '';
  return sayWords(words(`मॉक ड्रिल जमा, ${d}${len}`, `Mock drill jama, ${d}${len}`, `Mock drill filed, ${d}${len}`), lang);
}

function share(data: Data, lang: Lang): string {
  const lines = [headline(data, lang)];
  const start = data.startTime ? fmtClock(data.startTime, frameLang(lang)) : null;
  const clear = clockOf(data.allClear);
  if (start) lines.push(sayWords(words(`शुरू: ${start}`, `Shuru: ${start}`, `Started ${start}`), lang) + (clear ? ` · ${sayWords(words(`सब ठीक: ${fmtClock(clear, frameLang(lang))}`, `All clear: ${fmtClock(clear, frameLang(lang))}`, `All clear ${fmtClock(clear, frameLang(lang))}`), lang)}` : ''));
  if (data.personsPresent !== undefined) {
    // Not asked from the tables on its own: the lines above it ("Started ...", "All clear ...") are plain sentences, and a
    // share text with one line in a language and the rest in English is a mix. It moves when the whole share does.
    lines.push(sayWords(words(`मौजूद लोग: ${data.personsPresent}`, `Maujood log: ${data.personsPresent}`, `People present ${data.personsPresent}`), lang));
  }
  return lines.join('\n');
}

/**
 * IndianOil sent the drill back and wants the photos again: the button opens the chat at the mock
 * drill's own box, where they are sent. A drill that is waiting or approved needs nothing from the dealer.
 */
function actions(data: MockDrillData, _report: unknown, ctx: ReportActionContext): ReportAction[] {
  if (data.portalState !== 'returned') return [];
  return [
    {
      id: 'send-photos-again',
      icon: Camera,
      label: words('फोटो दोबारा भेजें', 'Photo dobara bhejein', 'Send photos again'),
      run: () => ctx.openChatAtTask('mock_drill'),
    },
  ];
}

export const view: KindView<'mock_drill'> = {
  kind: 'mock_drill',
  Overlay,
  Glyph,
  tile: () => null,
  alert: () => null,
  headline,
  share,
  actions,
};
