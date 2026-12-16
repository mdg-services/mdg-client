import { CalendarDays, ChevronDown, ChevronRight } from 'lucide-react';
import { useMemo, type ReactElement } from 'react';

import { ArtIcon } from '@/components/ArtIcon';
import type { Lang } from '@/store/lang';
import type { ReportDetail, TankHisaabData, TodayReport } from '@dk/shared/types';

import { fuelArt } from '../nozzle';
import { useOpenReport } from '../reportNav';
import { historyItems, useReportHistory } from '../useReportHistory';

import { dayWords, fuelName, say } from './_fmtTankerMoney';
import { fill, ltr, signedGap } from './_hisaabFmt';
import { T } from './_hisaabWords';

/**
 * The outlet's other Tank Hisaab reports, around the one that is open: the same tank's other dates,
 * and the newest result of each tank. Only reports the owner was sent, so a result that still needs
 * a check never shows here.
 */
interface Result {
  report: TodayReport;
  data: TankHisaabData;
}

const KINDS = ['tank_hisaab'] as const;
const newestFirst = (a: Result, b: Result): number => b.data.to.at.localeCompare(a.data.to.at);

/** Every result sent, newest first, with the open one among them; a corrected one once, as last sent. */
export function resultsAround(open: TodayReport, sent: readonly TodayReport[]): Result[] {
  const byCycle = new Map<string, Result>();
  for (const report of [open, ...sent]) {
    if (report.data?.kind !== 'tank_hisaab') continue;
    const { data } = report;
    const known = byCycle.get(data.cycleId);
    if (!known || (known.report.messageId !== open.messageId && report.sentAt > known.report.sentAt)) byCycle.set(data.cycleId, { report, data });
  }
  return [...byCycle.values()].sort(newestFirst);
}

function useResults(report: ReportDetail): Result[] {
  const pages = useReportHistory(KINDS).data?.pages;
  return useMemo(() => resultsAround(report, historyItems(pages)), [report, pages]);
}

const periodOf = (d: TankHisaabData, lang: Lang): string => ltr(`${dayWords(d.from.at, lang)} – ${dayWords(d.to.at, lang)}`, lang);

const badgeOf = (d: TankHisaabData) =>
  d.verdict === 'ok' ? { tone: 'mint', word: T.badgeOk } : d.verdict === 'short' ? { tone: 'rose', word: T.badgeShort } : { tone: 'amber', word: T.badgeOver };

/** The dates this report covers. When the tank has other results, a tap picks one. */
export function HisaabPeriod({ report, data, lang }: { report: ReportDetail; data: TankHisaabData; lang: Lang }): ReactElement {
  const open = useOpenReport();
  const own = useResults(report).filter((r) => r.data.tankNo === data.tankNo);
  const many = own.length > 1;
  return (
    <div className="hs-period" data-testid="hisaab-period">
      <CalendarDays size={16} aria-hidden />
      <span>{periodOf(data, lang)}</span>
      {many ? <ChevronDown size={16} aria-hidden /> : null}
      {many ? (
        // The phone's own picker, laid over the pill: it is the one every dealer already knows.
        <select
          aria-label={say(T.pickDates, lang)}
          value={data.cycleId}
          onChange={(e) => {
            const to = own.find((r) => r.data.cycleId === e.target.value)?.report;
            if (to) open({ conversationId: to.conversationId, messageId: to.messageId, report: to });
          }}
        >
          {own.map((r) => (
            <option key={r.data.cycleId} value={r.data.cycleId}>
              {periodOf(r.data, lang)} · {say(badgeOf(r.data).word, lang)}
            </option>
          ))}
        </select>
      ) : null}
    </div>
  );
}

/** The newest result of each tank, when there is more than the one that is open. */
export function HisaabTanks({ report, data, lang }: { report: ReportDetail; data: TankHisaabData; lang: Lang }): ReactElement | null {
  const open = useOpenReport();
  const results = useResults(report);
  const tanks = [...new Map([...results].reverse().map((r) => [r.data.tankNo, r])).values()].sort((a, b) => a.data.tankNo - b.data.tankNo);
  if (tanks.length < 2) return null;
  return (
    <section className="rp-section" data-testid="hisaab-tanks">
      <h2>{say(T.yourTanks, lang)}</h2>
      <ul className="hs-card hs-tanks">
        {tanks.map(({ report: to, data: d }) => {
          const badge = badgeOf(d);
          const here = d.cycleId === data.cycleId;
          const row = (
            <>
              <ArtIcon name={fuelArt(d.fuelKey)} size={40} lazy />
              <span className="hs-tanks__name">
                <b>
                  {fill(T.tank, lang, { n: String(d.tankNo) })} · {fuelName(d.fuelKey, lang)}
                </b>
                <small>{periodOf(d, lang)}</small>
              </span>
              <span className="hs-tanks__gap" data-tone={badge.tone}>
                <strong dir="ltr">{signedGap(d)}</strong>
                <em>{say(badge.word, lang)}</em>
              </span>
              {here ? <span className="hs-tanks__end" /> : <ChevronRight className="hs-tanks__end" size={18} aria-hidden />}
            </>
          );
          return (
            <li key={d.tankNo} data-here={here || undefined}>
              {here ? (
                <div aria-current="page">{row}</div>
              ) : (
                <button type="button" onClick={() => open({ conversationId: to.conversationId, messageId: to.messageId, report: to })}>
                  {row}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
