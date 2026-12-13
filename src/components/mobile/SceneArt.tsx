export type SceneSubject = 'forecourt' | 'fuel-stock' | 'ledger' | 'water-check' | 'tanker' | 'service-guide' | 'guide-cover';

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
      src={`/artwork/mobile/${subject}.webp`}
      alt=""
      decoding="async"
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
    />
  );
}
