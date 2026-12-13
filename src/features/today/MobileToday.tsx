import { ArrowRight, BarChart3, CalendarCheck, CalendarDays, Check, CheckCheck, ChevronRight, CircleHelp, Coins, Droplet, FlaskConical, Fuel, Gauge, History, ListChecks, OctagonAlert, RefreshCw, ShieldCheck, TriangleAlert, Truck, Users, Zap, type LucideIcon } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router-dom';

import { BrandMark } from '@/components/BrandMark';
import { SceneArt, type SceneSubject } from '@/components/mobile/SceneArt';
import { GuideVideoSheet } from '@/features/help/GuideVideoSheet';
import { guidePoster, playableVideos, videoSummary, videoTitle } from '@/features/help/helpView';
import { GuideFeature } from '@/features/help/GuideFeature';
import { useGuideVideos } from '@/features/help/useGuideVideos';
import { pctOf, todayOf } from '@/features/kavach/kavachView';
import { kindStyle } from '@/features/reports/kindStyle';
import { StatusBadge } from '@/features/reports/StatusBadge';
import { sayWords } from '@/features/reports/types';
import { useLang, useT } from '@/lib/i18n';
import type { GuideVideoListItem, KavachDealerView, TodayReport, TodayTask } from '@dk/shared/types';

import { KindPlate } from './KindPlate';
import { tileIsWide, tileLines } from './PumpTile';
import { DoneRow, EarlierRow, MoreButton, Sheet } from './TodayRows';
import { headlineOf, type AlertItem } from './todayModel';
import { DONE_LIMIT, EARLIER_LIMIT, reportDayLabel, usableData, type TileItem, type TileSlotId } from './todayView';
import { TASK_ICONS, WorkAction } from './WorkCard';
import type { WorkCarouselProps } from './WorkCarousel';
import './mobileToday.css';

const reportGuide: Partial<Record<TodayReport['kind'], string>> = {
  dsr_sales: 'svc_dsr',
  dsr_variation: 'variation_sheet',
  credit_dod: 'svc_credit_dod',
  fuel_order: 'svc_fuel_orders',
  stock_check: 'svc_stock_check',
  water_ingress: 'svc_water_ingress',
};

interface TodayData {
  day: string;
  tasks: TodayTask[];
  alerts: AlertItem[];
  tiles: TileItem[];
  done: TodayReport[];
  earlier: TodayReport[];
  density?: TodayReport;
}

interface MobileTodayProps {
  greeting: { title: string; line: string };
  owner: boolean;
  data?: TodayData;
  kavach?: KavachDealerView;
  state: 'loading' | 'error' | 'empty' | 'ready';
  setup: boolean;
  onRetryFeed: () => void;
  work: Omit<WorkCarouselProps, 'tasks' | 'labelledBy'>;
  notices: React.ReactNode;
  onOpenReport: (report: TodayReport) => void;
  onOpenMessage: (conversationId: string, messageId: string) => void;
}

