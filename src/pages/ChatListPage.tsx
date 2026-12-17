import { useMobileExperience } from '@/lib/useMobileExperience';
import { ArrowLeft, MessageCircle, RefreshCw, Search, X } from 'lucide-react';
import { SceneArt } from '@/components/mobile/SceneArt';
import * as React from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';

import { AppBar, AppBarIconButton, type AppBarMenuItem } from '@/components/AppBar';
import { Button, EmptyState } from '@/components/ui';
import {
  conversationPreview,
  conversationTitle,
  filterConversations,
  formatListTime,
  hasGroupThread,
  unreadState,
  type ChatChip,
} from '@/features/chat/conversationLabel';
import { MobileInboxHeader, MobileRoomCard } from '@/features/chat/MobileChatInbox';
import { ChatAvatar } from '@/features/chat/ChatAvatar';
import { OutletChip } from '@/features/outlets/OutletChip';
import { OutletSheet } from '@/features/outlets/OutletSheet';
import { BatteryGuideCard } from '@/features/push/BatteryGuide';
import { PushNotice } from '@/features/push/PushNotice';
import { BillDueBanner } from '@/features/setup/BillDueBanner';
import { PausedNotice } from '@/features/setup/PausedNotice';
import { legacyThreadId } from '@/features/tabs/legacyLink';
import { useHideTabBar } from '@/features/tabs/tabBarVisibility';
import { useMyConversations } from '@/hooks/api/useMyConversations';
import { afterOverlayCloses } from '@/lib/afterOverlayCloses';
import { cn } from '@/lib/cn';
import { useLang, useT } from '@/lib/i18n';
import { dirFor } from '@/lib/textDir';
import { useIsRtlLang } from '@/lib/useTextDir';
import { markFirstScreen } from '@/lib/perfReport';
import { useBackToClose } from '@/lib/useBackToClose';
import { useAuthStore } from '@/store/auth';
import type { Lang } from '@/store/lang';
import type { Conversation } from '@dk/shared/types';
import { LoadingPart } from '@/components/skeleton/LoadingPart';
import { ChatListBodySkeleton, RowsSkeleton } from '@/components/skeleton/screens';

/**
 * The Chats tab: the dealer's chats, the way WhatsApp lists them (the app opens on
 * Today, `/`; ADR 0055).
 *
 * `/chat?c=<id>` is the form older notifications carry (the native shell turns a
 * push that names only a conversation into that link). It lands here, and goes
 * on into the thread — replacing the entry, so Back does not bounce through a
 * list the dealer never asked for.
 */
export function ChatListPage() {
  const [params] = useSearchParams();
  const legacy = legacyThreadId(params);
  if (legacy) {
    return <Navigate to={`/chat/${encodeURIComponent(legacy)}`} replace />;
  }
  return <ChatList />;
}

