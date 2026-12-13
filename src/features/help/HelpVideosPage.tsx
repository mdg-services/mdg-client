import { useMobileExperience } from '@/lib/useMobileExperience';
import { MessageCircle, PlayCircle, VideoOff } from 'lucide-react';
import * as React from 'react';

import { MobileFeaturePage } from '@/components/mobile/MobileFeature';
import { SubPageBar } from '@/components/SubPage';
import { Button } from '@/components/ui';
import { useOwnerAutopay } from '@/features/autopay/api';
import { AutopayCard } from '@/features/autopay/AutopayCard';
import { AutopayHelpRow } from '@/features/autopay/AutopayHelpRow';
import { useOpenMyChat } from '@/features/chat/useOpenMyChat';
import { useLang, useT } from '@/lib/i18n';
import type { Lang } from '@/store/lang';
import type { GuideVideoListItem } from '@dk/shared/types';

import { GuideVideoSheet } from './GuideVideoSheet';
import { guidePoster, durationLabel, playableVideos, videoSummary, videoTitle } from './helpView';
import { GuideLibraryIntro, GuideSupport, MobileGuideCards } from './MobileGuideLibrary';
import { NarrationLine } from './NarrationLine';
import { useGuideVideos } from './useGuideVideos';
import { LoadingPart } from '@/components/skeleton/LoadingPart';
import { RowsSkeleton, VideoCardsSkeleton } from '@/components/skeleton/screens';

/**
 * Settings → Help videos: MDG's short videos, played right here.
 *
 * This replaced a link that left the app for a separate video website. The list
 * comes from the server (`GET /v1/me/guide-videos`), so a video MDG adds shows up
 * here with no new version of the app; tapping one opens the in-app player.
 *
 * Nothing here points at a way to pay: the server never sends the "paying your
 * bill" video to the app, and this screen adds no link of its own. Under the list
 * is the other way to get help: ask in the chat.
 *
 * The words of each video (title and summary) are in the reader's language, as far as the library
 * has them, and a small line under each says which voice is in it: the reader's own language
 * when the video has that cut ("In বাংলা"), else Hindi ("Narrated in Hindi", ADR 0062). The
 * player asks for the video and the server answers with the reader's own cut when it has one.
 *
 * At the very top, for the owner and only while there is an autopay to show (or
 * its status would not load: then the row says so and still opens the Autopay
 * screen, which has its own Try again), is the Autopay row (ADR 0022 §13): where
 * autopay is seen and stopped from inside the app. The videos never wait on it,
 * and it never says how to turn it on.
 *
 * The bar is on every state, including a failed load, so there is always a way out.
 */
