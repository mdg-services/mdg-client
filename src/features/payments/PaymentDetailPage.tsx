import { AlertCircle, SearchX, Wallet } from 'lucide-react';
import { useParams } from 'react-router-dom';

import { FeatureIntro, MobileFeaturePage } from '@/components/mobile/MobileFeature';
import { SubPage } from '@/components/SubPage';
import { Button, Card, CardContent } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { useMobileExperience } from '@/lib/useMobileExperience';
import { useLang, useT } from '@/lib/i18n';
import { formatPaise } from '@dk/shared';

import { usePayment } from './api';
import { failureReasonKey, isNotConfigured, isTryAgainSoon } from './errors';
import { GstDocuments } from './GstDocuments';
import { MobileBillDetail } from './MobileBill';
import { PayButton } from './PayButton';
import { PaymentStatusChip } from './PaymentStatusChip';
import { dueNote, hasReceipt, isWaitingForApproval, showsPayButton } from './paymentView';
import { canPayHere } from './policy';
import { Receipt } from './Receipt';
import { StateBlock } from './StateBlock';
import { LoadingPart } from '@/components/skeleton/LoadingPart';
import { FactCardSkeleton } from '@/components/skeleton/screens';

/**
 * One payment: the amount, what it is for, where it stands, and — once it has
 * been paid — the receipt (ADR 0022 §9). Reached at `/payments/:id`.
 *
 * The Pay button is here only where `canPayHere()` — see PaymentsPage for why.
 * The receipt is not payment-steering and is shown everywhere this page opens,
 * including the Android app (a link that was already out there can open it).
 * So are the GST invoice and credit notes under it, with their Download
 * buttons: a paper for something already paid is not a way to pay (§11).
 */
export function PaymentDetailPage() {
  const t = useT();
  const lang = useLang();
  const mobile = useMobileExperience();
  const { id } = useParams<{ id: string }>();
  const query = usePayment(id);
  const payment = query.data;

  let body;
  if (query.isLoading) {
    body = (
      <LoadingPart>
        <FactCardSkeleton rows={5} />
      </LoadingPart>
    );
  } else if (!payment) {
    if (isNotConfigured(query.error)) {
      body = (
        <StateBlock
          icon={<Wallet width={28} strokeWidth={1.5} />}
          title={t('payments.notConfiguredTitle')}
          description={t('payments.notConfiguredDesc')}
          action={
            <Button variant="secondary" size="lg" onClick={() => void query.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      );
    } else if (query.error instanceof ApiError && query.error.status === 404) {
      body = (
        <StateBlock
          icon={<SearchX width={28} strokeWidth={1.5} />}
          title={t('payments.notFoundTitle')}
          description={t('payments.notFoundDesc')}
        />
      );
    } else {
      body = (
        <StateBlock
          icon={<AlertCircle width={28} strokeWidth={1.5} />}
          title={t('payments.errorTitle')}
          description={t(isTryAgainSoon(query.error) ? 'payments.err.provider' : 'common.helpDesc')}
          action={
            <Button variant="secondary" size="lg" onClick={() => void query.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      );
    }
  } else {
    const due = dueNote(t, lang, payment);
    const reasonKey = failureReasonKey(payment.lastFailure?.reason);
    const lastFailureText = reasonKey
      ? t('payments.lastFailure', { reason: t(reasonKey) })
      : t('payments.lastFailureGeneric');
    const actions = (
      <>
            {/* Read-only, so it is said in the app too: it names no link and no way to pay. */}
            {isWaitingForApproval(payment) ? (
              <p role="status" className="rounded-lg bg-surface-2 p-3 text-body text-text">
                {t('payments.waitingForApproval')}
              </p>
            ) : null}
            {payment.status === 'processing' ? (
              <p
                role="status"
                className="rounded-lg bg-warning-soft p-3 text-body text-warning-strong"
              >
                {t('payments.confirmingNote')}
              </p>
            ) : null}
            {/* Only where paying is allowed: a failed try is about paying, and the
                Android app says nothing of it. Razorpay's own text is never shown,
                only our phrase for what it means. */}
            {canPayHere() && payment.status === 'due' && payment.lastFailure ? (
              <p className="rounded-lg bg-surface-2 p-3 text-body text-text">
                {lastFailureText}
              </p>
            ) : null}
            {/* No Pay on a bill autopay is about to take, or one waiting on its autopay
                approval: paying it too would be paying twice. */}
            {canPayHere() && showsPayButton(payment) ? <PayButton payment={payment} /> : null}
      </>
    );
    body = (
      <>
        {mobile ? (
          <MobileBillDetail payment={payment}>
            {due && payment.autopayOn ? <p className="feature-notice">{due}</p> : null}
            {actions}
          </MobileBillDetail>
        ) : (
        <Card>
          <CardContent className="flex flex-col gap-3 p-5">
            <h2 className="break-words text-title text-text">{payment.title}</h2>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <p className="text-4xl font-bold tabular-nums text-text">
                {formatPaise(payment.amountPaise)}
              </p>
              <PaymentStatusChip status={payment.status} />
            </div>
            {payment.note ? (
              <p className="whitespace-pre-line break-words text-body text-text-muted">
                {payment.note}
              </p>
            ) : null}
            {due ? <p className="text-body text-text-muted">{due}</p> : null}
            {actions}
          </CardContent>
        </Card>
        )}
        {hasReceipt(payment.status) ? (
          <>
            <Receipt payment={payment} />
            <GstDocuments payment={payment} />
          </>
        ) : null}
      </>
    );
  }

  if (mobile) return (
    <MobileFeaturePage fallback="/payments">
      <FeatureIntro title={t('payments.mobile.detail')} art={payment && hasReceipt(payment.status) ? 'bills-paid-hero' : 'bills-hero'} />
      {body}
    </MobileFeaturePage>
  );
  return (
    <SubPage title={t('payments.detailTitle')} fallback="/payments" className="gap-4 pb-10">
      {body}
    </SubPage>
  );
}
