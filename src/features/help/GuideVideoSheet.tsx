import { ArtIcon } from '@/components/ArtIcon';
import { ArrowLeft, VideoOff, X } from 'lucide-react';
import * as React from 'react';

import { Spinner } from '@/components/ui';
import { useWatchReport } from '@/features/yourVideos/useYourVideos';
import { cn } from '@/lib/cn';
import { useLang, useT } from '@/lib/i18n';
import { useMobileExperience } from '@/lib/useMobileExperience';
import { useDialog } from '@/lib/useDialog';
import { sayIn, type GuideVideoChapterLabel } from '@dk/shared/types';

import { durationLabel, playableSrc } from './helpView';
import { fetchGuideVideoPlay } from './useGuideVideos';
import './mobileGuide.css';

type Phase =
  | { kind: 'loading' }
  | { kind: 'ready'; url: string; startSec: number; durationMs: number; chapters: GuideVideoChapterLabel[] }
  | { kind: 'failed' };

/** The chapter playing at `sec`: the last one that has started (0 when there are none). */
function chapterAt(chapters: readonly GuideVideoChapterLabel[], sec: number): number {
  let at = 0;
  chapters.forEach((c, i) => {
    if (c.startSec <= sec + 0.05) at = i;
  });
  return at;
}

/**
 * The player for one guide video: full screen, black, the phone's own controls.
 *
 * It asks the server for the video at the moment it opens (a link signed a few
 * minutes ahead, from `GET /v1/me/guide-videos/:id`), so there is never a stale
 * link to play. If the phone cannot play the link — it expired, or the signal
 * dropped — it asks once more, and after that says so in words with a tap to try
 * again. A video is never fetched before it is asked for: the list shows titles
 * only.
 *
 * `startSec` opens it at a chapter (the chat will use that); the Help list
 * always starts at the beginning.
 *
 * The server answers with the reader's own cut when the video has one narrated in their
 * language (ADR 0062), else the Hindi one, and with THAT cut's chapters (the narration is
 * a different recording, so the seconds differ). They are shown under the video as chips to
 * jump to, named in the reader's language; a video with one chapter or none shows no row.
 */
