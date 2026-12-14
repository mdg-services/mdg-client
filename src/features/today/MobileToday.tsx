import { ArrowRight, Check, ChevronRight, ListChecks, RefreshCw, Sparkles, type LucideIcon } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router-dom';

import { BrandMark } from '@/components/BrandMark';
import { ArtIcon } from '@/components/ArtIcon';
import { KavachMark } from '@/components/KavachMark';
import type { IconArt } from '@/lib/art';
import { SceneArt, type SceneSubject } from '@/components/mobile/SceneArt';
import { GuideVideoSheet } from '@/features/help/GuideVideoSheet';
import { playableVideos, videoSummary, videoTitle } from '@/features/help/helpView';
import { GuideFeature } from '@/features/help/GuideFeature';
import { useGuideVideos } from '@/features/help/useGuideVideos';
import { pctOf, todayOf } from '@/features/kavach/kavachView';
import { kindArt, kindStyle } from '@/features/reports/kindStyle';
import { StatusBadge } from '@/features/reports/StatusBadge';
import { sayWords } from '@/features/reports/types';
import { useLang, useT } from '@/lib/i18n';
import type { GuideVideoListItem, KavachDealerView, TodayReport, TodayTask } from '@dk/shared/types';

import { TileBackdrop } from './TileBackdrop';
import { tileIsWide, tileLines } from './PumpTile';
import { DoneRow, EarlierRow, MoreButton, Sheet } from './TodayRows';
import { headlineOf, type AlertItem } from './todayModel';
import { DONE_LIMIT, EARLIER_LIMIT, reportDayLabel, usableData, type TileItem, type TileSlotId } from './todayView';
import { TASK_ART, TASK_ICONS, WorkAction } from './WorkCard';
import type { WorkCarouselProps } from './WorkCarousel';
import './mobileToday.css';
import { LoadingPart } from '@/components/skeleton/LoadingPart';
import { TodayBodySkeleton } from '@/components/skeleton/screens';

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
  const [guideIndex, setGuideIndex] = React.useState(0);
  const closeVideo = React.useCallback(() => setPlaying(null), []);
  const allGuides = playableVideos(useGuideVideos(true).data);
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

  // The video beside the alerts: the one about what is flagged first, then the others, up to four dots.
  const contextVideos = new Set(alerts.map(({ report }) => reportGuide[report.kind]));
  const guides = [
    ...allGuides.filter((video) => contextVideos.has(video.id)),
    ...allGuides.filter((video) => !contextVideos.has(video.id) && video.posterUrl),
    ...allGuides.filter((video) => !contextVideos.has(video.id) && !video.posterUrl),
  ].slice(0, 4);
  const guide = guides[Math.min(guideIndex, Math.max(0, guides.length - 1))];

  return (
    <div className="mobile-today" data-testid="today-page">
      <header className="mobile-today__header">
        <div className="mobile-today__brand">
          <BrandMark size={34} />
          <p>{t('app.brand')}<small>MDG Services</small></p>
        </div>
        <Link aria-label={t('settings.title')} to="/settings" className="mobile-today__profile"><SceneArt subject="warrior-avatar" priority sizes="48px" /></Link>
        <div className="mobile-today__greeting">
          <h1 data-testid="today-greeting">{greeting.title}<span aria-hidden> 👋</span></h1>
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
                <ul className="mobile-today__tasks">
                  {(allTasks ? tasks : tasks.slice(0, 1)).map((task) => <TaskRow key={task.id} task={task} work={work} />)}
                </ul>
              </section>
            ) : null}
            {alerts.length > 0 && data ? (
              <section aria-labelledby="today-attention">
                <SectionTitle id="today-attention" count={alerts.length} more={alerts.length > 3 ? { expanded: allAlerts, toggle: () => setAllAlerts((value) => !value), total: alerts.length - 3 } : undefined}>
                  {t('today.attention.title')}
                </SectionTitle>
                <div className={guide ? 'mobile-today__attention mobile-today__attention--guide' : 'mobile-today__attention'}>
                  <ul className="mobile-today__alerts" data-worst={alerts.some((a) => a.severity === 'problem') ? 'problem' : 'attention'}>
                    {(allAlerts ? alerts : alerts.slice(0, 3)).map((alert) => <AttentionRow key={alert.report.messageId} item={alert} today={data.day} onOpen={onOpenReport} />)}
                  </ul>
                  {guide ? <VideoCard guide={guide} guides={guides} onOpen={() => setPlaying(guide)} onPick={setGuideIndex} index={guideIndex} /> : null}
                </div>
              </section>
            ) : null}
            {showsOverview ? (
              <section aria-labelledby="today-pump">
                <SectionTitle id="today-pump">{t('today.pump.title')}</SectionTitle>
                <ul className="mobile-today__tiles">
                  {layout.map((cell) => cell.kavach
                    ? <KavachOverview key="kavach" view={kavach!} cell={cell} />
                    : <OverviewTile key={cell.item.slot.id} item={cell.item} cell={cell} day={data?.day} onOpen={onOpenReport} />)}
                </ul>
              </section>
            ) : setup ? <p className="mobile-today__aside">{t('today.pump.ghost')}</p> : null}
            {guide && alerts.length === 0 ? <div className="mobile-today__video-solo"><VideoCard guide={guide} guides={guides} onOpen={() => setPlaying(guide)} onPick={setGuideIndex} index={guideIndex} /></div> : null}
            <section className="mobile-today__services" aria-labelledby="today-services">
              <SceneArt subject="service-guide" />
              <div>
                <p><Sparkles size={15} aria-hidden /> MDG Services</p>
                <h2 id="today-services">{t('services.title')}</h2>
                <Link to="/services">{t('today.mobile.browseServices')} <ArrowRight size={15} aria-hidden /></Link>
              </div>
            </section>
            <nav className="mobile-today__shortcuts" aria-labelledby="today-shortcuts">
              <SectionTitle id="today-shortcuts">{t('today.mobile.shortcuts')}</SectionTitle>
              <ul>
                {overview.filter(({ slot }) => slot.id === 'tanker').map((item) => (
                  <Quick key={item.slot.id} tone="peach" art={<ArtIcon name={kindArt(item.kind) ?? 'fuel-order'} size={34} lazy />} label={sayWords(kindStyle(item.kind).names, lang)} onClick={() => onOpenReport(item.report)} />
                ))}
                <Quick tone="blue" art={<ArtIcon name="reports" size={34} lazy />} label={t('tabs.reports')} to="/reports" />
                {overview.filter(({ slot }) => slot.id === 'dues').map((item) => (
                  <Quick key={item.slot.id} tone="lavender" art={<ArtIcon name="credit-dod" size={34} lazy />} label={sayWords(kindStyle(item.kind).names, lang)} onClick={() => onOpenReport(item.report)} />
                ))}
                {overview.filter(({ slot }) => slot.id === 'water').map((item) => (
                  <Quick key={item.slot.id} tone="sky" art={<ArtIcon name="water-checks" size={34} lazy />} label={sayWords(kindStyle(item.kind).names, lang)} onClick={() => onOpenReport(item.report)} />
                ))}
                {kavach ? <Quick tone="blue" art={<KavachMark size={34} />} label={t('tabs.kavach')} to="/kavach" /> : null}
                <Quick tone="grey" art={<ArtIcon name="all-services" size={34} lazy />} label={t('services.title')} to="/services" />
                {density ? <Quick tone="sky" art={<ArtIcon name="tanker-density" size={34} lazy />} label={sayWords(kindStyle('tanker_density').names, lang)} onClick={() => onOpenReport(density)} /> : null}
                <Quick tone="lavender" art={<ArtIcon name="warriors" size={34} lazy />} label={t('staff.title')} to="/staff" />
                <Quick tone="grey" art={<ArtIcon name="help" size={34} lazy />} label={t('help.title')} to="/settings/help" />
              </ul>
            </nav>
            {data && done.length > 0 ? (
              <section aria-labelledby="today-done">
                <SectionTitle id="today-done" count={done.length}>{t('today.done.title')}</SectionTitle>
                <div className="mobile-today__done"><Sheet labelledBy="today-done">
                  {(allDone ? done : done.slice(0, DONE_LIMIT)).map((report) => (
                    <DoneRow key={report.messageId} report={report} today={data.day} headline={headlineOf(report, usableData(report, owner), lang)} onOpen={onOpenReport} />
                  ))}
                </Sheet></div>
                {done.length > DONE_LIMIT ? <MoreButton hiddenCount={done.length - DONE_LIMIT} expanded={allDone} onToggle={() => setAllDone((value) => !value)} about={t('today.done.title')} /> : null}
              </section>
            ) : null}
            {data && data.earlier.length > 0 ? (
              <section aria-labelledby="today-earlier">
                <SectionTitle id="today-earlier">{t('today.pump.earlier')}</SectionTitle>
                <div className="mobile-today__done"><Sheet labelledBy="today-earlier">
                  {data.earlier.slice(0, EARLIER_LIMIT).map((report) => (
                    <EarlierRow key={report.messageId} report={report} today={data.day} onOpen={onOpenReport} onSeeInChat={(source) => onOpenMessage(source.conversationId, source.messageId)} />
                  ))}
                </Sheet></div>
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
 * The banner under the greeting. With nothing open it is the green "all clear" card with a tick; it
 * says the day's work is done and never that the pump is fine, because a quiet feed is not proof.
 * With work open it keeps the same card and shows the two counts, each a link to its list.
 */
function DayScene({ tasks, alerts, ready }: { tasks: number; alerts: number; ready: boolean }) {
  const t = useT();
  const hasItems = tasks + alerts > 0;
  return (
    <section className="mobile-today__scene" data-active={hasItems} aria-labelledby="today-status">
      <SceneArt subject="forecourt" priority />
      <div className="mobile-today__status">
        <span className="mobile-today__seal" aria-hidden>{hasItems ? <ListChecks size={22} strokeWidth={2.2} /> : <Check size={24} strokeWidth={3} />}</span>
        <div>
          <h2 id="today-status">{hasItems ? t('today.mobile.status') : ready ? t('today.work.clear') : t('today.empty.title')}</h2>
          {hasItems ? (
            <p className="mobile-today__counts">
              {tasks > 0 ? <a href="#today-work"><b>{tasks}</b> {t('today.work.title')}</a> : null}
              {alerts > 0 ? <a href="#today-attention"><b>{alerts}</b> {t('today.attention.title')}</a> : null}
            </p>
          ) : <p>{ready ? t('today.attention.clear') : t('today.empty.desc')}</p>}
        </div>
      </div>
      {!hasItems && ready ? <span className="mobile-today__scene-check" aria-hidden><Check size={22} strokeWidth={3.2} /></span> : null}
    </section>
  );
}

function SectionTitle({ id, children, count, more }: { id: string; children: React.ReactNode; count?: number; more?: { expanded: boolean; toggle: () => void; total: number } }) {
  const t = useT();
  return (
    <div className="mobile-today__section-title">
      <h2 id={id}>{children}{count !== undefined ? <span> ({count})</span> : null}</h2>
      {more ? <button type="button" aria-expanded={more.expanded} onClick={more.toggle}>{more.expanded ? t('today.less') : t('today.more', { n: more.total })} <ArrowRight size={15} aria-hidden /></button> : null}
    </div>
  );
}

function TaskRow({ task, work }: { task: TodayTask; work: MobileTodayProps['work'] }) {
  const t = useT();
  const lang = useLang();
  const Icon = TASK_ICONS[task.kind] ?? ListChecks;
  const art = TASK_ART[task.kind];
  return (
    <li className="mobile-today__task" data-task-id={task.id} data-task-kind={task.kind}>
      <span className="mobile-today__task-icon" data-has-art={art ? true : undefined}>{art ? <ArtIcon name={art} size={34} /> : <Icon size={20} aria-hidden />}</span>
      <div className="mobile-today__row-copy">
        <p>{task.title}</p>
        {task.subtitle ? <span>{task.subtitle}</span> : null}
        {task.late ? <StatusBadge status="attention" lang={lang} word={t('today.late')} /> : null}
      </div>
      <div className="mobile-today__task-action"><WorkAction task={task} photo={work.photoFor(task)} onPhoto={work.onPhoto} onRetry={work.onRetry} onOpen={work.onOpen} /></div>
    </li>
  );
}

/** One flagged report, as in the reference: a soft tinted plate with the kind's drawing, the headline, then "Kind · day". */
function AttentionRow({ item, today, onOpen }: { item: AlertItem; today: string; onOpen: MobileTodayProps['onOpenReport'] }) {
  const t = useT();
  const lang = useLang();
  const style = kindStyle(item.report.kind);
  const name = sayWords(style.names, lang);
  const when = reportDayLabel(item.report, today, lang, t);
  const { Icon } = style;
  const art = kindArt(item.report.kind);
  return (
    <li data-report-id={item.report.messageId} data-report-kind={item.report.kind} data-severity={item.severity}>
      <button type="button" className="mobile-today__attention-row" onClick={() => onOpen(item.report)} aria-label={[t('today.seeDetails'), item.headline, item.line].filter(Boolean).join('. ')}>
        <span className="mobile-today__alert-plate" data-has-art={art ? true : undefined} aria-hidden>{art ? <ArtIcon name={art} size={34} /> : <Icon width={20} height={20} strokeWidth={2} />}</span>
        <span className="mobile-today__row-copy">
          <strong>{item.headline}</strong>
          <span>{[name, when].filter(Boolean).join(' · ')}</span>
        </span>
        <ChevronRight size={16} className="mobile-today__chevron" aria-hidden />
      </button>
    </li>
  );
}

/** The help video beside the alerts: poster, length, play, title, and one dot per video it can show. */
function VideoCard({ guide, guides, index, onOpen, onPick }: { guide: GuideVideoListItem; guides: GuideVideoListItem[]; index: number; onOpen: () => void; onPick: (index: number) => void }) {
  const t = useT();
  return (
    <div className="mobile-today__video">
      <GuideFeature guide={guide} onOpen={onOpen} />
      {guides.length > 1 ? (
        <div className="mobile-today__dots" role="group" aria-label={t('help.title')}>
          {guides.map((video, i) => <button key={video.id} type="button" aria-label={`${i + 1} / ${guides.length}`} aria-current={i === Math.min(index, guides.length - 1)} onClick={() => onPick(i)} />)}
        </div>
      ) : null}
    </div>
  );
}

/** How much of a row a card takes: a ledger the whole row, a third, or half. */
type CellSize = 'wide' | 'third' | 'half';
interface CellBase { size: CellSize; span: 2 | 3 | 6; odd?: boolean }
interface TileCell extends CellBase { item: TileItem; kavach?: false }
type Cell = TileCell | (CellBase & { item?: undefined; kavach: true });

/** The cards that share a row three across, in the order they sit in it (Kavach is the middle one). */
const THIRD_ORDER = ['variation', 'kavach', 'water'] as const;

/**
 * Where each pump card goes, on a grid of six columns: one ledger (stock with two or more fuels), then
 * three small cards across (stock variation, Kavach, water checks), then two across (credit, fuel
 * order), then the sales ledger. Cards that are missing never leave a hole: a last row of two small
 * cards shares the row in halves, a last row of one takes the whole row, and a lone small card
 * pairs with the first half-size card when that leaves the rows even. Below 380 px the CSS goes two to
 * a row for every small card (`odd`: the last of an odd number takes the whole row).
 */
function tileLayout(overview: TileItem[], sales: TileItem | undefined, hasKavach: boolean): Cell[] {
  const wide: Cell[] = overview.filter(tileIsWide).map((item) => ({ item, size: 'wide', span: 6 }));
  const small = overview.filter((item) => !tileIsWide(item));
  const isThird = (id: string) => (THIRD_ORDER as readonly string[]).includes(id);
  const thirds: Cell[] = [
    ...small.filter((item) => isThird(item.slot.id)).map((item): Cell => ({ item, size: 'third', span: 2 })),
    ...(hasKavach ? [{ kavach: true, size: 'third', span: 2 } as Cell] : []),
  ].sort((a, b) => THIRD_ORDER.indexOf((a.kavach ? 'kavach' : a.item.slot.id) as (typeof THIRD_ORDER)[number]) - THIRD_ORDER.indexOf((b.kavach ? 'kavach' : b.item.slot.id) as (typeof THIRD_ORDER)[number]));
  const halves: Cell[] = small.filter((item) => !isThird(item.slot.id)).map((item) => ({ item, size: 'half', span: 3 }));

  const loneThird = thirds.length % 3 === 1;
  if (thirds.length % 3 === 2) thirds.slice(-2).forEach((cell) => { cell.span = 3; });
  if (loneThird) {
    const last = thirds[thirds.length - 1];
    // Beside the first half-size card when the half-size cards are an odd number, so no row is left short.
    last.span = halves.length % 2 === 1 ? 3 : 6;
  }
  if (halves.length % 2 === 1 && !(loneThird)) halves[halves.length - 1].span = 6;

  const all = [...thirds, ...halves];
  all.forEach((cell, i) => {
    if (all.length % 2 === 1 && i === all.length - 1) cell.odd = true;
  });
  return [...wide, ...all, ...(sales ? [{ item: sales, size: 'wide', span: 6 } as Cell] : [])];
}

const tileVisuals: Record<TileSlotId, { pic: IconArt; tone: string; art?: SceneSubject }> = {
  sales: { pic: 'daily-sales', tone: 'orchid' },
  stock: { pic: 'tank-stock', tone: 'amber' },
  variation: { pic: 'stock-variation', tone: 'mint' },
  dues: { pic: 'credit-dod', tone: 'orchid', art: 'pastel-credit' },
  water: { pic: 'water-checks', tone: 'aqua' },
  tanker: { pic: 'fuel-order', tone: 'mint', art: 'pastel-tanker' },
};

/** Cards whose own lines already say the day (the reading time, the due date, the delivery day). */
/** A fact this long (in letters) still fits a third of a row beside a foot. */
const SHORT_FACT = 16;

const DATED_SLOTS: ReadonlySet<TileSlotId> = new Set(['stock', 'dues', 'tanker', 'sales']);

/** A figure ("₹10,64,004.70", "15,553 L", "3 / 3") rather than words ("All fine", "Delivered"). */
export function isFigure(value: string): boolean {
  // A digit and at most a unit's letters ("L", "KL"). Counting letters, not runs of them: in
  // Kannada or Tamil a vowel sign sits between every two letters.
  return /\d/.test(value) && (value.match(/\p{L}/gu)?.length ?? 0) <= 2;
}

/**
 * The big value of a card. A figure stays on one line and takes the size its room allows
 * (mobileToday.css reads `--chars`). Words ("All fine", "Delivered", Tamil "டெலிவரி செய்யப்பட்டது")
 * wrap between words and are measured in place: the size steps down from 18 px to 13 px until no
 * word is wider than the card and the value takes at most two lines, whatever the script.
 */
function TileValue({ value }: { value: string }) {
  const figure = isFigure(value);
  const ref = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (figure || !el || !box) return;
    let width = -1;
    const fit = () => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      // One line if it fits at 15 px or more ("Sab theek"); otherwise two lines, down to 13 px.
      const fits = (size: number, lines: number) => {
        el.style.fontSize = `${size}px`;
        return el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().height <= size * 1.12 * lines + 2;
      };
      for (let size = 18; size >= 15; size -= 1) if (fits(size, 1)) return;
      for (let size = 18; size >= 13; size -= 1) if (fits(size, 2)) return;
    };
    fit();
    // Again once the script's own font has arrived: Tamil or Bengali letters are wider than the
    // stand-in font they were first measured in.
    const refit = () => {
      width = -1;
      fit();
    };
    document.fonts?.addEventListener('loadingdone', refit);
    void document.fonts?.ready.then(refit);
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    watch?.observe(box);
    return () => {
      watch?.disconnect();
      document.fonts?.removeEventListener('loadingdone', refit);
    };
  }, [value, figure]);
  return (
    <bdi ref={ref} data-tile-value={figure ? 'figure' : 'words'} style={figure ? ({ '--chars': letters(value) } as React.CSSProperties) : undefined}>
      {value}
    </bdi>
  );
}

