import { CheckCircle2, ChevronRight, CircleX, Clock, PauseCircle, RefreshCw } from 'lucide-react';
import * as React from 'react';

import { Link } from 'react-router-dom';

import { ArtIcon } from '@/components/ArtIcon';
import { FeatureFact } from '@/components/mobile/MobileFeature';
import { Button } from '@/components/ui';
import { canPayHere } from '@/features/payments/policy';
import { formatDay } from '@/features/setup/cardView';
import { cn } from '@/lib/cn';
import { useLang, useT, type MessageKey } from '@/lib/i18n';
import type { PlannerView } from '@dk/shared/types';

import { FreeOfferPrice } from './FreeOfferPrice';
import { planButtonKey, planLines, planSendable, planSummary, showPlanPrice, type PlanState } from './planView';
import { usePlannerView } from './usePlanner';
import { usePlanSend } from './usePlanSend';
import './mobilePlanner.css';
import { Bone } from '@/components/skeleton/Bone';
import { LoadingPart } from '@/components/skeleton/LoadingPart';
import { DetailLinesSkeleton } from '@/components/skeleton/screens';

const STATE_WORDS: Record<PlanState, MessageKey> = {
  active: 'planner.state.active',
  waiting: 'planner.state.waiting',
  paused: 'planner.state.paused',
  stopped: 'planner.state.stopped',
};

const STATE_ICON = { active: CheckCircle2, waiting: Clock, paused: PauseCircle, stopped: CircleX } as const;

/**
 * The planner's plan, on the home screen and in Settings: a badge that says the
 * state in words and with an icon (never by colour alone), one or two plain lines,
 * the price, and the one button the state allows. Reads `GET /v1/me/planner`.
 *
 * Inside the phone apps (Android and iPhone) it follows ADR 0022 §1 like the outlet
 * bill: the state and what was paid, read-only. The button shows there only while
 * the server's resend switch allows it (`resendInApp`), the lines without the button
 * never say where or how to pay, and the price is printed only beside an active plan.
 */
type Presentation = 'default' | 'summary' | 'detail';

export function PlanStateCard({ presentation = 'default' }: { presentation?: Presentation } = {}) {
  const t = useT();
  const q = usePlannerView();
  if (q.data) return <PlanStateCardView view={q.data} presentation={presentation} />;
  if (q.isError || q.fetchStatus === 'paused') {
    return (
      <section className={CARD} aria-labelledby="plan-title">
        <h2 id="plan-title" className="text-subheading text-text">
          {t('planner.planTitle')}
        </h2>
        <p className="mt-2 text-body text-text-muted">{t('planner.loadFailed')}</p>
        <Button
          variant="secondary"
          size="lg"
          className="mt-3"
          onClick={() => void q.refetch()}
          loading={q.isFetching}
          leftIcon={<RefreshCw width={16} strokeWidth={1.75} aria-hidden />}
        >
          {t('common.retry')}
        </Button>
      </section>
    );
  }
  return (
    <section className={CARD}>
      <LoadingPart label={t('planner.loading')}>
        <Bone w={112} h={18} r={9} />
        <DetailLinesSkeleton lines={['100%', '66%']} />
      </LoadingPart>
    </section>
  );
}

const CARD = 'rounded-xl border border-border bg-surface p-4';

export function PlanStateCardView({ view, presentation = 'default' }: { view: PlannerView; presentation?: Presentation }) {
  const t = useT();
  const lang = useLang();
  const plan = planSummary(view);
  const send = usePlanSend(plan.action);
  const date = formatDay(plan.paidThrough, lang);
  const payHere = canPayHere();
  const sendable = planSendable(plan, view, payHere);
  const button = sendable ? planButtonKey(plan) : null;
  const lines = planLines(plan, date, sendable).map((l) => ('date' in l ? t(l.key, { date: l.date }) : t(l.key)));
  const Icon = STATE_ICON[plan.state];

  const actions = (
    <>
      {plan.free ? (
        <p className="mt-2 text-meta">
          <FreeOfferPrice />
        </p>
      ) : null}
      {showPlanPrice(plan, payHere) ? (
        presentation !== 'default'
          ? <p className="mobile-planner__price"><ArtIcon name="plan-tag" size={26} />{t('planner.price')}</p>
          : <p className="mt-2 text-meta text-text-muted">{t('planner.price')}</p>
      ) : null}
      {button ? (
        <div className="mt-3">
          <Button
            size="lg"
            fullWidth
            variant={plan.action === 'restart' ? 'primary' : 'secondary'}
            onClick={send.press}
            loading={send.pending}
          >
            {send.pending ? t('planner.sending') : t(button)}
          </Button>
          <p
            aria-live={send.failed ? 'assertive' : 'polite'}
            role={send.failed ? 'alert' : undefined}
            className={cn('mt-2 min-h-[1.25rem] text-meta', send.failed ? 'text-danger' : 'text-text')}
          >
            {send.said ?? ''}
          </p>
        </div>
      ) : null}
    </>
  );
  if (presentation !== 'default') {
    const detail = presentation === 'detail';
    const stateLabel = t(STATE_WORDS[plan.state]);
    const status = (
      <>
        {plan.state === 'active'
          ? <ArtIcon name="plan-shield" size={detail ? 84 : 58} className="mobile-planner__shield" />
          : <span className="feature-plate" data-tone="warning"><Icon size={24} aria-hidden /></span>}
        <span><strong>{stateLabel}</strong><small>{lines[0] ?? t('planner.title')}</small></span>
      </>
    );
    return (
      <section className="mobile-planner__plan" data-plan-state={plan.state}>
        {detail ? <div className="mobile-planner__status" data-state={plan.state}>{status}</div> :
          <Link to="/settings/new-pump-guide" className="mobile-planner__status" data-state={plan.state}>{status}<ChevronRight size={18} className="rtl:rotate-180" aria-hidden /></Link>}
        {detail ? (
          <dl className="feature-facts">
            <FeatureFact art="stage-flag" artSize={40} label={t('planner.mobile.stage')} value={t(`newPump.stage.${view.stage}`)} />
            <FeatureFact art="q-licence" artSize={40} label={t('planner.planTitle')} value={t('planner.title')} />
            {date && !plan.free ? <FeatureFact art="plan-calendar" artSize={40} label={t('autopay.mobile.through')} value={date} /> : null}
          </dl>
        ) : null}
        {lines.length > 1 && (detail || plan.state !== 'active' || plan.free) ? <div className="feature-notice mobile-planner__note"><ArtIcon name="plan-info" size={30} /><span>{lines.slice(1).map((line) => <p key={line}>{line}</p>)}</span></div> : null}
        {detail || plan.state !== 'active' || plan.free ? actions : null}
      </section>
    );
  }

  return (
    <section className={CARD} aria-labelledby="plan-title" data-plan-state={plan.state}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="plan-title" className="text-subheading text-text">
          {t('planner.planTitle')}
        </h2>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-meta font-semibold',
            plan.state === 'active'
              ? 'bg-success-soft text-success'
              : plan.state === 'waiting' || plan.state === 'paused'
                ? 'bg-warning-soft text-warning-strong'
                : 'bg-danger-soft text-danger',
          )}
        >
          <Icon width={16} strokeWidth={2} aria-hidden />
          {t(STATE_WORDS[plan.state])}
        </span>
      </div>
      {lines.map((line) => (
        <p key={line} className="mt-2 text-body leading-relaxed text-text">
          {line}
        </p>
      ))}
      {actions}
    </section>
  );
}
