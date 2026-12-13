import { CalendarDays, ChevronRight, FileText, IndianRupee, Tag } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { FeatureFact } from '@/components/mobile/MobileFeature';
import { useLang, useT } from '@/lib/i18n';
import { formatPaise } from '@dk/shared';
import type { DealerPayment } from '@dk/shared/types';

import { PayButton } from './PayButton';
import { PaymentStatusChip } from './PaymentStatusChip';
import { dueNote, formatDay, hasReceipt, isWaitingForApproval, methodLabel, showsPayButton } from './paymentView';
import './mobileBills.css';

export function BillIdentity({ payment, heading = false }: { payment: DealerPayment; heading?: boolean }) {
  const t = useT();
  const Title = heading ? 'h2' : 'strong';
  return (
    <div className="mobile-bill__identity">
      <span className="feature-plate" data-tone={hasReceipt(payment.status) ? 'success' : 'warning'}>
        <FileText size={23} strokeWidth={1.8} aria-hidden />
      </span>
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
  const { amount, date, dateLabel, reason } = useBillFacts(payment);
  const receipt = hasReceipt(payment.status);
  const method = methodLabel(t, payment.method);
  const due = dueNote(t, lang, payment);
  const opensPage = interactive || receipt;
  const summary = (
    <>
      <BillIdentity payment={payment} />
      <dl className="mobile-bill__summary">
        <div><dt>{t('payments.mobile.amount')}</dt><dd>{amount}</dd></div>
        <div><dt>{dateLabel}</dt><dd>{date}</dd></div>
        <div><dt>{t('payments.mobile.reason')}</dt><dd>{reason}</dd></div>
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
  const { amount, date, dateLabel, reason } = useBillFacts(payment);
  return (
    <>
      <div className="mobile-bill__banner" data-status={payment.status}><BillIdentity payment={payment} heading /></div>
      <dl className="feature-facts">
        <FeatureFact icon={IndianRupee} label={t('payments.mobile.amount')} value={amount} />
        <FeatureFact icon={CalendarDays} label={dateLabel} value={date} />
        <FeatureFact icon={Tag} label={t('payments.mobile.reason')} value={reason} />
      </dl>
      {payment.note ? <p className="feature-notice whitespace-pre-line">{payment.note}</p> : null}
      {children}
    </>
  );
}
