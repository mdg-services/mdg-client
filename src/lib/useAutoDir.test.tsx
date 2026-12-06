import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { useLangStore } from '@/store/lang';

import { useAutoDir, useIsRtlLang } from './useAutoDir';

afterEach(() => useLangStore.setState({ lang: 'en', explicit: false }));

describe('the direction fixes belong to right-to-left languages only', () => {
  it.each(['hi', 'hl', 'en', 'bn', 'mr', 'te', 'ta', 'gu', 'kn', 'or', 'ml', 'pa'] as const)(
    '%s draws no direction attribute',
    (lang) => {
      useLangStore.setState({ lang, explicit: true });
      expect(renderHook(() => useAutoDir()).result.current).toBeUndefined();
      expect(renderHook(() => useIsRtlLang()).result.current).toBe(false);
    },
  );

  it('Urdu reads each line from its own side', () => {
    useLangStore.setState({ lang: 'ur', explicit: true });
    expect(renderHook(() => useAutoDir()).result.current).toBe('auto');
    expect(renderHook(() => useIsRtlLang()).result.current).toBe(true);
  });
});
