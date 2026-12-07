import { isRtl } from '@dk/shared/types';

import { useLangStore } from '@/store/lang';

/**
 * Whether the reader's language runs right to left (Urdu). The text-direction fixes (`dirFor` in
 * `textDir.ts`) apply ONLY there: a left-to-right page draws exactly the markup it always drew.
 */
export function useIsRtlLang(): boolean {
  return useLangStore((s) => isRtl(s.lang));
}
