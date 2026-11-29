import { create } from 'zustand';

import { DEALER_LANGS, enabledDealerLangs, isDealerLang, type DealerLang } from '@dk/shared/types';

/**
 * Which languages the picker offers right now. The server owns the kill switch
 * (`DEALER_LANGS_ENABLED`, ADR 0062) and says so through `GET /v1/languages`; until it
 * has answered — or when it cannot (an older server, no network) — every language is
 * offered, and the server refuses a switched-off one when it is saved. The three base
 * languages are always on.
 */
interface EnabledState {
  enabled: readonly DealerLang[];
  setEnabled: (list: unknown) => void;
}

export const useEnabledLangsStore = create<EnabledState>((set) => ({
  enabled: DEALER_LANGS,
  setEnabled: (list) => {
    if (!Array.isArray(list)) return;
    const known = list.filter(isDealerLang);
    if (known.length === 0) return;
    set({ enabled: enabledDealerLangs(known) });
  },
}));

/** The languages to list in a picker. */
export function useEnabledLangs(): readonly DealerLang[] {
  return useEnabledLangsStore((s) => s.enabled);
}