function ChatList() {
  const mobile = useMobileExperience();
  const t = useT();
  const lang = useLang();
  const navigate = useNavigate();
  const myId = useAuthStore((s) => s.user?.id);
  const q = useMyConversations();
  // Where the app opens inside the extension's panel (and on a link to /chat), this
  // list with its chats is the first real screen: the moment the speed report counts
  // "opening the app" up to (lib/perfReport). Once per page, so Today's mark wins
  // everywhere else.
  const listShown = !!q.data;
  React.useEffect(() => {
    if (listShown) markFirstScreen();
  }, [listShown]);

  const [searching, setSearching] = React.useState(false);
  // The search bar and the keyboard share the screen: the tab bar steps aside.
  useHideTabBar(searching);
  const [query, setQuery] = React.useState('');
  const [chip, setChip] = React.useState<ChatChip>('all');
  // ── one person, several pumps ── the chip's sheet
  const [outletsOpen, setOutletsOpen] = React.useState(false);
  const closeOutlets = React.useCallback(() => setOutletsOpen(false), []);

  const closeSearch = React.useCallback(() => {
    setSearching(false);
    setQuery('');
  }, []);
  // The phone's Back button leaves the search, not the app — this is a root screen
  // (a tab), so an ordinary Back from it would close the app with the keyboard up.
  useBackToClose(closeSearch, searching);

  const menu = React.useMemo<AppBarMenuItem[]>(
    () => [
      {
        key: 'settings',
        label: t('chatlist.settings'),
        onSelect: () => navigate('/settings'),
      },
    ],
    [t, navigate],
  );

  const openThread = (id: string) => {
    const go = () => navigate(`/chat/${encodeURIComponent(id)}`);
    if (!searching) {
      go();
      return;
    }
    // Leave the search first, then go — see `afterOverlayCloses`.
    closeSearch();
    afterOverlayCloses(go);
  };

  const bar = searching ? (
    <SearchBar query={query} onChange={setQuery} onClose={closeSearch} />
  ) : mobile ? (
    <MobileInboxHeader onSearch={() => setSearching(true)} />
  ) : (
    <>
      <AppBar
        variant="home"
        title={t('app.brand')}
        actions={
          <>
            <OutletChip onOpen={() => setOutletsOpen(true)} />
            <AppBarIconButton
              label={t('chatlist.search')}
              icon={<Search width={22} strokeWidth={2} />}
              onClick={() => setSearching(true)}
            />
          </>
        }
        menu={menu}
      />
      {outletsOpen ? <OutletSheet onClose={closeOutlets} /> : null}
    </>
  );

  // The server guarantees every dealer member at least one thread, so an empty
  // list can only mean the fetch never succeeded. Treat "couldn't load" as its
  // own state: rendering it as "No chats yet" tells the user their chats are
  // gone and leaves them with nothing to tap. `isLoading` alone is not enough —
  // it is false while the query is PAUSED (offline) or disabled, both of which
  // would otherwise fall through to the empty state.
  //
  // The bar above stays on every one of these states: Settings (and with it
  // Log out) must still be reachable when the list could not be loaded.
  //
  // ONLY WHEN THERE IS NOTHING TO SHOW. A background refetch that fails keeps
  // `isError` true with the chats still in hand; on a flaky 2G link that is every
  // Back from a thread (the list remounts and refetches once its 30 seconds are
  // up), and it hid chats already on the phone behind "Try again".
  const failed =
    !q.data && (q.isError || (q.status === 'pending' && q.fetchStatus === 'paused'));

  if (failed) {
    return (
      <>
        {bar}
        <div className="flex flex-1 items-center justify-center px-4">
          <EmptyState
            icon={mobile ? <SceneArt subject="help-team" className="h-28 w-auto object-contain" /> : <MessageCircle width={28} strokeWidth={1.5} />}
            bare={mobile}
            title={t('chat.listErrorTitle')}
            description={t('chat.listErrorDesc')}
            cta={
              <Button
                onClick={() => void q.refetch()}
                loading={q.isFetching}
                leftIcon={<RefreshCw width={16} strokeWidth={1.75} />}
              >
                {t('chat.retry')}
              </Button>
            }
          />
        </div>
      </>
    );
  }

  if (q.status === 'pending') {
    return (
      <>
        {bar}
        {mobile ? (
          <div className="mobile-inbox">
            <LoadingPart label={t('common.loadingShort')}><ChatListBodySkeleton /></LoadingPart>
          </div>
        ) : (
          <LoadingPart label={t('common.loadingShort')} className="px-4 py-3">
            <RowsSkeleton count={4} artShape="circle" />
          </LoadingPart>
        )}
      </>
    );
  }

  const convos = q.data ?? [];

  if (convos.length === 0) {
    return (
      <>
        {bar}
        <div className="flex flex-1 items-center justify-center px-4">
          <EmptyState
            icon={mobile ? <SceneArt subject="help-team" className="h-28 w-auto object-contain" /> : <MessageCircle width={28} strokeWidth={1.5} />}
            bare={mobile}
            title={t('chat.noConversations')}
            description={t('chat.noConversationsDesc')}
          />
        </div>
      </>
    );
  }

  // There is no auto-forward into the thread, even for a member with exactly one
  // (the manager, and an owner at a pump with no manager): WhatsApp always opens
  // on its list, and a screen that skipped it would have nowhere to hang the
  // search and the ⋮ menu that Settings is reached from.
  const showGroups = hasGroupThread(convos);
  // A chip that is no longer on offer (the group thread went away on a refetch)
  // must not leave the list filtered by something the dealer cannot see or undo.
  const activeChip: ChatChip = chip === 'groups' && !showGroups ? 'all' : chip;
  const rows = filterConversations(convos, { chip: activeChip, query, myId, t });

  return (
    <>
      {bar}
      <div className={mobile ? "mobile-inbox" : "flex flex-1 flex-col bg-wa-bar"}>
        {/* The owner's bill and the days left, while one is open (nothing for a manager). */}
        <PausedNotice />
        <BillDueBanner />
        {/* Nothing here unless the phone has never been asked about
            notifications, or has said no — and then one quiet line, not a wall. */}
        <PushNotice />
        {/* Xiaomi, Oppo, Vivo, Realme, OnePlus, Samsung: once, the battery-saver steps. */}
        <BatteryGuideCard />
        <FilterChips
          active={activeChip}
          showGroups={showGroups}
          onChange={setChip}
        />
        {rows.length === 0 ? (
          <p className="px-8 py-12 text-center text-meta text-wa-meta">
            {query.trim() ? t('chatlist.noMatch') : t('chatlist.noUnread')}
          </p>
        ) : (
          <ul className={mobile ? "mobile-inbox__rooms" : "flex-1"}>
            {rows.map((c) => mobile ? <MobileRoomCard key={c.id} conv={c} myId={myId} onOpen={openThread} /> : (
              <ChatRow
                key={c.id}
                conv={c}
                myId={myId}
                lang={lang}
                onOpen={openThread}
              />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/**
 * The bar while searching: ← to leave, a field, a ✕ to wipe what was typed.
 * Laid out exactly like `AppBar` (same height, same sticky wrapper, the ask
 * strip still hanging underneath) so nothing jumps when it takes the bar's place.
 */
function SearchBar({
  query,
  onChange,
  onClose,
}: {
  query: string;
  onChange: (next: string) => void;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <div data-top-bar className="sticky top-[var(--sat)] z-30 shrink-0">
      <div className="border-b border-wa-divider bg-wa-bar">
        <div className="mx-auto flex h-14 w-full max-w-md items-center gap-1 ps-1 pe-1 md:max-w-2xl lg:max-w-3xl">
          <AppBarIconButton
            label={t('common.back')}
            icon={<ArrowLeft width={24} strokeWidth={2} className="rtl:-scale-x-100" />}
            onClick={onClose}
          />
          <input
            type="text"
            role="searchbox"
            value={query}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              // Enter puts the keyboard away and keeps the results, as WhatsApp does.
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            placeholder={t('chatlist.searchPlaceholder')}
            aria-label={t('chatlist.search')}
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
            className="min-w-0 flex-1 bg-transparent text-body text-wa-bar-text outline-none placeholder:text-wa-meta"
          />
          {query ? (
            <AppBarIconButton
              label={t('chatlist.clearSearch')}
              icon={<X width={22} strokeWidth={2} />}
              onClick={() => onChange('')}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** All · Unread · Groups — rounded pills; the one in use is the light-green one. */
function FilterChips({
  active,
  showGroups,
  onChange,
}: {
  active: ChatChip;
  showGroups: boolean;
  onChange: (chip: ChatChip) => void;
}) {
  const t = useT();
  const chips: { id: ChatChip; label: string }[] = [
    { id: 'all', label: t('chatlist.filterAll') },
    { id: 'unread', label: t('chatlist.filterUnread') },
    ...(showGroups ? [{ id: 'groups' as const, label: t('chatlist.filterGroups') }] : []),
  ];
  return (
    <div
      role="group"
      aria-label={t('chatlist.filters')}
      // Wraps rather than scrolls: a longer word (Tamil "Groups") would otherwise sit cut off at the edge.
      className="flex shrink-0 flex-wrap gap-2 px-3 py-2"
    >
      {chips.map((c) => {
        const on = c.id === active;
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(c.id)}
            className={cn(
              'h-8 shrink-0 rounded-full border px-3.5 text-meta font-medium',
              on
                ? 'border-transparent bg-wa-out text-wa-accent-strong'
                : 'border-wa-divider bg-wa-bar text-wa-meta active:bg-wa-row-active',
            )}
          >
            {c.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * One chat, 72px high. The divider starts after the avatar, so it is drawn on
 * the text column and not on the row.
 */
function ChatRow({
  conv,
  myId,
  lang,
  onOpen,
}: {
  conv: Conversation;
  myId: string | undefined;
  lang: Lang;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const rtl = useIsRtlLang();
  const listTime = formatListTime(conv.lastMessageAt, lang, t);
  const preview = conversationPreview(conv, myId, t);
  const { unread, count } = unreadState(conv, myId);
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(conv.id)}
        className="flex h-[72px] w-full items-center ps-4 text-start active:bg-wa-row-active"
      >
        {/* The owners' chat and the manager chat each have their own coloured picture. */}
        <ChatAvatar kind={conv.kind} size={48} />
        <span className="ms-3 flex h-full min-w-0 flex-1 flex-col justify-center border-b border-wa-divider pe-4">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-body font-medium text-wa-bar-text">
              {conversationTitle(conv, t)}
            </span>
            <span
              // Its own direction: "6:45 pm" in an Urdu row must not read "pm 6:45".
              dir={dirFor(rtl, listTime)}
              className={cn(
                'shrink-0 text-meta',
                unread ? 'font-medium text-wa-badge' : 'text-wa-meta',
              )}
            >
              {listTime}
            </span>
          </span>
          <span className="mt-0.5 flex items-center justify-between gap-2">
            {/* One line whatever lands here. From v2 the first line composes its
                own prose — up to 280 characters of Hindi, about 35% longer than
                English — and two lines for one thread would push the rest of the
                list off a 360px screen. */}
            <span dir={dirFor(rtl, preview)} className="truncate text-meta text-wa-meta">
              {preview}
            </span>
            {unread ? <UnreadPill count={count} /> : null}
          </span>
        </span>
      </button>
    </li>
  );
}

/** The green count. With no number known (an older server), a bare dot. */
function UnreadPill({ count }: { count: number | null }) {
  const t = useT();
  if (count === null) {
    return (
      <span
        role="img"
        aria-label={t('chatlist.filterUnread')}
        className="h-3 w-3 shrink-0 rounded-full bg-wa-badge"
      />
    );
  }
  return (
    <span
      role="img"
      aria-label={t('chatlist.unreadCount', { n: count })}
      className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-wa-badge px-1.5 text-meta font-medium leading-none text-white"
    >
      {count > 999 ? '999+' : count}
    </span>
  );
}