export function MobileToday({ greeting, owner, data, kavach, state, setup, onRetryFeed, work, notices, onOpenReport, onOpenMessage }: MobileTodayProps) {
  const t = useT();
  const lang = useLang();
  const [allTasks, setAllTasks] = React.useState(false);
  const [allAlerts, setAllAlerts] = React.useState(false);
  const [allDone, setAllDone] = React.useState(false);
  const [playing, setPlaying] = React.useState<GuideVideoListItem | null>(null);
  const closeVideo = React.useCallback(() => setPlaying(null), []);
  const guides = playableVideos(useGuideVideos().data);
  const contextVideos = new Set(data?.alerts.map(({ report }) => reportGuide[report.kind]));
  const guide = guides.find((video) => contextVideos.has(video.id)) ?? guides.find(guidePoster) ?? guides[0];
  const tasks = data?.tasks ?? [];
  const alerts = data?.alerts ?? [];
  const done = data?.done ?? [];
  const tiles = data?.tiles ?? [];
  const overview = tiles.filter(({ slot }) => slot.id !== 'sales');
  const sales = tiles.find(({ slot }) => slot.id === 'sales');
  const density = data?.density;
  const hasWork = tasks.length + alerts.length > 0;
  const showsOverview = state === 'ready' && (tiles.length > 0 || kavach != null);
  const layout = tileLayout(overview, sales, kavach != null);

  return (
    <div className="mobile-today" data-testid="today-page">
      <header className="mobile-today__header">
        <div className="mobile-today__brand">
          <BrandMark size={26} />
          <p>{t('app.brand')}<small>MDG Services</small></p>
        </div>
        <Link aria-label={t('settings.title')} to="/settings" className="mobile-today__profile"><SceneArt subject="warrior-avatar" priority /></Link>
        <div className="mobile-today__greeting">
          <h1 data-testid="today-greeting">{greeting.title}</h1>
          <p data-testid="today-date-line">{greeting.line}</p>
        </div>
      </header>
      <div className="mobile-today__body">
        {notices}
        {state === 'loading' ? <TodaySkeleton /> : state === 'error' ? (
          <section className="mobile-today__notice">
            <SceneArt subject="service-guide" />
            <h2>{t('today.error.title')}</h2>
            <p>{t('today.error.desc')}</p>
            <button type="button" onClick={onRetryFeed}><RefreshCw size={17} /> {t('chat.retry')}</button>
          </section>
        ) : (
          <>
            {!setup ? <DayScene tasks={tasks.length} alerts={alerts.length} ready={state === 'ready'} /> : null}
            {tasks.length > 0 ? (
              <section aria-labelledby="today-work">
                <SectionTitle id="today-work" icon={ListChecks} tone="indigo" count={tasks.length} more={tasks.length > 1 ? { expanded: allTasks, toggle: () => setAllTasks((value) => !value), total: tasks.length - 1 } : undefined}>
                  {t('today.work.title')}
                </SectionTitle>
                <ul className="mobile-today__cards">
                  {(allTasks ? tasks : tasks.slice(0, 1)).map((task) => <TaskRow key={task.id} task={task} work={work} />)}
                </ul>
              </section>
            ) : null}
            {alerts.length > 0 ? (
              <section aria-labelledby="today-attention">
                <SectionTitle id="today-attention" icon={TriangleAlert} tone="amber" count={alerts.length} more={alerts.length > 3 ? { expanded: allAlerts, toggle: () => setAllAlerts((value) => !value), total: alerts.length - 3 } : undefined}>
                  {t('today.attention.title')}
                </SectionTitle>
                <div className={guide ? 'mobile-today__attention mobile-today__attention--guide' : 'mobile-today__attention'}>
                  <ul className="mobile-today__cards">
                    {(allAlerts ? alerts : alerts.slice(0, 3)).map((alert) => <AttentionRow key={alert.report.messageId} item={alert} onOpen={onOpenReport} />)}
                  </ul>
                  {guide ? <GuideFeature guide={guide} onOpen={() => setPlaying(guide)} /> : null}
                </div>
              </section>
            ) : null}
            {showsOverview ? (
              <section aria-labelledby="today-pump">
                <SectionTitle id="today-pump" icon={Gauge} tone="teal">{t('today.pump.title')}</SectionTitle>
                <ul className="mobile-today__tiles">
                  {layout.map((cell) => cell.kavach
                    ? <KavachOverview key="kavach" view={kavach!} wide={cell.wide} />
                    : <OverviewTile key={cell.item.slot.id} item={cell.item} wide={cell.wide} day={data?.day} onOpen={onOpenReport} />)}
                </ul>
              </section>
            ) : setup ? <p className="mobile-today__aside">{t('today.pump.ghost')}</p> : null}
            {guide && alerts.length === 0 ? <GuideFeature guide={guide} onOpen={() => setPlaying(guide)} /> : null}
            <section className="mobile-today__services">
              <SceneArt subject="service-guide" />
              <div>
                <p>MDG Services</p>
                <h2>{t('services.title')}</h2>
                <Link to="/services">{t('today.mobile.browseServices')} <ArrowRight size={16} aria-hidden /></Link>
              </div>
            </section>
            <nav className="mobile-today__shortcuts" aria-labelledby="today-shortcuts">
              <SectionTitle id="today-shortcuts" icon={Zap} tone="violet">{t('today.mobile.shortcuts')}</SectionTitle>
              <ul>
                <li data-tone="blue"><Link to="/reports"><span className="mobile-today__shortcut-chip"><BarChart3 size={21} aria-hidden /></span>{t('tabs.reports')}</Link></li>
                {overview.filter(({ slot }) => slot.id === 'water' || slot.id === 'dues' || slot.id === 'tanker').map((item) => {
                  const { Icon, tone } = tileVisuals[item.slot.id];
                  return <li key={item.slot.id} data-tone={tone}><button type="button" onClick={() => onOpenReport(item.report)}><span className="mobile-today__shortcut-chip"><Icon size={21} aria-hidden /></span>{sayWords(kindStyle(item.kind).names, lang)}</button></li>;
                })}
                {density ? <li data-tone="aqua"><button type="button" onClick={() => onOpenReport(density)}><span className="mobile-today__shortcut-chip"><FlaskConical size={21} aria-hidden /></span>{sayWords(kindStyle('tanker_density').names, lang)}</button></li> : null}
                <li data-tone="orchid"><Link to="/staff"><span className="mobile-today__shortcut-chip"><Users size={21} aria-hidden /></span>{t('staff.title')}</Link></li>
                <li data-tone="slate"><Link to="/settings/help"><span className="mobile-today__shortcut-chip"><CircleHelp size={21} aria-hidden /></span>{t('help.title')}</Link></li>
              </ul>
            </nav>
            {data && done.length > 0 ? (
              <section aria-labelledby="today-done">
                <SectionTitle id="today-done" icon={CheckCheck} tone="green" count={done.length}>{t('today.done.title')}</SectionTitle>
                <Sheet labelledBy="today-done">
                  {(allDone ? done : done.slice(0, DONE_LIMIT)).map((report) => (
                    <DoneRow key={report.messageId} report={report} today={data.day} headline={headlineOf(report, usableData(report, owner), lang)} onOpen={onOpenReport} />
                  ))}
                </Sheet>
                {done.length > DONE_LIMIT ? <MoreButton hiddenCount={done.length - DONE_LIMIT} expanded={allDone} onToggle={() => setAllDone((value) => !value)} about={t('today.done.title')} /> : null}
              </section>
            ) : null}
            {data && data.earlier.length > 0 ? (
              <section aria-labelledby="today-earlier">
                <SectionTitle id="today-earlier" icon={History} tone="slate">{t('today.pump.earlier')}</SectionTitle>
                <Sheet labelledBy="today-earlier">
                  {data.earlier.slice(0, EARLIER_LIMIT).map((report) => (
                    <EarlierRow key={report.messageId} report={report} today={data.day} onOpen={onOpenReport} onSeeInChat={(source) => onOpenMessage(source.conversationId, source.messageId)} />
                  ))}
                </Sheet>
              </section>
            ) : null}
            {state === 'ready' && !hasWork && !showsOverview && !setup ? <p className="mobile-today__aside">{t('today.pump.empty')}</p> : null}
          </>
        )}
      </div>
      {playing ? <GuideVideoSheet id={playing.id} title={videoTitle(playing, lang)} poster={playing.posterUrl ?? undefined} description={videoSummary(playing, lang)} onClose={closeVideo} /> : null}
    </div>
  );
}

