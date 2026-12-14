import * as React from 'react';
import { Check } from 'lucide-react';
import { ArtIcon } from '@/components/ArtIcon';
import type { IconArt } from '@/lib/art';
import { SceneArt } from '@/components/mobile/SceneArt';
import { GuideFeature } from '@/features/help/GuideFeature';
import { useMobileExperience } from '@/lib/useMobileExperience';
import './mobileSetup.css';
import { createPortal } from 'react-dom';

import { CardFoot, CardFrame, RowShell, VideoRow, type MarkKind } from '@/features/flowCard/CardParts';
import { OwnWords } from '@/features/flowCard/OwnWords';
import { GuideVideoSheet } from '@/features/help/GuideVideoSheet';
import { videoTitle } from '@/features/help/helpView';
import { useGuideVideos } from '@/features/help/useGuideVideos';
import { useLang, useT, type MessageKey } from '@/lib/i18n';
import { PORTAL_NAMES, type OutletSetupView, type SetupStripState, type SetupStripStep } from '@dk/shared/types';

import { companyLabel } from './cardView';
import { LazyCardView } from './LazyCardView';
import { STRIP_LABEL_KEYS, stripCaptionKey } from './stripView';

/**
 * "डीलर कवच शुरू करें" — THE SETUP AS ONE CARD (ADR 0059, owner 26 Nov 2026).
 *
 * Every step of getting an outlet started is a row of one card: "5 में से 3 पूरे" and a
 * thin green bar at the top, the done steps ticked with what was given, the current
 * step open right inside the card (the company buttons, the bill form, the bill, the
 * portal logins with "सेव करें"), the later steps greyed, and the setup video at the
 * foot. It replaces the strip over the chat and the four separate cards down it: the
 * steps' own forms are reused as they are, so saving works exactly as before.
 *
 * It draws the outlet's state NOW (`GET /me/setup`), on the newest setup message only.
 */
const SETUP_VIDEO_ID = 'setup_steps';

/** The steps a card opens a form for. `start` is MDG's and only says what is happening. */
const STEP_FORM: Partial<Record<SetupStripStep, 'company' | 'billing' | 'payment' | 'logins'>> = {
  company: 'company',
  billing: 'billing',
  payment: 'payment',
  logins: 'logins',
};

/** Each setup step's 3D picture (owner's design, 15 Dec 2026). */
const STEP_ART: Record<keyof typeof STRIP_LABEL_KEYS, IconArt> = {
  company: 'setup-drop',
  billing: 'setup-pin',
  payment: 'autopay-on',
  logins: 'ids-safe',
  start: 'welcome-run',
};

const STATE_WORD: Record<SetupStripState, MessageKey> = {
  done: 'setup.stateDone',
  current: 'setup.stateCurrent',
  todo: 'setup.stateTodo',
  skipped: 'setup.stateSkipped',
};

function markOf(state: SetupStripState, mdgWorking: boolean): MarkKind {
  if (state === 'done' || state === 'skipped') return 'done';
  if (state === 'current') return mdgWorking ? 'working' : 'open';
  return 'later';
}

