import { sceneUrl } from '@/lib/art';

export type SceneSubject = 'forecourt' | 'fuel-stock' | 'ledger' | 'water-check' | 'tanker' | 'service-guide' | 'guide-cover' | 'fuel-nozzle' | 'storage-tanks' | 'paperwork' | 'service-office' | 'safety-kit' | 'kavach-shield' | 'welcome-team' | 'pump-construction' | 'account-lock' | 'learning-guides' | 'help-team' | 'forecourt-team'
  | 'pastel-water' | 'pastel-stock' | 'pastel-credit' | 'pastel-tanker' | 'pastel-order'
  | 'pastel-density' | 'pastel-receipt' | 'pastel-document' | 'pastel-supply'
  | 'pastel-announcement' | 'pastel-drill' | 'warrior-avatar';

export function SceneArt({
  subject,
  className,
  priority = false,
}: {
  subject: SceneSubject;
  className?: string;
  priority?: boolean;
}) {
  return (
    <img
      className={className}
      src={sceneUrl(subject)}
      alt=""
      decoding="async"
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
    />
  );
}