/**
 * The first thing a dealer reads: the two numbers that decide the day, not a sentence about it.
 * "Your work" is what is waiting for them, "Needs a look" is what the reports flagged. Each number
 * scrolls to its list. With nothing open the card says so in words and a tick; it never says the
 * pump is fine, because a quiet feed is not proof of that.
 */
function DayScene({ tasks, alerts, ready }: { tasks: number; alerts: number; ready: boolean }) {
  const t = useT();
  const hasItems = tasks + alerts > 0;
  const Icon = ready ? Check : CalendarCheck;
  return (
    <section className="mobile-today__scene" data-active={hasItems} aria-labelledby="today-status">
      <SceneArt subject="forecourt" priority />
      <div className="mobile-today__status">
        {hasItems ? (
          <>
            <h2 id="today-status" className="mobile-today__eyebrow">{t('today.mobile.status')}</h2>
            <div className="mobile-today__counts">
              {tasks > 0 ? <a href="#today-work" data-tone="indigo"><b>{tasks}</b><span>{t('today.work.title')}</span></a> : null}
              {alerts > 0 ? <a href="#today-attention" data-tone="amber"><b>{alerts}</b><span>{t('today.attention.title')}</span></a> : null}
            </div>
          </>
        ) : (
          <>
            <span className="mobile-today__status-icon"><Icon size={22} aria-hidden /></span>
            <h2 id="today-status">{ready ? t('today.work.clear') : t('today.empty.title')}</h2>
            <p>{ready ? t('today.attention.clear') : t('today.empty.desc')}</p>
          </>
        )}
      </div>
    </section>
  );
}

type Tone = 'indigo' | 'amber' | 'teal' | 'violet' | 'green' | 'slate';