export function SetupJourneyCard({
  view,
  onSay,
}: {
  view: OutletSetupView;
  /** The owner's own words when no company button fits: sent to the chat, for the team. */
  onSay?: (text: string) => void;
}) {
  const t = useT();
  const lang = useLang();
  const mobile = useMobileExperience();
  const titleId = React.useId();
  const videos = useGuideVideos();
  const video = videos.data?.find((v) => v.id === SETUP_VIDEO_ID && v.available) ?? null;
  const [playing, setPlaying] = React.useState(false);

  // A server that sends a step this app has no words for is drawn without it.
  const steps = view.strip.filter(({ step }) => step in STRIP_LABEL_KEYS);
  const done = steps.filter((s) => s.state === 'done' || s.state === 'skipped').length;
  const caption = stripCaptionKey(view);

  /** What a done step holds, in one line. */
  const answerOf = (step: SetupStripStep, state: SetupStripState): string | null => {
    if (state === 'skipped') return t('setup.stateSkipped');
    switch (step) {
      case 'company':
        return view.company ? companyLabel(view.company, lang) : null;
      case 'billing':
        return view.billing?.name ?? null;
      case 'payment':
        return view.payment.paidOn ? t('flow.paid') : t('setup.nowBillSent');
      case 'logins':
        return view.loginsNeeded.length > 0
          ? view.loginsNeeded.map((p) => PORTAL_NAMES[p] ?? p).join(' · ')
          : t('flow.loginsSaved');
      case 'start':
        return t('setup.nowWatch');
    }
  };

  const formFor = (step: SetupStripStep) => {
    const form = STEP_FORM[step];
    if (!form) return caption ? <p aria-live="polite">{t(caption)}</p> : null;
    return (
      <div className={mobile ? 'mobile-setup__form' : 'flow-dense mt-1'} data-no-swipe>
        <LazyCardView card={form} view={view} inCard />
        {step === 'company' && view.canEdit && onSay ? (
          <div className="mt-1 flex flex-wrap gap-1.5">
            <OwnWords label={t(STRIP_LABEL_KEYS[step])} sentKey="flow.ownWordsSentChat" onWords={onSay} />
          </div>
        ) : null}
      </div>
    );
  };
  const player = playing && video
    ? createPortal(<GuideVideoSheet id={video.id} title={videoTitle(video, lang)} onClose={() => setPlaying(false)} />, document.body)
    : null;
  if (mobile) {
    const active = steps.find((step) => step.state === 'current');
    return (
      <section className="mobile-setup" aria-labelledby={titleId} data-testid="setup-journey-card">
        <header className="mobile-setup__heading">
          <SceneArt subject={active?.step === 'billing' ? 'setup-bill' : active?.step === 'company' ? 'setup-company' : 'forecourt'} />
          <div><h2 id={titleId}>{t('flow.setupTitle')}</h2><p>{t('flow.progress', { done, total: steps.length })}</p></div>
        </header>
        {/* Owner's design (15 Dec 2026): numbered dots, a tick on each step done. */}
        <div className="mobile-setup__dots" aria-hidden>{steps.map(({ step, state }, i) => <span key={step} data-state={state}>{state === 'done' ? <Check size={16} strokeWidth={3} /> : i + 1}</span>)}</div>
        {active ? (
          <section data-testid={`setup-row-${active.step}`} className="mobile-setup__current" data-state={active.state}>
            <h3><ArtIcon name={STEP_ART[active.step]} size={34} />{t(STRIP_LABEL_KEYS[active.step])}</h3>
            {formFor(active.step)}
          </section>
        ) : null}
        <ol className="mobile-setup__list" aria-label={t('flow.setupTitle')}>
          {steps.filter(({ state }) => state !== 'current').map(({ step, state }) => {
            const answer = state === 'done' || state === 'skipped' ? answerOf(step, state) : null;
            return <li key={step} data-testid={`setup-row-${step}`} data-state={state}>
              <ArtIcon name={state === 'done' ? 'team-active' : STEP_ART[step]} size={30} /> <span><strong>{t(STRIP_LABEL_KEYS[step])}</strong><small>{answer || t(STATE_WORD[state])}</small></span>
            </li>;
          })}
        </ol>
        {video ? <GuideFeature guide={video} onOpen={() => setPlaying(true)} /> : null}
        {player}
      </section>
    );
  }

  return (
    <CardFrame
      titleId={titleId}
      title={t('flow.setupTitle')}
      progress={{ done, total: steps.length, label: t('flow.progress', { done, total: steps.length }) }}
      testId="setup-journey-card"
    >
      <ol aria-label={t('flow.setupTitle')}>
        {steps.map(({ step, state }, i) => {
          const form = STEP_FORM[step];
          // The last step is MDG's: while it is current the team is at work, not the owner.
          const mdgWorking = state === 'current' && !form;
          const answer = state === 'done' || state === 'skipped' ? answerOf(step, state) : null;
          return (
            <RowShell
              key={step}
              kind={markOf(state, mdgWorking)}
              n={i + 1}
              stateWord={t(STATE_WORD[state])}
              muted={state === 'todo'}
              rowKey={step}
              testId={`setup-row-${step}`}
            >
              {answer ? (
                <>
                  <p className="text-micro text-wa-meta">{t(STRIP_LABEL_KEYS[step])}</p>
                  <p className="break-words text-meta font-semibold">{answer}</p>
                </>
              ) : (
                <p className={state === 'todo' ? 'text-meta text-wa-meta' : 'break-words text-meta font-semibold'}>
                  {t(STRIP_LABEL_KEYS[step])}
                </p>
              )}
              {state === 'current' ? formFor(step) : null}
            </RowShell>
          );
        })}
      </ol>
      {video ? (
        <CardFoot>
          <VideoRow
            title={videoTitle(video, lang)}
            seconds={video.durationMs ? Math.round(video.durationMs / 1000) : null}
            onPlay={() => setPlaying(true)}
          />
        </CardFoot>
      ) : null}
      {player}
    </CardFrame>
  );
}
