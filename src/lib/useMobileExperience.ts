import { useSyncExternalStore } from 'react';

import { isEmbedded } from './embedMode';
import { isNativeShell } from './nativeBridge';

const MOBILE_WIDTH = '(max-width: 767px)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia?.(MOBILE_WIDTH);
  if (!media) return () => {};
  if (media.addEventListener) {
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }
  media.addListener(onChange);
  return () => media.removeListener(onChange);
}

function mobile() {
  return !isEmbedded() && (isNativeShell() || !!window.matchMedia?.(MOBILE_WIDTH).matches);
}

export function useMobileExperience() {
  return useSyncExternalStore(subscribe, mobile, () => false);
}
