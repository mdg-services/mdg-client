import { AlertCircle, CheckCircle2, ChevronRight, Lock, MessageCircle, Repeat } from 'lucide-react';
import * as React from 'react';

import { ArtIcon } from '@/components/ArtIcon';
import type { IconArt } from '@/lib/art';
import { FeatureIntro, MobileFeaturePage } from '@/components/mobile/MobileFeature';
import { formatDay } from '@/features/payments/paymentView';
import { useMobileExperience } from '@/lib/useMobileExperience';
import { SubPage } from '@/components/SubPage';
import { Button, Card, CardContent } from '@/components/ui';
import { useOpenMyChat } from '@/features/chat/useOpenMyChat';
import { StateBlock } from '@/features/payments/StateBlock';
import { useLang, useT } from '@/lib/i18n';
import { dealerCodeLabel, formatPaise } from '@dk/shared';
import type { DealerAutopay } from '@dk/shared/types';

import { useAutopayStatus, useIsOwner } from './api';
import { AutopayChip } from './AutopayChip';
import {
  AUTOPAY_STATE_KEY,
  autopayBody,
  canStop,
  offBody,
  paidTillLine,
  refundAskedLine,
  showAskInChat,
  stopLabelKey,
} from './autopayView';
import { StopAutopayDialog } from './StopAutopayDialog';
import '../payments/mobileBills.css';
import { LoadingPart } from '@/components/skeleton/LoadingPart';
import { FactCardSkeleton } from '@/components/skeleton/screens';

/** One grey block the shape of the card, while the answer comes down the wire. */
function CardSkeleton() {
  const t = useT();
  return (
    <LoadingPart label={t('common.loading')}>
      <FactCardSkeleton rows={3} />
    </LoadingPart>
  );
}

/** A row that opens the member's own chat with MDG. */
function ChatRow({ title, description }: { title: string; description?: string }) {
  const openChat = useOpenMyChat();
  return (
    <Card>
      <button
        type="button"
        onClick={openChat}
        className="flex min-h-[64px] w-full items-center gap-4 rounded-2xl p-4 text-start active:bg-surface-2"
      >
        <MessageCircle
          width={24}
          height={24}
          strokeWidth={1.75}
          className="shrink-0 text-text-muted"
          aria-hidden
        />
        <span className="min-w-0 flex-1">
          <span className="block text-body font-medium text-text">{title}</span>
          {description ? (
            <span className="block text-body text-text-muted">{description}</span>
          ) : null}
        </span>
        <ChevronRight width={20} height={20} className="shrink-0 text-text-subtle rtl:-scale-x-100" aria-hidden />
      </button>
    </Card>
  );
}

/**
 * An autopay that exists: the card, the one button that stops it, and — once it
 * is off — the screen that says so.
 *
 * What is NOT here is the point. No button turns it on, no link goes anywhere,
 * and no sentence says how to start one: inside the Android app autopay is only
 * shown and stopped (payments/policy.ts). The Off screen therefore has nothing
 * to offer but the chat, for the owner who wants to end Dealer Kavach itself.
 */
const AUTOPAY_ART: Record<DealerAutopay['state'], IconArt> = {
  on: 'autopay-on',
  setting_up: 'autopay-setting',
  failing: 'autopay-failed',
  off: 'autopay-setting',
};

