import type { ReactNode } from 'react';

import { Bone, BoneCard, BoneCircle, BoneLines } from './Bone';
import type { SkeletonScreen } from './screenFor';

/*
 * The loading screens: each one the shape of the screen it stands in for, measured from
 * the real screen on a 390 px phone, so nothing jumps when the real one is drawn.
 *
 * Two kinds of export:
 *   - whole screens (`TodaySkeleton`, `ChatsSkeleton`, ...), drawn while a screen's code is
 *     on its way: when the app opens, and by the build into index.html;
 *   - bodies (`TodayBodySkeleton`, `ReportCardsSkeleton`, ...), drawn by a screen whose
 *     header is already up while its answer from our servers is on its way.
 *
 * Pure React and relative imports only: see Bone.tsx.
 */

// ── Shared pieces ──────────────────────────────────────────────────────────────

/** A section heading, with room for a "more" link on the right. */
export function SectionTitleBone({ w = 110, more = false }: { w?: number; more?: boolean }) {
  return (
    <div className="sk-section-title">
      <Bone w={w} h={15} r={8} />
      {more ? <Bone w={46} h={12} r={6} /> : null}
    </div>
  );
}

/**
 * The row card used across the app: a picture on the left, a title and a line under it,
 * and a chevron. `art` is the picture's shape; `lines` the widths of the words.
 */
export function RowCardBone({
  art = 42,
  artShape = 'tile',
  lines = ['58%', '82%'],
  height,
  chevron = true,
  className,
}: {
  art?: number | { w: number; h: number };
  artShape?: 'tile' | 'circle' | 'none';
  lines?: (number | string)[];
  height?: number;
  chevron?: boolean;
  className?: string;
}) {
  const size = typeof art === 'number' ? { w: art, h: art } : art;
  return (
    <BoneCard className={className ? `sk-row ${className}` : 'sk-row'} style={height ? { minHeight: height } : undefined}>
      {artShape === 'none' ? null : artShape === 'circle' ? (
        <BoneCircle size={size.w} />
      ) : (
        <Bone w={size.w} h={size.h} r={Math.round(Math.min(size.w, size.h) * 0.3)} />
      )}
      <span className="sk-row__copy">
        <Bone w={lines[0]} h={14} r={7} />
        {lines.slice(1).map((w, i) => (
          <Bone key={i} w={w} h={11} r={6} />
        ))}
      </span>
      {chevron ? <Bone w={8} h={14} r={3} className="sk-row__chevron" /> : null}
    </BoneCard>
  );
}

/** A screen's big title block: heading, a line or two under it, and the picture on the right. */
function HeroBones({ title = '46%', lines = ['58%', '40%'], art = { w: 150, h: 104 }, top }: {
  title?: string;
  lines?: string[];
  art?: { w: number; h: number } | null;
  top?: ReactNode;
}) {
  return (
    <header className="sk-hero">
      {top}
      <div className="sk-hero__main">
        <span className="sk-hero__copy">
          <Bone w={title} h={30} r={10} />
          <BoneLines widths={lines} h={11} gap={7} />
        </span>
        {art ? <Bone w={art.w} h={art.h} r={22} className="sk-hero__art" /> : null}
      </div>
    </header>
  );
}

/** The top row of the four main screens: the Dealer Kavach mark and name, buttons on the right. */
function BrandRow({ buttons = 1 }: { buttons?: number }) {
  return (
    <div className="sk-brand-row">
      <BoneCircle size={30} />
      <Bone w={98} h={13} r={7} />
      <span className="sk-brand-row__tools">
        {Array.from({ length: buttons }, (_, i) => (
          <BoneCircle key={i} size={40} />
        ))}
      </span>
    </div>
  );
}

/** The back arrow of every inner page. */
function BackBone() {
  return <Bone w={30} h={30} r={10} className="sk-back" />;
}

