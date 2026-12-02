import { useT } from '@/lib/i18n';

/**
 * The sale (owner, 2 Dec 2026): Kavach Shuruaat's usual price struck through, with "Free"
 * beside it. Shown in the browser and inside the phone apps alike: there is no amount to
 * pay and no way to pay here, so nothing in it reads as a call to pay (ADR 0022 §1).
 */
export function FreeOfferPrice({ className }: { className?: string }) {
  const t = useT();
  return (
    <span className={className}>
      <s className="text-text-muted">{t('planner.priceWas')}</s>{' '}
      <strong className="font-semibold text-success">{t('planner.priceFree')}</strong>
    </span>
  );
}
