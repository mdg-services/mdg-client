import { ArrowDownRight, ArrowUpRight, CalendarDays, ChevronRight, Droplet, FileText, Info, Fuel, Landmark } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import { SceneArt, type SceneSubject } from '@/components/mobile/SceneArt';
import { useLang, useT } from '@/lib/i18n';
import type { CreditDodData, DsrSalesData, DsrVariationData, ReportData, ReportDetail, StockCheckData } from '@dk/shared/types';

import { MobileSpecialistSummary } from './MobileSpecialistSummary';
import { WaterReader } from './WaterReader';
import { kindStyle } from './kindStyle';
import { isLocked, liveCredit } from './kinds/credit_dod';
import { compareWords, isSold } from './kinds/dsr_sales';
import { fuelName, litres, signed } from './kinds/dsr_sales/fmt';
import { positionWords } from './kinds/dsr_variation';
import { hasNoReading } from './kinds/stock_check';
import { clockWords, dayWords } from './reportView';
import { StatusBadge } from './StatusBadge';
import { type ReportStatusKey } from './types';
import './mobileOperational.css';

const scenes: Partial<Record<ReportData['kind'], SceneSubject>> = {
  dsr_sales: 'forecourt',
  dsr_variation: 'storage-tanks',
  stock_check: 'pastel-stock',
  credit_dod: 'pastel-credit',
  load_plan: 'pastel-order',
  fuel_order: 'pastel-tanker',
  tanker_density: 'pastel-density',
  tt_ack: 'pastel-receipt',
  water_ingress: 'pastel-water',
  ro_supply: 'pastel-supply',
  calibration_claim: 'fuel-stock',
  ledger_watch: 'ledger',
  du_otp: 'fuel-stock',
  declaration_filed: 'paperwork',
  mock_drill: 'pastel-drill',
  electrical_audit: 'safety-kit',
  paper_expiry: 'pastel-document',
  announcement: 'pastel-announcement',
};

const explanations = {
  stock_check: 'report.enhance.stockIntro',
  credit_dod: 'report.enhance.creditIntro',
  load_plan: 'report.enhance.planIntro',
  fuel_order: 'report.enhance.orderIntro',
  tanker_density: 'report.enhance.densityIntro',
  tt_ack: 'report.enhance.receiptIntro',
  water_ingress: 'report.enhance.waterIntro',
  ro_supply: 'report.enhance.supplyIntro',
  mock_drill: 'report.enhance.drillIntro',
  announcement: 'report.enhance.newsIntro',
} as const;

export function operationalKind(data: ReportData): boolean {
  return scenes[data.kind] !== undefined;
}