export function GuideVideoSheet({
  id,
  title,
  startSec = 0,
  poster,
  description,
  onClose,
}: {
  id: string;
  title: string;
  startSec?: number;
  poster?: string;
  description?: string;
  onClose: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const mobile = useMobileExperience();
  // Back, Escape, focus in and out, and a locked page behind it.
  const panelRef = useDialog(onClose);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [portraitUrl, setPortraitUrl] = React.useState<string | null>(null);
  const [phase, setPhase] = React.useState<Phase>({ kind: 'loading' });
  /** The chapter the film is in, for the chip that is lit. */
  const [activeChapter, setActiveChapter] = React.useState(0);
  const [attempt, setAttempt] = React.useState(0);
  const refreshed = React.useRef(false);
  // The seconds the person really plays are counted, and the video is ticked in their
  // "your videos" list once enough of it was played (`useWatchReport`). Never shown here.
  const watch = useWatchReport({ videoId: id }, phase.kind === 'ready' ? phase.durationMs : undefined);
  const { flush } = watch;
  React.useEffect(() => flush, [flush]);

  React.useEffect(() => {
    let cancelled = false;
    setPhase({ kind: 'loading' });
    fetchGuideVideoPlay(id, startSec).then(
      (play) => {
        if (!cancelled) {
          // An older server sends no chapters: a video with none has no row to jump from.
          const chapters = (play.chapters as GuideVideoChapterLabel[] | undefined) ?? [];
          setActiveChapter(chapterAt(chapters, play.startSec));
          setPhase({ kind: 'ready', url: play.url, startSec: play.startSec, durationMs: play.durationMs, chapters });
        }
      },
      () => {
        if (!cancelled) setPhase({ kind: 'failed' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [id, startSec, attempt]);

  const onVideoError = () => {
    // One fresh link, then words.
    if (!refreshed.current) {
      refreshed.current = true;
      setAttempt((n) => n + 1);
    } else {
      setPhase({ kind: 'failed' });
    }
  };

  const tryAgain = () => {
    refreshed.current = false;
    setAttempt((n) => n + 1);
  };

  const chapters = phase.kind === 'ready' ? phase.chapters : [];
  const onTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    watch.onTimeUpdate(e);
    // Only a change of chapter redraws.
    if (chapters.length > 1) setActiveChapter(chapterAt(chapters, e.currentTarget.currentTime));
  };
  /** A tap on a chapter: seek there and play. The watch counter ignores the jump (`onSeeking`). */
  const jumpTo = (startSec: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = startSec;
    setActiveChapter(chapterAt(chapters, startSec));
    const playing = el.play() as Promise<void> | undefined;
    if (playing && typeof playing.catch === 'function') playing.catch(() => undefined);
  };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      data-testid="guide-video-sheet"
      className={cn("fixed inset-0 z-50 flex flex-col outline-none safe-bottom", mobile ? "mobile-guide-player" : "bg-black text-white animate-in")}
    >
      <div className={cn("flex shrink-0 items-center gap-1 px-1 py-1", mobile && "mobile-guide-player__top")}>
        <button
          type="button"
          aria-label={t('help.close')}
          onClick={onClose}
          className="flex h-12 w-12 items-center justify-center rounded-full active:bg-white/15"
        >
          {mobile ? <ArrowLeft size={22} className="rtl:rotate-180" aria-hidden /> : <X width={24} height={24} strokeWidth={1.75} aria-hidden />}
        </button>
        {mobile ? null : <p className="min-w-0 flex-1 truncate pe-4 text-body">{title}</p>}
      </div>

      <div className={cn("relative min-h-0", mobile ? "mobile-guide-player__frame" : "flex-1")}
        data-portrait={mobile && phase.kind === 'ready' && portraitUrl === phase.url}>
        {phase.kind === 'ready' ? (
          <video
            // A new link is a new element, so the phone starts it cleanly.
            key={phase.url}
            ref={videoRef}
            data-testid="guide-video"
            src={playableSrc(phase.url, phase.startSec)}
            poster={poster}
            controls
            autoPlay
            playsInline
            preload="metadata"
            disablePictureInPicture
            controlsList="nodownload noremoteplayback"
            // A film runs, and its timeline fills, left to right in every language: the native
            // controls follow the element's own direction, not the page's.
            dir="ltr"
            aria-label={title}
            onLoadedMetadata={(event) => {
              const video = event.currentTarget;
              setPortraitUrl(video.videoHeight > video.videoWidth ? phase.url : null);
            }}
            onError={onVideoError}
            onTimeUpdate={onTimeUpdate}
            onSeeking={watch.onSeeking}
            onPause={watch.onPause}
            onEnded={watch.onEnded}
            className="absolute inset-0 h-full w-full object-contain"
          />
        ) : null}
        {phase.kind === 'loading' && poster ? <img src={poster} alt="" className="mobile-guide-player__poster" /> : null}
        {phase.kind === 'loading' ? (
          <span className="absolute inset-0 flex items-center justify-center text-white/80">
            <Spinner size={24} />
          </span>
        ) : null}
        {phase.kind === 'failed' ? (
          <button
            type="button"
            onClick={tryAgain}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-8 text-center text-white/85"
          >
            <VideoOff width={32} strokeWidth={1.5} aria-hidden />
            <span className="text-body leading-snug">{t('help.playerFailed')}</span>
          </button>
        ) : null}
      </div>

      {mobile ? (
        <>
          <h2 className="mobile-guide-player__title">{title}</h2>
          {phase.kind === 'ready' ? <p className="mobile-guide-player__duration">{durationLabel(phase.durationMs)}</p> : null}
          {description ? <p className="mobile-guide-player__description">{description}</p> : null}
          {chapters.length > 1 ? <>
            <h3 className="mobile-guide-player__chapter-title">{t('help.mobile.chapters')}</h3>
            <ol className="mobile-guide-player__chapters" data-testid="guide-video-chapters">
              {chapters.map((chapter, index) => (
                <li key={`${index}-${chapter.startSec}`}>
                  <button type="button" onClick={() => jumpTo(chapter.startSec)} aria-current={index === activeChapter ? 'true' : undefined}>
                    {/* Owner's design (15 Dec 2026): a numbered timeline, the playing chapter marked with the 3D play. */}
                    <span className="mobile-guide-player__dot" aria-hidden>{index === activeChapter ? <ArtIcon name="help-play" size={30} /> : index + 1}</span>{sayIn(chapter.label, lang)}
                    <small>{index === 0 ? '0:00' : durationLabel(chapter.startSec * 1000)}</small>
                  </button>
                </li>
              ))}
            </ol>
          </> : null}
        </>
      ) : (
      chapters.length > 1 ? (
        <ul
          data-testid="guide-video-chapters"
          className="flex shrink-0 gap-2 overflow-x-auto px-3 pb-3 pt-2"
        >
          {chapters.map((c, i) => (
            <li key={`${i}-${c.startSec}`} className="shrink-0">
              <button
                type="button"
                onClick={() => jumpTo(c.startSec)}
                aria-current={i === activeChapter ? 'true' : undefined}
                className={cn(
                  'min-h-[44px] whitespace-nowrap rounded-full px-4 text-meta',
                  i === activeChapter ? 'bg-white text-black' : 'bg-white/15 text-white active:bg-white/25',
                )}
              >
                {sayIn(c.label, lang)}
              </button>
            </li>
          ))}
        </ul>
      ) : null)}
    </div>
  );
}
