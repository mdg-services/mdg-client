import { sceneUrl, tabUrl } from '@/lib/art';

/**
 * Kavach's own mark: the shield around a pump with a green tick. One picture everywhere Kavach (the
 * inspection checklist) is shown: the bottom bar, the Kavach page, its empty states, and the Kavach
 * card and quick action on Today. The Dealer Kavach app logo (`BrandMark`) is a different thing and
 * stays as it is. Always beside Kavach's name, so it is decoration for screen readers.
 */
export function KavachMark({ size = 24, large = false, className }: { size?: number; large?: boolean; className?: string }) {
  return (
    <img
      src={large ? sceneUrl('kavach-mark') : tabUrl('kavach')}
      alt=""
      aria-hidden
      draggable={false}
      width={size}
      height={size}
      className={className}
      style={{ width: size, height: size, objectFit: 'contain', flex: 'none' }}
    />
  );
}