/** How many letters a person sees: a Tamil or Hindi letter with its vowel sign counts once. */
function letters(text: string): number {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].length;
  return [...text].length;
}

/**
 * One pump card (mobileToday.css has its rules): who it is, the figure, at most two facts, and a
 * foot with the status chip (carrying its reason, `tile.flag`) or the day the figures are from.
 */
function OverviewTile({ item, cell, day, onOpen }: { item: TileItem; cell: TileCell; day?: string; onOpen: MobileTodayProps['onOpenReport'] }) {
  const t = useT();
  const lang = useLang();
  const { pic, tone, art } = tileVisuals[item.slot.id];
  const name = sayWords(kindStyle(item.kind).names, lang);
  const { tile } = item;
  const rows = tile.rows ?? [];
  const third = cell.size === 'third';
  const wide = cell.size === 'wide';
  const flagged = !!tile.status && tile.status !== 'info' && tile.status !== 'ok';
  const dayLabel = day && item.day !== day && !DATED_SLOTS.has(item.slot.id) ? reportDayLabel({ day: item.day, sentAt: item.report.sentAt }, day, lang, t, true) : '';
  const dayWord = lang === 'en' ? dayLabel.replace(/^(Today|Yesterday)$/, (w) => w.toLowerCase()) : dayLabel;
  // A third of a row holds one short fact, and the foot is the chip or the date, not both. A fact too
  // long for the width ("3 fuels within limit") gives way to the foot, which says the day.
  const allFacts = tileLines(tile).filter((fact) => fact !== tile.flag);
  const facts = third ? allFacts.slice(0, 1).filter((fact) => !(dayWord || flagged) || letters(fact) <= SHORT_FACT) : allFacts.slice(0, wide ? 3 : 2);
  const showChip = flagged;
  const showDay = !!dayWord && !(third && flagged);
  const fine = tile.status === 'ok';
  return (
    <li className="mobile-today__tile" data-tone={tone} data-wide={wide} data-size={cell.size} data-span={cell.span} data-odd={cell.odd || undefined} data-art={art ? 'true' : undefined} data-tile={item.slot.id} data-report-id={item.report.messageId} data-report-kind={item.kind}>
      <button type="button" onClick={() => onOpen(item.report)}>
        <TileBackdrop slot={item.slot.id} />
        {art ? <SceneArt subject={art} className="mobile-today__tile-art" sizes="64px" /> : null}
        <span className="mobile-today__tile-title"><ArtIcon name={kindArt(item.kind) ?? pic} size={26} /><span data-tile-name>{name}</span></span>
        {rows.length > 0 ? (
          <span className="mobile-today__tile-figures" style={{ '--cols': Math.min(rows.length, 3) } as React.CSSProperties}>
            {rows.map((row, index) => (
              <span key={index}><small>{row.label}</small><TileValue value={row.value} /></span>
            ))}
          </span>
        ) : (
          <span className="mobile-today__tile-main"><TileValue value={tile.value} />{fine ? <span className="mobile-today__ok" aria-hidden><Check size={12} strokeWidth={3.4} /></span> : null}</span>
        )}
        {facts.length > 0 ? <span className="mobile-today__tile-facts">{facts.map((fact) => <span key={fact}>{fact}</span>)}</span> : null}
        {showChip || showDay ? (
          <span className="mobile-today__tile-foot">
            {showChip ? <StatusBadge status={tile.status!} lang={lang} word={tile.flag} /> : null}
            {showDay ? <span className="mobile-today__tile-day" data-tile-day>{dayWord}</span> : null}
          </span>
        ) : null}
      </button>
    </li>
  );
}

