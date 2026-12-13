import { ArrowRight, BarChart3, CalendarCheck, Check, ChevronRight, CircleHelp, Droplet, Fuel, LayoutGrid, ListChecks, Play, RefreshCw, ShieldCheck, TriangleAlert, Truck, UserRound, Users } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router-dom';

import { BrandMark } from '@/components/BrandMark';
import { SceneArt, type SceneSubject } from '@/components/mobile/SceneArt';
import { GuideVideoSheet } from '@/features/help/GuideVideoSheet';
import { durationLabel, playableVideos, videoTitle } from '@/features/help/helpView';
import { NarrationLine } from '@/features/help/NarrationLine';
import { useGuideVideos } from '@/features/help/useGuideVideos';
import { pctOf, todayOf } from '@/features/kavach/kavachView';
import { kindStyle } from '@/features/reports/kindStyle';
import { StatusBadge } from '@/features/reports/StatusBadge';
import { sayWords } from '@/features/reports/types';
import { useLang, useT } from '@/lib/i18n';
import type { GuideVideoListItem, KavachDealerView, TodayReport, TodayTask } from '@dk/shared/types';

import { KindPlate } from './KindPlate';
import { tileLines } from './PumpTile';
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
  const guides = playableVideos(useGuideVideos(true).data);
  const contextVideos = new Set(data?.alerts.map(({ report }) => reportGuide[report.kind]));
  const guide = guides.find((video) => contextVideos.has(video.id)) ?? guides.find((video) => video.posterUrl) ?? guides[0];
  const tasks = data?.tasks ?? [];
  const alerts = data?.alerts ?? [];
  const done = data?.done ?? [];
  const tiles = data?.tiles ?? [];
  const overview = tiles.filter(({ slot }) => slot.id !== 'sales');
  const sales = tiles.find(({ slot }) => slot.id === 'sales');
  const hasWork = tasks.length + alerts.length > 0;
  const showsOverview = state === 'ready' && (tiles.length > 0 || kavach != null);

  return (
    <div className="mobile-today" data-testid="today-page">
      <header className="mobile-today__header">
        <div className="mobile-today__brand">
          <BrandMark size={26} />
          <p>{t('app.brand')}<small>MDG Services</small></p>
        </div>
        <Link aria-label={t('settings.title')} to="/settings" className="mobile-today__profile"><UserRound size={21} /></Link>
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
                <SectionTitle id="today-work" count={tasks.length} more={tasks.length > 1 ? { expanded: allTasks, toggle: () => setAllTasks((value) => !value), total: tasks.length - 1 } : undefined}>
                  {t('today.work.title')}
                </SectionTitle>
                <ul className="mobile-today__list">
                  {(allTasks ? tasks : tasks.slice(0, 1)).map((task) => <TaskRow key={task.id} task={task} work={work} />)}
                </ul>
              </section>
            ) : null}
            {alerts.length > 0 ? (
              <section aria-labelledby="today-attention">
                <SectionTitle id="today-attention" count={alerts.length} more={alerts.length > 3 ? { expanded: allAlerts, toggle: () => setAllAlerts((value) => !value), total: alerts.length - 3 } : undefined}>
                  {t('today.attention.title')}
                </SectionTitle>
                <div className={guide ? 'mobile-today__attention mobile-today__attention--guide' : 'mobile-today__attention'}>
                  <ul className="mobile-today__list">
                    {(allAlerts ? alerts : alerts.slice(0, 3)).map((alert) => <AttentionRow key={alert.report.messageId} item={alert} onOpen={onOpenReport} />)}
                  </ul>
                  {guide ? <VideoFeature guide={guide} onOpen={() => setPlaying(guide)} /> : null}
                </div>
              </section>
            ) : null}
            {showsOverview ? (
              <section aria-labelledby="today-pump">
                <SectionTitle id="today-pump">{t('today.pump.title')}</SectionTitle>
                <ul className="mobile-today__tiles">
                  {overview.map((tile) => <OverviewTile key={tile.slot.id} item={tile} day={data?.day} onOpen={onOpenReport} />)}
                  {kavach ? <KavachOverview view={kavach} /> : null}
                  {sales ? <OverviewTile item={sales} day={data?.day} onOpen={onOpenReport} /> : null}
                </ul>
              </section>
            ) : setup ? <p className="mobile-today__aside">{t('today.pump.ghost')}</p> : null}
            {guide && alerts.length === 0 ? <VideoFeature guide={guide} onOpen={() => setPlaying(guide)} /> : null}
            <section className="mobile-today__services">
              <SceneArt subject="service-guide" />
              <div>
                <p>MDG Services</p>
                <h2>{t('services.title')}</h2>
                <Link to="/services">{t('today.mobile.browseServices')} <ArrowRight size={16} aria-hidden /></Link>
              </div>
            </section>
            <nav className="mobile-today__shortcuts" aria-label={t('today.mobile.shortcuts')}>
              <SectionTitle id="today-shortcuts">{t('today.mobile.shortcuts')}</SectionTitle>
              <ul>
                <li><Link to="/reports"><BarChart3 size={20} />{t('tabs.reports')}</Link></li>
                {overview.filter(({ slot }) => slot.id === 'water' || slot.id === 'dues' || slot.id === 'tanker').map((item) => {
                  const { Icon } = tileVisuals[item.slot.id];
                  return <li key={item.slot.id}><button type="button" onClick={() => onOpenReport(item.report)}><Icon size={20} />{sayWords(kindStyle(item.kind).names, lang)}</button></li>;
                })}
                {kavach ? <li><Link to="/kavach"><ShieldCheck size={20} />{t('tabs.kavach')}</Link></li> : null}
                <li><Link to="/services"><LayoutGrid size={20} />{t('services.title')}</Link></li>
                <li><Link to="/staff"><Users size={20} />{t('staff.title')}</Link></li>
                <li><Link to="/settings/help"><CircleHelp size={20} />{t('help.title')}</Link></li>
              </ul>
            </nav>
            {data && done.length > 0 ? (
              <section aria-labelledby="today-done">
                <SectionTitle id="today-done" count={done.length}>{t('today.done.title')}</SectionTitle>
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
                <SectionTitle id="today-earlier">{t('today.pump.earlier')}</SectionTitle>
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
      {playing ? <GuideVideoSheet id={playing.id} title={videoTitle(playing, lang)} onClose={closeVideo} /> : null}
    </div>
  );
}