/** The bottom bar's stand-in, drawn only before the app's frame has arrived. */
export function TabBarBones({ tabs = 4, active = 0 }: { tabs?: number; active?: number }) {
  return (
    <div className="sk-tabbar">
      <div className="sk-tabbar__pill">
        {Array.from({ length: tabs }, (_, i) => (
          <span key={i} className="sk-tabbar__tab" data-on={i === active || undefined}>
            <Bone w={38} h={38} r={12} />
            <Bone w={34} h={8} r={4} />
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Today ──────────────────────────────────────────────────────────────────────

/** Today below its greeting: the day card, your work, needs a look, your pump today. */
export function TodayBodySkeleton() {
  return (
    <div className="sk-stack sk-today-body">
      <div className="sk-card sk-today-scene">
        <Bone w={37} h={37} r={13} />
        <BoneLines widths={[118, 92, 80]} h={12} gap={9} />
        <Bone w="48%" h={92} r={16} className="sk-today-scene__art" />
      </div>
      <section className="sk-stack sk-stack--tight">
        <SectionTitleBone w={96} more />
        <BoneCard className="sk-row sk-today-task">
          <Bone w={42} h={42} r={13} />
          <span className="sk-row__copy">
            <Bone w="70%" h={13} r={7} />
            <Bone w="56%" h={22} r={8} />
          </span>
          <Bone w={128} h={42} r={13} />
        </BoneCard>
      </section>
      <section className="sk-stack sk-stack--tight">
        <SectionTitleBone w={112} more />
        <div className="sk-today-attention">
          <BoneCard className="sk-today-alerts">
            {[0, 1, 2].map((i) => (
              <span key={i} className="sk-today-alert">
                <Bone w={40} h={40} r={13} />
                <BoneLines widths={['86%', '58%']} h={11} gap={7} />
              </span>
            ))}
          </BoneCard>
          <BoneCard className="sk-today-video">
            <Bone w="100%" h={150} r={13} />
            <span className="sk-today-video__dots">
              <BoneCircle size={7} />
              <BoneCircle size={7} />
            </span>
          </BoneCard>
        </div>
      </section>
      <section className="sk-stack sk-stack--tight">
        <SectionTitleBone w={120} />
        <BoneCard className="sk-today-tank">
          <BoneLines widths={[92, '62%']} h={12} gap={14} />
          <span className="sk-today-tank__figures">
            <Bone w={96} h={26} r={9} />
            <Bone w={84} h={26} r={9} />
          </span>
          <BoneLines widths={['54%', '38%']} h={10} gap={7} />
        </BoneCard>
        <div className="sk-today-tiles">
          {[0, 1, 2].map((i) => (
            <BoneCard key={i} className="sk-today-tile">
              <Bone w={34} h={34} r={11} />
              <BoneLines widths={['78%', '52%']} h={11} gap={10} />
            </BoneCard>
          ))}
        </div>
      </section>
    </div>
  );
}

export function TodaySkeleton() {
  return (
    <div className="sk-page sk-page--today">
      <header className="sk-today-header">
        <BrandRow buttons={0} />
        <BoneCircle size={37} className="sk-today-header__avatar" />
        <span className="sk-today-greeting">
          <Bone w="64%" h={24} r={9} />
          <Bone w="40%" h={13} r={7} />
        </span>
      </header>
      <TodayBodySkeleton />
    </div>
  );
}

// ── Chats ──────────────────────────────────────────────────────────────────────

/** The chat rooms: the owners' chat and the managers' chat, each with its last message. */
export function ChatRoomsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="sk-stack sk-rooms">
      {Array.from({ length: count }, (_, i) => (
        <BoneCard key={i} className="sk-room">
          <span className="sk-room__head">
            <BoneCircle size={40} />
            <BoneLines widths={['46%', '64%']} h={12} gap={8} />
          </span>
          <span className="sk-room__preview">
            <Bone w="58%" h={11} r={6} />
            <Bone w={42} h={10} r={5} />
          </span>
        </BoneCard>
      ))}
    </div>
  );
}

/** The chat list under its title: the filter chips and the rooms. */
export function ChatListBodySkeleton() {
  return (
    <div className="sk-stack sk-chatlist">
      <div className="sk-chips">
        <Bone w={46} h={32} r={16} />
        <Bone w={78} h={32} r={16} />
        <Bone w={78} h={32} r={16} />
      </div>
      <ChatRoomsSkeleton />
    </div>
  );
}

export function ChatsSkeleton() {
  return (
    <div className="sk-page sk-page--chats">
      <HeroBones top={<BrandRow buttons={2} />} title="34%" lines={['52%']} art={{ w: 150, h: 92 }} />
      <ChatListBodySkeleton />
    </div>
  );
}

// ── Reports ────────────────────────────────────────────────────────────────────

/** One day's reports: a heading and the report cards under it. */
export function ReportCardsSkeleton({ count = 4, heading = true }: { count?: number; heading?: boolean }) {
  return (
    <section className="sk-stack sk-stack--tight">
      {heading ? <Bone w={64} h={13} r={7} /> : null}
      {Array.from({ length: count }, (_, i) => (
        <RowCardBone key={i} art={{ w: 82, h: 72 }} lines={['52%', '30%', '74%']} height={90} className="sk-report" />
      ))}
    </section>
  );
}

export function ReportsSkeleton() {
  return (
    <div className="sk-page sk-page--reports">
      <HeroBones
        title="40%"
        lines={['54%']}
        art={{ w: 170, h: 112 }}
        top={
          <div className="sk-hero__actions">
            <Bone w={108} h={44} r={12} />
            <Bone w={140} h={44} r={12} />
          </div>
        }
      />
      <section className="sk-stack sk-stack--tight sk-pad">
        <Bone w={124} h={18} r={9} />
        <div className="sk-families">
          {Array.from({ length: 6 }, (_, i) => (
            <BoneCard key={i} className="sk-family">
              <Bone w={40} h={38} r={10} />
              <Bone w={36} h={8} r={4} />
            </BoneCard>
          ))}
        </div>
      </section>
      <section className="sk-stack sk-stack--tight sk-pad">
        <Bone w={144} h={18} r={9} />
        <ReportCardsSkeleton count={4} />
      </section>
    </div>
  );
}

// ── Kavach ─────────────────────────────────────────────────────────────────────

/** Kavach under its title: the progress card, the three-way switch and the tasks. */
export function KavachBodySkeleton() {
  return (
    <div className="sk-stack sk-kavach-body">
      <BoneCard className="sk-row sk-kavach-progress">
        <BoneCircle size={50} />
        <span className="sk-row__copy">
          <Bone w="52%" h={14} r={7} />
          <Bone w="40%" h={11} r={6} />
        </span>
      </BoneCard>
      <div className="sk-switch">
        <Bone h={42} r={13} className="sk-switch__on" />
        <Bone w="62%" h={12} r={6} />
        <Bone w="54%" h={12} r={6} />
      </div>
      <section className="sk-stack sk-stack--tight">
        <Bone w={96} h={18} r={9} />
        {[0, 1, 2].map((i) => (
          <BoneCard key={i} className="sk-kavach-task">
            <span className="sk-kavach-task__top">
              <Bone w={36} h={36} r={10} />
              <span className="sk-row__copy">
                <Bone w="70%" h={14} r={7} />
                <Bone w="46%" h={11} r={6} />
                <Bone w={68} h={24} r={8} />
              </span>
            </span>
            {i < 2 ? <Bone w="100%" h={46} r={23} /> : null}
          </BoneCard>
        ))}
      </section>
    </div>
  );
}

export function KavachSkeleton() {
  return (
    <div className="sk-page sk-page--kavach">
      <HeroBones top={<BrandRow buttons={1} />} title="40%" lines={['46%', '34%']} art={{ w: 112, h: 100 }} />
      <KavachBodySkeleton />
    </div>
  );
}

// ── A chat ─────────────────────────────────────────────────────────────────────

/** Messages: ours on the left, the dealer's own on the right, with a day chip on top. */
export function ThreadBubblesSkeleton() {
  return (
    <div className="sk-thread">
      <Bone w={84} h={28} r={14} className="sk-thread__day" />
      <span className="sk-bubble">
        <BoneCircle size={26} />
        <BoneCard className="sk-bubble__body">
          <Bone w="100%" h={82} r={12} />
          <BoneLines widths={['92%', '64%']} h={12} gap={8} />
          <span className="sk-bubble__buttons">
            <Bone w="48%" h={40} r={12} />
            <Bone w="48%" h={40} r={12} />
          </span>
        </BoneCard>
      </span>
      <span className="sk-bubble">
        <BoneCircle size={26} />
        <BoneCard className="sk-bubble__body sk-bubble__body--short">
          <BoneLines widths={['88%', '52%']} h={12} gap={8} />
        </BoneCard>
      </span>
      <span className="sk-bubble sk-bubble--out">
        <span className="sk-bubble__body sk-bubble__body--out">
          <BoneLines widths={['100%', '62%']} h={12} gap={8} />
        </span>
      </span>
      <span className="sk-bubble">
        <BoneCircle size={26} />
        <BoneCard className="sk-bubble__body sk-bubble__body--short">
          <BoneLines widths={['76%']} h={12} gap={8} />
        </BoneCard>
      </span>
    </div>
  );
}

export function ThreadSkeleton() {
  return (
    <div className="sk-page sk-page--thread">
      <header className="sk-thread-bar">
        <Bone w={22} h={22} r={6} />
        <BoneCircle size={40} />
        <BoneLines widths={[118, 74]} h={12} gap={8} />
      </header>
      <ThreadBubblesSkeleton />
      <footer className="sk-composer">
        <Bone w="100%" h={46} r={23} />
        <BoneCircle size={46} />
      </footer>
    </div>
  );
}

// ── Settings and the inner pages ───────────────────────────────────────────────

/** Rows of the inner pages and Settings: a picture, a title, a line under it. */
export function RowsSkeleton({ count = 4, art = 42, artShape = 'tile', lines, chevron = true }: {
  count?: number;
  art?: number | { w: number; h: number };
  artShape?: 'tile' | 'circle' | 'none';
  lines?: (number | string)[];
  chevron?: boolean;
}) {
  return (
    <div className="sk-stack sk-stack--rows">
      {Array.from({ length: count }, (_, i) => (
        <RowCardBone key={i} art={art} artShape={artShape} chevron={chevron} lines={lines ?? (i % 2 ? ['44%', '70%'] : ['56%', '62%'])} />
      ))}
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="sk-page sk-page--settings">
      <HeroBones top={<BackBone />} title="44%" lines={['54%', '40%']} art={{ w: 140, h: 108 }} />
      <div className="sk-stack sk-pad sk-settings">
        <RowsSkeleton count={4} />
        <Bone w={118} h={14} r={7} />
        <RowsSkeleton count={4} />
      </div>
    </div>
  );
}

/** An inner page (Help videos, Your services, IDs & passwords, ...): back, title, rows. */
export function PageSkeleton({ back = true }: { back?: boolean }) {
  return (
    <div className="sk-page sk-page--feature">
      <HeroBones top={back ? <BackBone /> : undefined} title="50%" lines={['62%', '44%']} art={{ w: 112, h: 104 }} />
      <div className="sk-pad">
        <RowsSkeleton count={4} />
      </div>
    </div>
  );
}

// ── Smaller parts ──────────────────────────────────────────────────────────────

/** A grid of square pictures (a chat's photos and files). */
export function MediaGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="sk-media">
      {Array.from({ length: count }, (_, i) => (
        <Bone key={i} className="sk-media__tile" r={4} />
      ))}
    </div>
  );
}

/** Help videos: one big video card and smaller ones under it. */
export function VideoCardsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="sk-stack">
      <BoneCard className="sk-video-card">
        <Bone w="100%" h={190} r={14} />
        <BoneLines widths={['64%', '96%', '88%', '40%']} h={11} gap={8} />
      </BoneCard>
      {Array.from({ length: count }, (_, i) => (
        <BoneCard key={i} className="sk-video-row">
          <Bone w={104} h={86} r={12} />
          <BoneLines widths={['70%', '96%', '84%', '50%']} h={10} gap={8} className="sk-row__copy" />
        </BoneCard>
      ))}
    </div>
  );
}