function SectionTitle({ id, children, count, icon: Icon, tone = 'indigo', more }: { id: string; children: React.ReactNode; count?: number; icon?: LucideIcon; tone?: Tone; more?: { expanded: boolean; toggle: () => void; total: number } }) {
  const t = useT();
  return (
    <div className="mobile-today__section-title" data-tone={tone}>
      <h2 id={id}>
        {Icon ? <span className="mobile-today__marker"><Icon size={17} aria-hidden /></span> : null}
        {children}
        {count !== undefined ? <span className="mobile-today__count">{count}</span> : null}
      </h2>
      {more ? <button type="button" aria-expanded={more.expanded} onClick={more.toggle}>{more.expanded ? t('today.less') : t('today.more', { n: more.total })} <ArrowRight size={14} aria-hidden /></button> : null}
    </div>
  );
}

function TaskRow({ task, work }: { task: TodayTask; work: MobileTodayProps['work'] }) {
  const t = useT();
  const lang = useLang();
  const Icon = TASK_ICONS[task.kind] ?? ListChecks;
  return (
    <li className="mobile-today__task" data-task-id={task.id} data-task-kind={task.kind}>
      <span className="mobile-today__task-icon"><Icon size={22} aria-hidden /></span>
      <div className="mobile-today__row-copy">
        <p>{task.title}</p>
        {task.subtitle ? <span>{task.subtitle}</span> : null}
        {task.late ? <StatusBadge status="attention" lang={lang} word={t('today.late')} /> : null}
      </div>
      <div className="mobile-today__task-action"><WorkAction task={task} photo={work.photoFor(task)} onPhoto={work.onPhoto} onRetry={work.onRetry} onOpen={work.onOpen} /></div>
    </li>
  );
}

/** One flagged report: its own card, the kind's colour plate, a severity mark on the plate's corner. */
function AttentionRow({ item, onOpen }: { item: AlertItem; onOpen: MobileTodayProps['onOpenReport'] }) {
  const t = useT();
  const lang = useLang();
  const name = sayWords(kindStyle(item.report.kind).names, lang);
  const Mark = item.severity === 'problem' ? OctagonAlert : TriangleAlert;
  return (
    <li className="mobile-today__alert" data-report-id={item.report.messageId} data-report-kind={item.report.kind} data-severity={item.severity}>
      <button type="button" className="mobile-today__attention-row" onClick={() => onOpen(item.report)} aria-label={`${t('today.seeDetails')}: ${item.headline}`}>
        <span className="mobile-today__alert-plate">
          <KindPlate kind={item.report.kind} size="lg" />
          <span className="mobile-today__severity"><Mark size={13} strokeWidth={2.4} aria-hidden /></span>
        </span>
        <span className="mobile-today__row-copy">
          <strong>{item.headline}</strong>
          <span>{item.line || name}</span>
        </span>
        <ChevronRight size={18} className="mobile-today__chevron" aria-hidden />
      </button>
    </li>
  );
}

interface TileCell { item: TileItem; wide: boolean; kavach?: false }
type Cell = TileCell | { item?: undefined; wide: boolean; kavach: true };

/**
 * Where each pump card goes: ledgers (stock, anything with two fuels) first at full width, then
 * the single-figure cards two to a row, then daily sales at full width. When the single-figure
 * cards come to an odd number, the last one takes the full row so the grid never has a hole.
 */
function tileLayout(overview: TileItem[], sales: TileItem | undefined, hasKavach: boolean): Cell[] {
  const isWide = (item: TileItem) => tileIsWide(item) || item.slot.id === 'stock';
  const wideFirst: Cell[] = overview.filter(isWide).map((item) => ({ item, wide: true }));
  const halves: Cell[] = overview.filter((item) => !isWide(item)).map((item) => ({ item, wide: false }));
  if (hasKavach) halves.push({ kavach: true, wide: false });
  if (halves.length % 2 === 1) halves[halves.length - 1] = { ...halves[halves.length - 1], wide: true } as Cell;
  return [...wideFirst, ...halves, ...(sales ? [{ item: sales, wide: true } as Cell] : [])];
}

const tileVisuals: Record<TileSlotId, { Icon: typeof Fuel; tone: string; subject: SceneSubject }> = {
  sales: { Icon: BarChart3, tone: 'orchid', subject: 'fuel-nozzle' },
  stock: { Icon: Fuel, tone: 'amber', subject: 'pastel-stock' },
  variation: { Icon: BarChart3, tone: 'mint', subject: 'fuel-stock' },
  dues: { Icon: Coins, tone: 'orchid', subject: 'pastel-credit' },
  water: { Icon: Droplet, tone: 'aqua', subject: 'pastel-water' },
  tanker: { Icon: Truck, tone: 'mint', subject: 'pastel-tanker' },
};

