import type { IconArt } from '@/lib/art';

import type { LoginPortal } from './types';

/** Each portal's own 3D picture (owner's design, 14 Dec 2026); a portal without one gets the padlock. */
export function portalArt(portal: LoginPortal): IconArt {
  if (portal === 'sdms' || portal === 'sdmsOld') return 'portal-sdms';
  if (portal === 'iras') return 'portal-iras';
  if (portal === 'wemmis') return 'portal-wemmis';
  return 'ids-safe';
}
