import { iconSrcSet, iconUrl, type IconArt } from '@/lib/art';
import { pictureArrived } from '@/components/skeleton/pictureWait';

/**
 * One of the 3D pictures (lib/art), square, beside the thing's own words: decoration for
 * screen readers. The phone picks the file its screen needs (`srcset`), and after the first
 * visit it comes from the phone's own cache. Loaded straight away unless `lazy` (long lists,
 * the sideways quick-action row), because a picture that pops in late reads as a slow app.
 */
export function ArtIcon({ name, size = 28, className, lazy = false }: { name: IconArt; size?: number; className?: string; lazy?: boolean }) {
  return (
    <img
      src={iconUrl(name)}
      srcSet={iconSrcSet(name)}
      sizes={`${size}px`}
      loading={lazy ? 'lazy' : undefined}
      alt=""
      aria-hidden
      draggable={false}
      decoding="async"
      width={size}
      height={size}
      className={className}
      data-art={name}
      data-wait=""
      onLoad={pictureArrived}
      onError={pictureArrived}
      style={{ width: size, height: size, objectFit: 'contain', flex: 'none' }}
    />
  );
}