/**
 * One pump figure as a card with three bands: who (icon chip and name, with the drawing in the
 * corner), what it says (the big figure, or one figure per fuel), and the small facts. A ledger
 * (two fuels, sales, stock) takes the full width with the drawing at its side; everything else
 * sits two to a row with the drawing above the words, so the two never overlap.
 */
function OverviewTile({ item, wide, day, onOpen }: { item: TileItem; wide: boolean; day?: string; onOpen: MobileTodayProps['onOpenReport'] }) {
  const t = useT();
  const lang = useLang();
  const { Icon, tone, subject } = tileVisuals[item.slot.id];
  const name = sayWords(kindStyle(item.kind).names, lang);
  const { tile } = item;
  const dayLabel = day && item.day !== day ? reportDayLabel({ day: item.day, sentAt: item.report.sentAt }, day, lang, t) : '';
  const facts = tileLines(tile);
  // The facts sometimes already say the day ("23 Nov"); say it once.
  const showDay = dayLabel !== '' && !facts.some((fact) => dayLabel.toLowerCase().startsWith(fact.toLowerCase()));
  return (
    <li className="mobile-today__tile" data-tone={tone} data-wide={wide} data-tile={item.slot.id} data-report-id={item.report.messageId} data-report-kind={item.kind}>
      <button type="button" onClick={() => onOpen(item.report)}>
        <span className="mobile-today__tile-chip"><Icon size={18} aria-hidden /></span>
        <span className="mobile-today__tile-title">{name}</span>
        <SceneArt subject={subject} />
        <span className="mobile-today__tile-body">
          {tile.rows?.length ? <span className="mobile-today__tile-figures">{tile.rows.map((row, index) => (
            <span key={index}><small>{row.label}</small><bdi data-tile-value>{row.value}</bdi></span>
          ))}</span> : <bdi data-tile-value>{tile.value}</bdi>}
          {tile.status && tile.status !== 'info' && tile.status !== 'ok' ? <StatusBadge status={tile.status} lang={lang} /> : null}
          {facts.length > 0 ? <span className="mobile-today__tile-facts">{facts.map((fact) => <span key={fact}>{fact}</span>)}</span> : null}
          {showDay ? <span className="mobile-today__tile-day" data-tile-day><CalendarDays size={13} aria-hidden />{dayLabel}</span> : null}
        </span>
      </button>
    </li>
  );
}

/** Kavach: the percentage is drawn as a ring that fills to the real figure, not a decorative bar. */
function KavachOverview({ view, wide }: { view: KavachDealerView; wide: boolean }) {
  const t = useT();
  const today = todayOf(view);
  const pct = pctOf(view);
  const late = today.some((item) => item.late);
  const fill = pct === null ? 0 : Math.max(0, Math.min(100, pct));
  return (
    <li className="mobile-today__tile" data-tone="orchid" data-wide={wide} data-tile="kavach">
      <Link to="/kavach">
        <span className="mobile-today__tile-chip"><ShieldCheck size={18} aria-hidden /></span>
        <span className="mobile-today__tile-title">{t('tabs.kavach')}</span>
        <span className="mobile-today__ring" aria-hidden>
          <svg className="mobile-today__ring-svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" /><circle cx="32" cy="32" r="26" pathLength={100} strokeDasharray={`${fill} 100`} /></svg>
          <ShieldCheck size={24} />
        </span>
        <span className="mobile-today__tile-body">
          <bdi data-tile-value>{pct === null ? '–' : `${pct}%`}</bdi>
          {late ? <span className="mobile-today__late"><TriangleAlert size={14} aria-hidden /> {t('kavach.tag.late')}</span> : null}
          <span className="mobile-today__tile-facts"><span>{today.length > 0 ? t('kavach.today.sub', { n: today.length }) : t('kavach.today.subClear')}</span></span>
        </span>
      </Link>
    </li>
  );
}

function TodaySkeleton() {
  const t = useT();
  return (
    <div className="mobile-today__skeleton" role="status" aria-busy="true">
      <span className="sr-only">{t('today.loading')}</span>
      <div aria-hidden /><div aria-hidden /><div aria-hidden /><div aria-hidden /><div aria-hidden />
    </div>
  );
}