function DayScene({ tasks, alerts, ready }: { tasks: number; alerts: number; ready: boolean }) {
  const t = useT();
  const hasItems = tasks + alerts > 0;
  const Icon = hasItems ? ListChecks : ready ? Check : CalendarCheck;
  return (
    <section className="mobile-today__scene" data-active={hasItems} aria-labelledby="today-status">
      <SceneArt subject="forecourt" priority />
      <div className="mobile-today__status">
        <span className="mobile-today__status-icon"><Icon size={18} aria-hidden /></span>
        <h2 id="today-status">{hasItems ? t('today.mobile.status') : ready ? t('today.work.clear') : t('today.empty.title')}</h2>
        {hasItems ? (
          <div className="mobile-today__counts">
            {tasks > 0 ? <a href="#today-work"><b>{tasks}</b> {t('today.work.title')}</a> : null}
            {alerts > 0 ? <a href="#today-attention"><b>{alerts}</b> {t('today.attention.title')}</a> : null}
          </div>
        ) : <p>{ready ? t('today.attention.clear') : t('today.empty.desc')}</p>}
      </div>
    </section>
  );
}

function SectionTitle({ id, children, count, more }: { id: string; children: React.ReactNode; count?: number; more?: { expanded: boolean; toggle: () => void; total: number } }) {
  const t = useT();
  return (
    <div className="mobile-today__section-title">
      <h2 id={id}>{children}{count !== undefined ? <span> ({count})</span> : null}</h2>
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
      <span className="mobile-today__task-icon"><Icon size={19} aria-hidden /></span>
      <div className="mobile-today__row-copy">
        <p>{task.title}</p>
        {task.subtitle ? <span>{task.subtitle}</span> : null}
        {task.late ? <StatusBadge status="attention" lang={lang} word={t('today.late')} /> : null}
      </div>
      <div className="mobile-today__task-action"><WorkAction task={task} photo={work.photoFor(task)} onPhoto={work.onPhoto} onRetry={work.onRetry} onOpen={work.onOpen} /></div>
    </li>
  );
}

function AttentionRow({ item, onOpen }: { item: AlertItem; onOpen: MobileTodayProps['onOpenReport'] }) {
  const t = useT();
  const lang = useLang();
  const name = sayWords(kindStyle(item.report.kind).names, lang);
  return (
    <li data-report-id={item.report.messageId} data-report-kind={item.report.kind} data-severity={item.severity}>
      <button type="button" className="mobile-today__attention-row" onClick={() => onOpen(item.report)} aria-label={`${t('today.seeDetails')}: ${item.headline}`}>
        <KindPlate kind={item.report.kind} size="sm" />
        <span className="mobile-today__row-copy">
          <strong>{item.headline}</strong>
          <span>{item.line || name}</span>
        </span>
        <ChevronRight size={15} className="mobile-today__chevron" aria-hidden />
      </button>
    </li>
  );
}

