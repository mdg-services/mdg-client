import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { ArtIcon } from '@/components/ArtIcon';
import { FeatureFact } from '@/components/mobile/MobileFeature';
import { useLang, useT } from '@/lib/i18n';
import { formatPaise } from '@dk/shared';
import type { DealerPayment } from '@dk/shared/types';
import type { IconArt } from '@/lib/art';

import { PayButton } from './PayButton';
import { PaymentStatusChip } from './PaymentStatusChip';
import { dueNote, formatDay, hasReceipt, isWaitingForApproval, methodLabel, showsPayButton } from './paymentView';
import './mobileBills.css';

/** The bill's state as a 3D picture (owner's design, 15 Dec 2026): due clock, being-confirmed hourglass, paid tick. */
export function billArt(payment: DealerPayment): IconArt {
  if (payment.status === 'processing') return 'bill-pending';
  if (payment.status === 'due') return 'bill-due';
  if (payment.status === 'cancelled') return 'ids-refused';
  return 'bill-paid';
}

/**
 * The page's one-line answer, big: what is owed and by when, or that all is paid. The due bills are added up; with
 * nothing due it says all paid. Said here once, so the bills below carry only their own figures.
 */
/** "due by 14 Dec" → "Due by 14 Dec" once the amount has moved to its own line (scripts without case are unchanged). */
function capitalise(words: string): string {
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function BillsBigLine({ due }: { due: readonly DealerPayment[] }) {
  const t = useT();
  const lang = useLang();
  const open = due.filter((p) => p.status === 'due');
  // "Due by" adds up only what is still to pay; a bill being confirmed is not owed again.
  const total = (open.length ? open : due).reduce((sum, p) => sum + p.amountPaise, 0);
  const first = open.map((p) => p.dueDate).filter((d): d is string => !!d).sort()[0];
  const tone = due.length === 0 ? 'mint' : open.length ? 'amber' : 'sky';
  // The amount is what the owner reads first, so it gets its own large line; the rest of the
  // sentence (whatever its word order in the reader's language) sits under it.
  const MARK = '\u0000';
  const sentence = due.length === 0
    ? null
    : open.length && first
      ? t('payments.mobile.bigDue', { amount: MARK, date: formatDay(lang, first) })
      : t('payments.mobile.bigConfirming', { amount: MARK });
  const rest = sentence ? capitalise(sentence.split(MARK).map((part) => part.trim()).filter(Boolean).join(' ')) : '';
  return (
    <div className="mobile-bills__big" data-tone={tone} role="status">
      <span className="mobile-bills__big-words">
        {sentence ? <><strong dir="ltr">{formatPaise(total)}</strong><span>{rest}</span></> : <strong>{t('payments.mobile.allPaid')}</strong>}
      </span>
      <ArtIcon name={due.length === 0 ? 'bill-paid' : open.length ? 'bill-due' : 'bill-pending'} size={76} />
    </div>
  );
}

export function BillIdentity({ payment, heading = false }: { payment: DealerPayment; heading?: boolean }) {
  const t = useT();
  const Title = heading ? 'h2' : 'strong';
  return (
    <div className="mobile-bill__identity">
      <ArtIcon name={billArt(payment)} size={46} className="mobile-bill__state" />
      <span><Title>{t(hasReceipt(payment.status) ? 'payments.receiptNo' : 'payments.mobile.number', { number: payment.number })}</Title><small>{payment.title}</small></span>
      <PaymentStatusChip status={payment.status} />
    </div>
  );
}

function useBillFacts(payment: DealerPayment) {
  const t = useT();
  const lang = useLang();
  const settled = hasReceipt(payment.status);
  const calendarDay = settled ? payment.paidAt : payment.dueDate;
  return {
    amount: <bdi dir="ltr">{formatPaise(payment.amountPaise)}</bdi>,
    date: calendarDay ? formatDay(lang, calendarDay) : '—',
    dateLabel: t(settled ? 'payments.receipt.paidAt' : 'payments.mobile.due'),
    reason: t(`payments.mobile.purpose.${payment.purpose}`),
  };
}

export function MobileBill({ payment, interactive }: { payment: DealerPayment; interactive: boolean }) {
  const t = useT();
  const lang = useLang();
  const { amount, date, dateLabel } = useBillFacts(payment);
  const receipt = hasReceipt(payment.status);
  const method = methodLabel(t, payment.method);
  const due = dueNote(t, lang, payment);
  const opensPage = interactive || receipt;
  const summary = (
    <>
      <BillIdentity payment={payment} />
      <dl className="mobile-bill__summary">
        <div><dt className="sr-only">{t('payments.mobile.amount')}</dt><dd>{amount}</dd></div>
        <div><dt className="sr-only">{dateLabel}</dt><dd><ArtIcon name="calendar" size={22} />{date}</dd></div>
      </dl>
      {opensPage ? <ChevronRight className="mobile-bill__arrow rtl:rotate-180" size={17} aria-hidden /> : null}
    </>
  );

  return (
    <article className="mobile-bill" data-status={payment.status}>
      {opensPage ? <Link className="mobile-bill__main" to={`/payments/${payment.id}`}>{summary}</Link> : <div className="mobile-bill__main">{summary}</div>}
      {payment.autopayOn || isWaitingForApproval(payment) || payment.status === 'processing' || method || payment.refundedPaise > 0 ? (
        <div className="mobile-bill__note">
          {payment.autopayOn && due ? <p>{due}</p> : null}
          {isWaitingForApproval(payment) ? <p>{t('payments.waitingForApproval')}</p> : null}
          {payment.status === 'processing' ? <p>{t('payments.confirmingNote')}</p> : null}
          {method && receipt ? <p>{method}</p> : null}
          {payment.refundedPaise > 0 ? <p>{t('payments.refundedAmount', { amount: formatPaise(payment.refundedPaise) })}</p> : null}
        </div>
      ) : null}
      {interactive && showsPayButton(payment) ? <PayButton payment={payment} className="px-3 pb-3" /> : null}
    </article>
  );
}

export function MobileBillDetail({ payment, children }: { payment: DealerPayment; children: ReactNode }) {
  const t = useT();
  const lang = useLang();
  const { amount, date, dateLabel, reason } = useBillFacts(payment);
  const settled = hasReceipt(payment.status);
  // A paid bill's figures are on its receipt below; the big line only says it is paid. A due bill's
  // amount gets its own large line, the date under it.
  const dueLine = payment.status === 'due' && payment.dueDate
    ? capitalise(t('payments.mobile.bigDue', { amount: '\u0000', date: formatDay(lang, payment.dueDate) }).split('\u0000').map((part) => part.trim()).filter(Boolean).join(' '))
    : null;
  const big = payment.status === 'paid' || dueLine !== null;
  return (
    <>
      {big ? (
        <div className="mobile-bills__big" data-tone={settled ? 'mint' : 'amber'} role="status">
          <span className="mobile-bills__big-words">
            {dueLine !== null ? <><strong dir="ltr">{formatPaise(payment.amountPaise)}</strong><span>{dueLine}</span></> : <strong>{t('payments.mobile.allPaid')}</strong>}
          </span>
          <ArtIcon name={billArt(payment)} size={76} />
        </div>
      ) : null}
      <div className="mobile-bill__banner" data-status={payment.status}>
        <div className="mobile-bill__doc">
          <ArtIcon name="bill-doc" size={64} />
          <h2>{settled ? payment.title : t('payments.mobile.number', { number: payment.number })}{settled ? null : <small>{payment.title}</small>}</h2>
          {big ? null : <PaymentStatusChip status={payment.status} />}
        </div>
        <dl className="feature-facts">
          {big ? null : <FeatureFact art="rupee" label={t('payments.mobile.amount')} value={amount} />}
          {big ? null : <FeatureFact art="calendar" label={dateLabel} value={date} />}
          <FeatureFact art="tag" label={t('payments.mobile.reason')} value={reason} />
        </dl>
      </div>
      {payment.note ? <p className="feature-notice whitespace-pre-line">{payment.note}</p> : null}
      <div className="mobile-bill__actions">{children}</div>
    </>
  );
}