/**
 * Kavach (owner's design, 14 Dec 2026): the shield and name, the clipboard picture in the top
 * corner, the percentage with the Late chip beside it, a bar that fills to it, and how many are left
 * today. Sized down to sit three to a row.
 */
function KavachOverview({ view, cell }: { view: KavachDealerView; cell: Cell }) {
  const t = useT();
  const lang = useLang();
  const today = todayOf(view);
  const pct = pctOf(view);
  const late = today.some((item) => item.late);
  const fill = pct === null ? 0 : Math.max(0, Math.min(100, pct));
  return (
    <li className="mobile-today__tile" data-tone="orchid" data-wide="false" data-size={cell.size} data-span={cell.span} data-odd={cell.odd || undefined} data-tile="kavach">
      <Link to="/kavach">
        <SceneArt subject="pastel-kavach" className="mobile-today__tile-art mobile-today__kavach-art" sizes="56px" />
        <span className="mobile-today__tile-title"><KavachMark size={22} /><span data-tile-name>{t('tabs.kavach')}</span></span>
        <span className="mobile-today__tile-main mobile-today__kavach-main">
          <TileValue value={pct === null ? '–' : `${pct}%`} />
          {late ? <StatusBadge status="problem" lang={lang} word={t('kavach.tag.late')} /> : null}
        </span>
        {pct !== null ? <span className="mobile-today__progress" aria-hidden><span style={{ width: `${fill}%` }} /></span> : null}
        <span className="mobile-today__tile-facts"><span>{today.length > 0 ? t('kavach.today.sub', { n: today.length }) : t('kavach.today.subClear')}</span></span>
      </Link>
    </li>
  );
}

const quickTones = ['peach', 'blue', 'lavender', 'sky', 'green', 'grey'] as const;

function Quick({ tone, icon: Icon, art, label, to, onClick }: { tone: (typeof quickTones)[number]; icon?: LucideIcon; art?: React.ReactNode; label: string; to?: string; onClick?: () => void }) {
  const inner = <>{art ?? (Icon ? <Icon size={24} strokeWidth={2} aria-hidden /> : null)}<span>{label}</span></>;
  return <li data-tone={tone}>{to ? <Link to={to}>{inner}</Link> : <button type="button" onClick={onClick}>{inner}</button>}</li>;
}

function TodaySkeleton() {
  const t = useT();
  return (
    <LoadingPart label={t('today.loading')} testId="today-skeleton">
      <TodayBodySkeleton />
    </LoadingPart>
  );
}