function AutopayDetail({ autopay, mobile }: { autopay: DealerAutopay; mobile: boolean }) {
  const t = useT();
  const lang = useLang();
  const [confirming, setConfirming] = React.useState(false);
  const closeConfirm = React.useCallback(() => setConfirming(false), []);

  if (autopay.state === 'off') {
    return (
      <>
        <StateBlock
          icon={<CheckCircle2 width={28} strokeWidth={1.5} />}
          title={t('autopay.off.title')}
          description={
            <>
              <p>{offBody(t, lang, autopay)}</p>
              {refundAskedLine(t, autopay) ? (
                <p className="font-medium text-text">{refundAskedLine(t, autopay)}</p>
              ) : null}
            </>
          }
        />
        <ChatRow title={t('autopay.off.stopService')} />
      </>
    );
  }

  return (
    <>
      {mobile ? (
        <>
          {/* Owner's design (15 Dec 2026): the state big with its picture, the three figures as picture tiles, the
              rule once (without the date the tile already shows). */}
          <section className="mobile-autopay-banner" data-state={autopay.state}>
            <ArtIcon name={AUTOPAY_ART[autopay.state]} size={112} className="mobile-autopay-banner__art" />
            <div><h2>{t(autopay.state === 'on' ? 'autopay.mobile.on' : AUTOPAY_STATE_KEY[autopay.state])}</h2><p className="mobile-autopay-banner__pump">{t('autopay.pump', { code: dealerCodeLabel(autopay.outletCode) })}</p></div>
          </section>
          <dl className="mobile-autopay-tiles">
            {autopay.nextDebitOn ? <div><ArtIcon name="autopay-next" size={56} /><dt>{t('autopay.mobile.next')}</dt><dd>{formatDay(lang, autopay.nextDebitOn)}</dd></div> : null}
            {autopay.paidThrough ? <div><ArtIcon name="autopay-through" size={56} /><dt>{t('autopay.mobile.through')}</dt><dd>{formatDay(lang, autopay.paidThrough)}</dd></div> : null}
            <div><ArtIcon name="autopay-amount" size={56} /><dt>{t('autopay.mobile.monthly')}</dt><dd><bdi dir="ltr">{formatPaise(autopay.amountPaise)}</bdi></dd></div>
          </dl>
          {autopayBody(t, lang, autopay) ? (
            <p className="mobile-autopay-rule"><ArtIcon name="autopay-info" size={40} /><span>{autopay.state === 'on' && autopay.nextDebitOn ? t('autopay.body.onNoDate') : autopayBody(t, lang, autopay)}</span></p>
          ) : null}
        </>
      ) : (
      <Card>
        <CardContent className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <p className="text-4xl font-bold tabular-nums text-text">
              {formatPaise(autopay.amountPaise)}
            </p>
            <AutopayChip state={autopay.state} />
          </div>
          <p className="text-body font-medium text-text-muted">
            {t('autopay.pump', { code: dealerCodeLabel(autopay.outletCode) })}
          </p>
          <p className="text-body text-text">{autopayBody(t, lang, autopay)}</p>
          {paidTillLine(t, lang, autopay) ? (
            <p className="text-body font-medium text-text">{paidTillLine(t, lang, autopay)}</p>
          ) : null}
        </CardContent>
      </Card>

      )}

      {canStop(autopay.state) ? (
        <Button
          variant="secondary"
          size="lg"
          fullWidth
          className={mobile ? "mobile-autopay-stop" : undefined}
          leftIcon={mobile ? <ArtIcon name="autopay-stop" size={26} /> : undefined}
          onClick={() => setConfirming(true)}
        >
          {t(stopLabelKey(autopay.state))}
        </Button>
      ) : null}

      {showAskInChat(autopay.state) ? (
        <ChatRow title={t('help.askInChat')} description={t('help.askInChatDesc')} />
      ) : null}

      {confirming ? (
        <StopAutopayDialog autopay={autopay} onKeep={closeConfirm} onDone={closeConfirm} />
      ) : null}
    </>
  );
}

/**
 * Autopay — the monthly bill taken by itself, and the one thing the owner can do
 * about it from here: stop it (ADR 0022 §13). Reached at `/settings/autopay`,
 * from the Help screen and from the Payments page.
 *
 * Stopping autopay does not end the service: the paid month runs out, and the
 * next month's bill comes outside the app, as it did before autopay.
 *
 * It is the OWNER's. A manager sees only that, and no request is made on their
 * behalf (the server would answer 403). Every state has a way out in the bar.
 */
export function AutopayPage() {
  const t = useT();
  const isOwner = useIsOwner();
  const mobile = useMobileExperience();
  const query = useAutopayStatus();

  // An error, OR a request paused because the phone is offline: `isLoading` alone
  // is false for both, and a skeleton waiting on a network that is not there
  // never ends.
  const failed =
    !query.data && (query.isError || (query.status === 'pending' && query.fetchStatus === 'paused'));
  const autopay = query.data?.autopay ?? null;

  let body;
  if (!isOwner) {
    body = (
      <StateBlock
        icon={<Lock width={28} strokeWidth={1.5} />}
        title={t('autopay.ownerOnlyTitle')}
      />
    );
  } else if (query.data) {
    body = autopay ? (
      <AutopayDetail autopay={autopay} mobile={mobile} />
    ) : (
      <StateBlock icon={<Repeat width={28} strokeWidth={1.5} />} title={t('autopay.noneTitle')} />
    );
  } else if (failed) {
    body = (
      <StateBlock
        icon={<AlertCircle width={28} strokeWidth={1.5} />}
        title={t('autopay.loadFailedTitle')}
        action={
          <Button variant="secondary" size="lg" onClick={() => void query.refetch()}>
            {t('common.retry')}
          </Button>
        }
      />
    );
  } else {
    body = <CardSkeleton />;
  }

  if (mobile) return (
    <MobileFeaturePage>
      <FeatureIntro title={t('autopay.title')} description={isOwner ? t('autopay.mobile.intro') : undefined} />
      {body}
    </MobileFeaturePage>
  );
  return (
    <SubPage title={t('autopay.title')} className="gap-4 pb-10">
      {body}
    </SubPage>
  );
}