/** A tall card of facts: a heading, a figure, and label/value lines (a bill, a payment, autopay). */
export function FactCardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <BoneCard className="sk-fact-card">
      <span className="sk-fact-card__head">
        <Bone w={44} h={44} r={14} />
        <BoneLines widths={['52%', '34%']} h={12} gap={8} className="sk-row__copy" />
      </span>
      <Bone w="42%" h={26} r={9} />
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="sk-fact-card__line">
          <Bone w="32%" h={11} r={6} />
          <Bone w="28%" h={11} r={6} />
        </span>
      ))}
    </BoneCard>
  );
}

/** Lines of words in a sheet or a card, while its details come. */
export function DetailLinesSkeleton({ lines = ['92%', '78%', '86%', '54%'] }: { lines?: string[] }) {
  return <BoneLines widths={lines} h={12} gap={10} className="sk-detail" />;
}

// ── Sign in ────────────────────────────────────────────────────────────────────

export function LoginSkeleton() {
  return (
    <div className="sk-page sk-page--login">
      <span className="sk-login__brand">
        <BoneCircle size={30} />
        <Bone w={104} h={14} r={7} />
      </span>
      <Bone w="52%" h={30} r={10} />
      <BoneCard className="sk-login__card">
        {[0, 1].map((i) => (
          <span key={i} className="sk-login__field">
            <Bone w={96} h={13} r={7} />
            <Bone w="100%" h={44} r={12} />
          </span>
        ))}
        <Bone w="100%" h={48} r={12} />
      </BoneCard>
      <Bone w="100%" h={48} r={12} />
      <Bone w="100%" h={48} r={12} />
    </div>
  );
}