function VideoFeature({ guide, onOpen }: { guide: GuideVideoListItem; onOpen: () => void }) {
  const t = useT();
  const lang = useLang();
  const title = videoTitle(guide, lang);
  const duration = durationLabel(guide.durationMs);
  const [failed, setFailed] = React.useState<string | null>(null);
  return (
    <button type="button" className="mobile-today__video" onClick={onOpen} aria-label={t('help.play', { title })}>
      {guide.posterUrl && guide.posterUrl !== failed ? <img src={guide.posterUrl} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(guide.posterUrl ?? null)} /> : <SceneArt subject="guide-cover" className="mobile-today__guide-cover" />}
      {duration ? <span className="mobile-today__duration">{duration}</span> : null}
      <span className="mobile-today__play"><Play size={19} fill="currentColor" aria-hidden /></span>
      <span className="mobile-today__video-copy"><strong>{title}</strong><NarrationLine langs={guide.langs} lang={lang} /></span>
    </button>
  );
}

const tileVisuals: Record<TileSlotId, { Icon: typeof Fuel; tone: string; subject?: SceneSubject }> = {
  sales: { Icon: BarChart3, tone: 'orchid' },
  stock: { Icon: Fuel, tone: 'amber', subject: 'fuel-stock' },
  variation: { Icon: BarChart3, tone: 'mint' },
  dues: { Icon: BarChart3, tone: 'orchid', subject: 'ledger' },
  water: { Icon: Droplet, tone: 'aqua', subject: 'water-check' },
  tanker: { Icon: Truck, tone: 'mint', subject: 'tanker' },
};

function OverviewTile({ item, day, onOpen }: { item: TileItem; day?: string; onOpen: MobileTodayProps['onOpenReport'] }) {
  const t = useT();
  const lang = useLang();
  const { Icon, tone, subject } = tileVisuals[item.slot.id];
  const name = sayWords(kindStyle(item.kind).names, lang);
  const { tile } = item;
  const dayLabel = day && item.day !== day ? reportDayLabel({ day: item.day, sentAt: item.report.sentAt }, day, lang, t) : '';
  const facts = tileLines(tile);
  const multipleRows = (tile.rows?.length ?? 0) > 1;
  return (
    <li className="mobile-today__tile" data-tone={tone} data-wide={multipleRows} data-tile={item.slot.id} data-report-id={item.report.messageId} data-report-kind={item.kind}>
      <button type="button" onClick={() => onOpen(item.report)}>
        <span className="mobile-today__tile-title"><Icon size={18} aria-hidden />{name}</span>
        {tile.rows?.length ? <span className="mobile-today__tile-figures">{tile.rows.map((row, index) => (
          <span key={index}><small>{row.label}</small><bdi data-tile-value>{row.value}</bdi></span>
        ))}</span> : <bdi data-tile-value>{tile.value}</bdi>}
        {facts.length > 0 ? <span className="mobile-today__tile-facts">{facts.map((fact) => <span key={fact}>{fact}</span>)}</span> : null}
        {dayLabel ? <span data-tile-day>{dayLabel}</span> : null}
        {tile.status && tile.status !== 'info' && tile.status !== 'ok' ? <StatusBadge status={tile.status} lang={lang} /> : null}
        {subject ? <SceneArt subject={subject} /> : null}
      </button>
    </li>
  );
}

function KavachOverview({ view }: { view: KavachDealerView }) {
  const t = useT();
  const today = todayOf(view);
  const pct = pctOf(view);
  const late = today.some((item) => item.late);
  return (
    <li className="mobile-today__tile" data-tone="orchid" data-tile="kavach">
      <Link to="/kavach">
        <span className="mobile-today__tile-title"><ShieldCheck size={18} aria-hidden />{t('tabs.kavach')}</span>
        <bdi data-tile-value>{pct === null ? '–' : `${pct}%`}</bdi>
        {pct !== null ? <span className="mobile-today__progress" aria-hidden><span style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></span> : null}
        <span>{today.length > 0 ? t('kavach.today.sub', { n: today.length }) : t('kavach.today.subClear')}</span>
        {late ? <span className="mobile-today__late"><TriangleAlert size={13} aria-hidden /> {t('kavach.tag.late')}</span> : null}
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