export function HelpVideosPage() {
  const mobile = useMobileExperience();
  const t = useT();
  const lang = useLang();
  const q = useGuideVideos();
  // After the videos' own query, so the list is the first thing asked for.
  const { autopay, failed: autopayFailed } = useOwnerAutopay();
  const openChat = useOpenMyChat();
  const [playing, setPlaying] = React.useState<GuideVideoListItem | null>(null);
  const closePlayer = React.useCallback(() => setPlaying(null), []);

  const videos = playableVideos(q.data);
  // An error, OR a request paused because the phone is offline: `isLoading` alone is
  // false for both, and a spinner waiting on a network that is not there never ends.
  const failed = !q.data && (q.isError || (q.status === 'pending' && q.fetchStatus === 'paused'));

  const player = playing ? <GuideVideoSheet id={playing.id} title={videoTitle(playing, lang)} poster={guidePoster(playing)} description={videoSummary(playing, lang)} onClose={closePlayer} /> : null;
  if (mobile) return (
    <MobileFeaturePage>
      <GuideLibraryIntro />
      {autopay || autopayFailed ? <AutopayCard autopay={autopay} /> : null}
      {q.data ? (
        videos.length ? <MobileGuideCards videos={videos} onPlay={setPlaying} /> : <Notice title={t('help.emptyTitle')} description={t('help.emptyDesc')} />
      ) : failed ? (
        <Notice title={t('help.loadFailed')} description={t('help.loadFailedDesc')} action={
          <Button variant="secondary" onClick={() => void q.refetch()}>{t('common.retry')}</Button>
        } />
      ) : <LoadingPart><VideoCardsSkeleton /></LoadingPart>}
      <GuideSupport onOpen={openChat} />
      {player}
    </MobileFeaturePage>
  );
  return (
    <>
      <SubPageBar title={t('help.title')} />
      <div className="flex flex-1 flex-col bg-wa-bar pb-6">
        {/* The owner's autopay, when there is one. Above everything and
            independent of it: the videos never wait on this row. */}
        {autopay || autopayFailed ? <AutopayHelpRow autopay={autopay} /> : null}
        {q.data ? (
          videos.length > 0 ? (
            <>
              <p className="px-5 pb-1 pt-4 text-meta text-wa-meta">{t('help.intro')}</p>
              <ul data-testid="help-videos">
                {videos.map((v) => (
                  <li key={v.id}>
                    <VideoRow video={v} lang={lang} onPlay={() => setPlaying(v)} />
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <Notice title={t('help.emptyTitle')} description={t('help.emptyDesc')} />
          )
        ) : failed ? (
          <Notice
            title={t('help.loadFailed')}
            description={t('help.loadFailedDesc')}
            action={
              <Button variant="secondary" onClick={() => void q.refetch()}>
                {t('common.retry')}
              </Button>
            }
          />
        ) : (
          <LoadingPart className="px-4 py-4">
            <RowsSkeleton count={4} art={{ w: 112, h: 63 }} />
          </LoadingPart>
        )}

        <ul className="mt-2 border-t border-wa-divider">
          <li>
            <button
              type="button"
              onClick={openChat}
              className="flex min-h-[64px] w-full items-center gap-5 px-5 py-2.5 text-start active:bg-wa-row-active"
            >
              <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center text-wa-bar-icon">
                <MessageCircle width={24} height={24} strokeWidth={1.75} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body text-wa-bar-text">
                  {t('help.askInChat')}
                </span>
                <span className="block truncate text-meta text-wa-meta">
                  {t('help.askInChatDesc')}
                </span>
              </span>
            </button>
          </li>
        </ul>
      </div>

      {player}
    </>
  );
}

/** One video: a play mark, its title, one line on what it shows, and how long it is. */
function VideoRow({
  video,
  lang,
  onPlay,
}: {
  video: GuideVideoListItem;
  lang: Lang;
  onPlay: () => void;
}) {
  const t = useT();
  const title = videoTitle(video, lang);
  const summary = videoSummary(video, lang);
  const length = durationLabel(video.durationMs);
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={t('help.play', { title })}
      className="flex min-h-[72px] w-full items-center gap-4 border-b border-wa-divider px-5 py-3 text-start active:bg-wa-row-active"
    >
      <span
        aria-hidden
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-wa-accent/10 text-wa-accent"
      >
        <PlayCircle width={28} height={28} strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body leading-snug text-wa-bar-text">{title}</span>
        {summary ? (
          <span className="line-clamp-2 text-meta leading-snug text-wa-meta">{summary}</span>
        ) : null}
        {/* Which voice is in it: the reader's own language when the video has that cut, else Hindi. */}
        <NarrationLine langs={video.langs} lang={lang} />
      </span>
      {length ? (
        <span className="shrink-0 text-meta tabular-nums text-wa-meta">{length}</span>
      ) : null}
    </button>
  );
}

/** An empty or failed list, with room for one button. The "ask in chat" row below is always there. */
function Notice({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-8 py-12 text-center">
      <span
        aria-hidden
        className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-2 text-text-muted"
      >
        <VideoOff width={28} strokeWidth={1.5} />
      </span>
      <p className="text-heading text-wa-bar-text">{title}</p>
      <p className="max-w-xs text-body text-wa-meta">{description}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