// ── One screen, chosen by the address ──────────────────────────────────────────

const SCREENS: Record<SkeletonScreen, () => ReactNode> = {
  today: TodaySkeleton,
  chats: ChatsSkeleton,
  reports: ReportsSkeleton,
  kavach: KavachSkeleton,
  thread: ThreadSkeleton,
  settings: SettingsSkeleton,
  page: () => <PageSkeleton />,
  plain: () => <PageSkeleton back={false} />,
  login: LoginSkeleton,
};

/**
 * A whole loading screen. `frame` draws it inside the same outer boxes as the app's
 * frame, with the bottom bar's stand-in where the screen has one: that is what the app
 * shows before its frame's code is in (and what index.html carries).
 */
export function ScreenSkeleton({ screen, frame = false, tabs = 4, label }: {
  screen: SkeletonScreen;
  frame?: boolean;
  tabs?: number;
  label: string;
}) {
  const Screen = SCREENS[screen];
  const body = (
    <div className="sk-screen" data-screen={screen} role="status" aria-busy="true" aria-label={label}>
      <div aria-hidden="true" className="sk-screen__inner">
        <Screen />
      </div>
    </div>
  );
  if (!frame) return body;
  const active = (['today', 'chats', 'reports', 'kavach'] as const).indexOf(screen as 'today');
  return (
    <div className="sk-frame" data-screen={screen}>
      <main className="sk-frame__main">{body}</main>
      {active >= 0 ? <TabBarBones tabs={tabs} active={Math.min(active, tabs - 1)} /> : null}
    </div>
  );
}
