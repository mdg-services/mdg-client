import { sceneSrcSet, sceneUrl } from '@/lib/art';
import { pictureArrived } from '@/components/skeleton/pictureWait';

export type SceneSubject = 'forecourt' | 'fuel-stock' | 'ledger' | 'water-check' | 'tanker' | 'service-guide' | 'guide-cover' | 'fuel-nozzle' | 'storage-tanks' | 'paperwork' | 'service-office' | 'safety-kit' | 'kavach-shield' | 'welcome-team' | 'pump-construction' | 'account-lock' | 'learning-guides' | 'help-team' | 'forecourt-team'
  | 'pastel-water' | 'pastel-stock' | 'pastel-credit' | 'pastel-tanker' | 'pastel-order'
  | 'pastel-density' | 'pastel-receipt' | 'pastel-document' | 'pastel-supply'
  | 'pastel-announcement' | 'pastel-drill' | 'pastel-kavach' | 'warrior-avatar' | 'credit-desk' | 'plan-lorry' | 'supply-depot' | 'claim-pump' | 'order-hero' | 'density-hero' | 'ttack-hero' | 'paper-hero' | 'ledger-hero' | 'duotp-hero' | 'decl-hero' | 'audit-hero' | 'welcome-forecourt' | 'team-hero' | 'chatinfo-team' | 'ids-vault' | 'complaint-engineer' | 'darpan-hero' | 'darpan-feedback' | 'doc-send' | 'letter-sign' | 'outlet-pin' | 'complaint-tools' | 'permit-tools' | 'setup-bill' | 'setup-company' | 'account-key' | 'chats-hero' | 'help-hero' | 'reports-hero' | 'totals-hero' | 'drill-hero' | 'density-sheet' | 'order-sheet' | 'warriors-hero' | 'newpump-hero' | 'switch-hero' | 'washroom-hero' | 'washroom-outside' | 'washroom-inside' | 'hisaab-hero';

export function SceneArt({
  subject,
  className,
  priority = false,
  sizes = '(max-width: 600px) 50vw, 300px',
}: {
  subject: SceneSubject;
  className?: string;
  priority?: boolean;
  /** How wide it is drawn, so the phone downloads the small copy where it is shown small (lib/art). */
  sizes?: string;
}) {
  return (
    <img
      className={className}
      src={sceneUrl(subject)}
      srcSet={sceneSrcSet(subject) || undefined}
      sizes={sizes}
      alt=""
      decoding="async"
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      data-wait=""
      onLoad={pictureArrived}
      onError={pictureArrived}
    />
  );
}
