import { AlertCircle, Wallet } from 'lucide-react';

import { FeatureIntro, MobileFeaturePage } from '@/components/mobile/MobileFeature';
import { useMobileExperience } from '@/lib/useMobileExperience';
import { SubPage } from '@/components/SubPage';
import { Button } from '@/components/ui';
import { useOwnerAutopay } from '@/features/autopay/api';
import { AutopayCard } from '@/features/autopay/AutopayCard';
import { isEmbedded } from '@/lib/embedMode';
import { useT } from '@/lib/i18n';

import { usePaymentsList } from './api';
import { isNotConfigured, isTryAgainSoon } from './errors';
import { BillsBigLine, MobileBill } from './MobileBill';
import { PaymentCard } from './PaymentCard';
import { splitPayments } from './paymentView';
import { canPayHere } from './policy';
import { StateBlock } from './StateBlock';
import { LoadingPart } from '@/components/skeleton/LoadingPart';
import { FactCardSkeleton } from '@/components/skeleton/screens';

/** Two grey blocks the shape of the cards, while the list comes down the wire. */
function ListSkeleton() {
  const t = useT();
  return (
    <LoadingPart label={t('common.loading')}>
      <div className="flex flex-col gap-3">
        <FactCardSkeleton />
        <FactCardSkeleton />
      </div>
    </LoadingPart>
  );
}

/**
 * Payments — what MDG has asked this pump to pay, and what it has paid
 * (ADR 0022 §9). Reached at `/payments`; there is no menu entry yet, the owner
 * will say where it goes.
 *
 * WHAT THIS SCREEN MAY SAY DEPENDS ON WHERE IT IS RUNNING. In a browser, a due
 * payment has a Pay button and every card opens its own page. Inside the Android
 * app (`canPayHere()` false) it is the same two lists, read-only: no Pay button,
 * no link to a payment that is still open, and no sentence about paying somewhere
 * else — Google Play's Payments policy treats each of those as steering a user
 * away from Play Billing. A payment that was made still opens its receipt.
 */
export function PaymentsPage() {
  const t = useT();
  const query = usePaymentsList();
  const mobile = useMobileExperience();
  const Bill = mobile ? MobileBill : PaymentCard;
  // After the bills' own query, so the list is the first thing asked for.
  const { autopay, failed: autopayFailed } = useOwnerAutopay();
  const interactive = canPayHere();

  let body;
  if (query.isLoading) {
    body = <ListSkeleton />;
  } else if (isNotConfigured(query.error)) {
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
  } else if (query.isError || !query.data) {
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
  } else if (query.data.items.length === 0) {
    body = (
      <StateBlock
        icon={<Wallet width={28} strokeWidth={1.5} />}
        title={t('payments.emptyTitle')}
        description={t('payments.emptyDesc')}
      />
    );
  } else {
    const { due, history } = splitPayments(query.data.items);
    body = (
      <>
        <section aria-labelledby="payments-due" className={mobile ? "mobile-bills__sections flex flex-col gap-3" : "flex flex-col gap-3"}>
          <h2 id="payments-due" className="text-heading text-text">
            {mobile ? t('payments.mobile.dueBills', { n: due.length }) : t('payments.sectionDue')}
          </h2>
          {due.length === 0 ? (
            <p className="text-body text-text-muted">{t('payments.nothingDue')}</p>
          ) : (
            due.map((p) => <Bill key={p.id} payment={p} interactive={interactive} />)
          )}
        </section>
        {history.length > 0 ? (
          <section aria-labelledby="payments-history" className={mobile ? "mobile-bills__sections flex flex-col gap-3" : "flex flex-col gap-3"}>
            <h2 id="payments-history" className="text-heading text-text">
              {t(mobile ? 'payments.mobile.history' : 'payments.sectionHistory')}
            </h2>
            {history.map((p) => (
              <Bill key={p.id} payment={p} interactive={interactive} />
            ))}
          </section>
        ) : null}
      </>
    );
  }

  const fallback = isEmbedded() ? '/chat' : '/';
  const content = (
    <>
      {mobile && query.data && query.data.items.length ? <BillsBigLine due={splitPayments(query.data.items).due} /> : null}
      {autopay || autopayFailed ? <AutopayCard autopay={autopay} /> : null}
      {body}
    </>
  );
  if (mobile) return (
    <MobileFeaturePage fallback={fallback}>
      <FeatureIntro title={t('payments.mobile.title')} art="bills-hero" />
      {content}
    </MobileFeaturePage>
  );
  return (
    <SubPage title={t('payments.title')} fallback={fallback} className="gap-6 pb-10">
      {content}
    </SubPage>
  );
}
