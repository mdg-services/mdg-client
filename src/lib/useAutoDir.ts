import { useLangStore } from '@/store/lang';
import { isRtl } from '@dk/shared/types';

/**
 * Whether the reader's language runs right to left (Urdu). The text-direction fixes (`dir="auto"` on
 * a line that may be English inside an Urdu screen) apply ONLY there: a left-to-right page draws
 * exactly the markup it always drew.
 */
export function useIsRtlLang(): boolean {
  return useLangStore((s) => isRtl(s.lang));
}

/** `'auto'` on a right-to-left page, `undefined` (no attribute at all) on every other. */
export function useAutoDir(): 'auto' | undefined {
  return useIsRtlLang() ? 'auto' : undefined;
}
