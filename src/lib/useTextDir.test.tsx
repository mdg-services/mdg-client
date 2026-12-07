import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { useLangStore } from '@/store/lang';

import { useIsRtlLang } from './useTextDir';

afterEach(() => useLangStore.setState({ lang: 'en', explicit: false }));

describe('the direction fixes belong to right-to-left languages only', () => {
  it.each(['hi', 'hl', 'en', 'bn', 'mr', 'te', 'ta', 'gu', 'kn', 'or', 'ml', 'pa'] as const)('%s is left to right', (lang) => {
    useLangStore.setState({ lang, explicit: true });
    expect(renderHook(() => useIsRtlLang()).result.current).toBe(false);
  });
  it('Urdu is right to left', () => {
    useLangStore.setState({ lang: 'ur', explicit: true });
    expect(renderHook(() => useIsRtlLang()).result.current).toBe(true);
  });
});