export function MobileOperationalSummary({ data, report, name, titleId, when, status, statusWord, details }: {
  data: ReportData;
  report: ReportDetail;
  name: string;
  titleId: string;
  when: string[];
  status: ReportStatusKey;
  statusWord?: string;
  details: ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const subject = scenes[data.kind];
  const intro = explanations[data.kind as keyof typeof explanations];
  const overviewStatus = data.kind === 'dsr_sales' && status === 'ok' ? 'info'
    : data.kind === 'stock_check' && data.fuels?.some((fuel) => fuel.tanks?.some(hasNoReading)) ? 'attention'
    : data.kind === 'ro_supply' && (data.read !== 'ok' || data.lastGoodIsOld) && status === 'ok' ? 'attention'
    : status;
  const detailText = data.kind === 'dsr_sales' ? t('report.overview.ledger') : t('report.quick.details');
  if (data.kind === 'water_ingress' && Array.isArray(data.slots)) {
    return <WaterReader data={data} name={name} titleId={titleId} when={when} status={status} {...(statusWord ? { statusWord } : {})} details={details} />;
  }
  return (
    <div className="operating-reader" data-kind={data.kind}>
      <div className="operating-reader__hero" data-testid="report-title-band" style={{ '--report-visual': kindStyle(data.kind).soft } as CSSProperties}>
        {subject ? <SceneArt subject={subject} priority /> : null}
        <div className="operating-reader__hero-copy"><h1 id={titleId}>{name}</h1>{intro ? <p>{t(intro)}</p> : null}</div>
      </div>
      <div className="operating-reader__content">
        {when.length > 0 || overviewStatus !== 'info' || statusWord ? (
          <div className="operating-reader__stamp">
            {when.length ? <p data-testid="report-when"><CalendarDays size={17} aria-hidden /> {when.join(' · ')}</p> : null}
            {overviewStatus !== 'info' || statusWord ? <StatusBadge status={overviewStatus} lang={lang} word={statusWord} /> : null}
          </div>
        ) : null}
        {data.kind === 'dsr_sales' ? <SalesOverview data={data} /> : null}
        {data.kind === 'dsr_variation' ? <VariationOverview data={data} /> : null}
        {data.kind === 'stock_check' ? <StockOverview data={data} /> : null}
        {data.kind === 'credit_dod' ? <CreditOverview snapshot={data} /> : null}
        <MobileSpecialistSummary data={data} report={report} status={status} />
        {data.kind === 'announcement' ? details : <details className="operating-reader__details">
          <summary><FileText size={20} aria-hidden /> <span>{detailText}</span> <ChevronRight size={19} aria-hidden /></summary>
          {details}
        </details>}
      </div>
    </div>
  );
}

function SalesOverview({ data }: { data: DsrSalesData }) {
  const t = useT();
  const lang = useLang();
  const products = Array.isArray(data.products) ? data.products.filter((product) => product.sales) : [];
  const series = products.map((product, index) => ({
    label: fuelName(product.key, lang),
    index,
    values: (product.sales.trend ?? [])
      .filter((point) => Number.isFinite(point.soldL) && Number.isFinite(Date.parse(point.day)))
      .filter((point) => point.day !== product.sales.closedDay || (isSold(product.sales) && point.soldL === product.sales.soldL))
      .slice(-7),
  })).filter((line) => line.values.length > 1);
  const days = [...new Set(series.flatMap((line) => line.values.map(({ day }) => day)))].sort().slice(-7);
  return (
    <>
      <div className="operating-reader__metrics">
        {products.map(({ key, sales }, index) => {
          const change = compareWords(sales, lang);
          return (
            <div key={key} className="operating-reader__metric" data-tone={index % 2 ? 'sky' : 'mint'}>
              <Fuel size={21} aria-hidden />
              <p>{fuelName(key, lang)}</p>
              <strong><bdi>{isSold(sales) ? litres(sales.soldL) : t('report.overview.pendingSales')}</bdi></strong>
              {change ? <small>{change}</small> : null}
              {sales.closedDay ? <small>{dayWords(sales.closedDay, lang)}</small> : null}
            </div>
          );
        })}
      </div>
      {days.length > 1 ? <SalesTrend series={series} days={days} /> : null}
    </>
  );
}

function SalesTrend({ series, days }: {
  series: { label: string; index: number; values: { day: string; soldL: number }[] }[];
  days: string[];
}) {
  const t = useT();
  const lang = useLang();
  const ceiling = Math.max(1, ...series.flatMap((line) => line.values.map(({ soldL }) => soldL)));
  const max = Math.ceil(ceiling / 1000) * 1000;
  const start = Date.parse(days[0]!);
  const span = Date.parse(days.at(-1)!) - start;
  return (
    <figure className="operating-reader__trend">
      <figcaption>{t('report.overview.salesTrend')}</figcaption>
      <div className="operating-reader__plot"><div className="operating-reader__trend-scale"><small>{litres(max)}</small><small>0</small></div>
      <svg viewBox="0 0 300 96" aria-hidden="true" preserveAspectRatio="none">
        {[4, 33, 62, 90].map((y) => <line key={y} x1="5" x2="295" y1={y} y2={y} stroke="#e0e2ee" strokeWidth="1" />)}
        {series.map(({ label, index, values }) => {
          const points = values.filter(({ day }) => day >= days[0]!).map(({ day, soldL }) => [5 + ((Date.parse(day) - start) / span) * 290, 90 - Math.max(0, soldL) / max * 84]);
          return (
            <g key={label} data-series={index % 3}>
              <polyline points={points.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" strokeWidth="2.8" stroke="currentColor" pathLength="1" />
              {points.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.2" fill="currentColor" />)}
            </g>
          );
        })}
      </svg></div>
      <p className="operating-reader__trend-dates"><span>{dayWords(days[0], lang)}</span><span>{dayWords(days.at(-1), lang)}</span></p>
      <ul aria-label={t('report.overview.salesTrend')}>{series.map(({ label, index }) => <li key={label} data-series={index % 3}>{label}</li>)}</ul>
    </figure>
  );
}

function VariationOverview({ data }: { data: DsrVariationData }) {
  const t = useT();
  const lang = useLang();
  if (data.beforeInspection) return <p className="operating-reader__notice">{t('report.overview.beforeInspection')}</p>;
  const products = Array.isArray(data.products) ? data.products.filter(({ variation }) => variation && Number.isFinite(variation.variationL)) : [];
  return (
    <div className="operating-reader__stack">
      {products.map(({ key, variation: v }) => {
        const width = v.highEdgeL - v.lowEdgeL;
        const dot = width > 0 ? Math.max(0, Math.min(100, (v.variationL - v.lowEdgeL) / width * 100)) : null;
        return (
          <section key={key} className="operating-reader__range" data-tone={v.tone === 'ok' ? 'mint' : 'rose'}>
            <div><Fuel size={22} aria-hidden /><h2>{fuelName(key, lang)}</h2><strong><bdi>{signed(v.variationL)} L</bdi></strong></div>
            <p>{positionWords(v, lang)}</p>
            {dot !== null ? <>
              <span className="operating-reader__range-track" aria-hidden><span style={{ insetInlineStart: `${dot}%` }} /></span>
              <span className="operating-reader__range-labels" aria-hidden><bdi>{signed(v.lowEdgeL)} L</bdi><bdi>{signed(v.highEdgeL)} L</bdi></span>
            </> : null}
          </section>
        );
      })}
    </div>
  );
}

function StockOverview({ data }: { data: StockCheckData }) {
  const t = useT();
  const lang = useLang();
  const fuels = Array.isArray(data.fuels) ? data.fuels : [];
  return (
    <>
      {data.stale ? <p className="operating-reader__notice">{t('report.overview.oldReading')} {data.readingAt ? clockWords(data.readingAt, lang) : ''}</p> : null}
      {fuels.map((fuel) => (
        <section key={fuel.fuelKey} className="operating-reader__tank-group" data-fuel={fuel.fuelKey}>
          <h2><Droplet size={17} aria-hidden /> <span>{fuelName(fuel.fuelKey, lang)}</span>{fuel.tanksRead > 0 ? <bdi>{litres(fuel.totalL)}</bdi> : null}</h2>
          <ul className="operating-reader__tank-list">
            {(fuel.tanks ?? []).map((tank) => {
              const missing = hasNoReading(tank);
              const capacity = tank.capacityL && tank.capacityL > 0 ? tank.capacityL : null;
              const percentage = !missing && capacity !== null ? Math.round(tank.litres! / capacity * 100) : null;
              return (
                <li key={tank.tankNo} className="operating-reader__tank">
                  <div>
                    <h3>{t('report.overview.tank', { n: tank.tankNo })}</h3>
                    {missing ? <strong className="operating-reader__tank-missing">{t('report.overview.noReading')}</strong> : <strong><bdi>{litres(tank.litres!)}</bdi></strong>}
                    {capacity !== null ? <small>{t(tank.capacityEstimated ? 'report.overview.estimatedCapacity' : 'report.overview.capacity', { amount: litres(capacity) })}</small> : null}
                  </div>
                  <div className="operating-reader__tank-figure">
                    <span className="operating-reader__vessel" data-over={percentage !== null && percentage > 100} data-unknown={percentage === null}>
                      {percentage !== null ? <><span className="operating-reader__vessel-fill" aria-hidden style={{ inlineSize: `${Math.max(0, Math.min(percentage, 100))}%` }} /><bdi>{percentage}%</bdi></> : <span aria-hidden>—</span>}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {fuels.some((fuel) => fuel.tanks?.some(hasNoReading)) ? <p className="operating-reader__info"><Info size={18} aria-hidden />{t('report.enhance.gaugeNote')}</p> : null}
    </>
  );
}

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });

function CreditOverview({ snapshot }: { snapshot: CreditDodData }) {
  const t = useT();
  const lang = useLang();
  const data = liveCredit(snapshot);
  const { limit, money, verdict } = data;
  const overdue = verdict === 'overdue' || verdict === 'overdue_lag';
  const depositLabel = verdict === 'advance' ? 'report.overview.advance' : overdue ? 'report.overview.overdue' : verdict === 'settled' ? 'report.overview.settled' : 'report.overview.due';
  return (
    <div className="operating-reader__credit">
      {data.backdated ? <p className="operating-reader__notice">{t('report.overview.backdated')} {dayWords(data.asOf, lang)}</p> : null}
      {isLocked(data) ? <p className="operating-reader__notice">{t('report.overview.creditLocked')}</p> : null}
      <div className="operating-reader__metrics">
        <div className="operating-reader__metric operating-reader__metric--wide operating-reader__credit-limit" data-tone="sky"><Landmark size={21} aria-hidden /><p>{t('report.overview.creditLimit')}</p><strong><bdi>{rupees.format(limit.current)}</bdi></strong></div>
        <div className="operating-reader__metric" data-tone="rose"><ArrowUpRight size={20} aria-hidden /><p>{t('report.overview.utilised')}</p><strong><bdi>{rupees.format(limit.availed)}</bdi></strong></div>
        <div className="operating-reader__metric" data-tone="mint"><ArrowDownRight size={20} aria-hidden /><p>{t('report.overview.available')}</p><strong><bdi>{rupees.format(limit.available)}</bdi></strong></div>
        <div className="operating-reader__metric operating-reader__metric--wide operating-reader__deposit" data-tone={overdue ? 'rose' : 'sand'}>
          <CalendarDays size={21} aria-hidden /><p>{t(depositLabel)}</p><strong><bdi>{rupees.format(money.amount)}</bdi></strong>
          {money.date ? <small>{t(money.dateIsApprox ? 'report.overview.approxDeadline' : 'report.overview.deadline', { day: dayWords(money.date, lang) })}</small> : null}
          {verdict === 'overdue_lag' ? <small>{t('report.overview.portalLag')}</small> : null}
        </div>
      </div>
    </div>
  );
}
