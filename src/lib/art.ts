/**
 * Every picture the app draws, as files the build fingerprints (`name-<hash>.ext` under /assets).
 *
 * WHY THROUGH THE BUILD AND NOT /public: a file in /public keeps its name for ever, so it had to be
 * served "check with the server before using" (max-age=0), and a reopened app spent a round trip on
 * every icon and illustration before it could show it. A fingerprinted file's name changes when its
 * picture does, so it is served "keep for a year, never ask again" (vercel.json, /assets).
 *
 * TWO FORMATS. Each picture exists as AVIF (about half the bytes) and as WebP. Android's WebView
 * and Chrome since version 85 and iPhones since iOS 16 draw AVIF; older phones get the WebP. Which
 * one a phone can draw is checked once (`artFormatReady`, before the first screen) and remembered,
 * so the screens use plain <img> and their layout is untouched. Made by scripts/encode-art.py.
 *
 * TWO SIZES where a picture is shown both large and small (`srcSet` + `sizes`): the phone picks
 * the file its screen needs, so a 44 px avatar no longer downloads a 360 px picture.
 */
type Files = Record<string, string>;
const files = {
  icons: { webp: import.meta.glob<string>('../assets/art/icons/*.webp', { eager: true, query: '?url', import: 'default' }), avif: import.meta.glob<string>('../assets/art/icons/*.avif', { eager: true, query: '?url', import: 'default' }) },
  iconsSmall: { webp: import.meta.glob<string>('../assets/art/icons/small/*.webp', { eager: true, query: '?url', import: 'default' }), avif: import.meta.glob<string>('../assets/art/icons/small/*.avif', { eager: true, query: '?url', import: 'default' }) },
  scenes: { webp: import.meta.glob<string>('../assets/art/mobile/*.webp', { eager: true, query: '?url', import: 'default' }), avif: import.meta.glob<string>('../assets/art/mobile/*.avif', { eager: true, query: '?url', import: 'default' }) },
  scenesSmall: { webp: import.meta.glob<string>('../assets/art/mobile/small/*.webp', { eager: true, query: '?url', import: 'default' }), avif: import.meta.glob<string>('../assets/art/mobile/small/*.avif', { eager: true, query: '?url', import: 'default' }) },
  tabs: { webp: import.meta.glob<string>('../assets/art/tabs/*.webp', { eager: true, query: '?url', import: 'default' }), avif: import.meta.glob<string>('../assets/art/tabs/*.avif', { eager: true, query: '?url', import: 'default' }) },
};

function byName(found: Files): Files {
  return Object.fromEntries(Object.entries(found).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.')), url]));
}
type Set = { webp: Files; avif: Files };
const sets = Object.fromEntries(Object.entries(files).map(([k, v]) => [k, { webp: byName(v.webp), avif: byName(v.avif) }])) as Record<keyof typeof files, Set>;

/* ── Which format this phone draws ─────────────────────────────────────── */

const SAVED = 'dk:art-avif';
/** A 2x2 AVIF: if the phone can decode it, it can decode them all. */
const PROBE = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAJAAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAgAAAAIAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAALG1kYXQSAAoIGAA2iAhoNCAyFheHh4YhhJJJPkAAAJA+bMNYwo9hidA=';

function saved(): boolean | null {
  try {
    const v = window.localStorage.getItem(SAVED);
    return v === '1' ? true : v === '0' ? false : null;
  } catch {
    return null;
  }
}

let avif = typeof window === 'undefined' ? false : (saved() ?? false);
let checked = typeof window === 'undefined' ? true : saved() !== null;

/**
 * Find out, once per phone, whether it draws AVIF. Answers at once from the remembered answer;
 * the first time it decodes a 2x2 test picture (a few milliseconds), and gives up on AVIF if
 * that takes longer than a quarter of a second.
 */
export function artFormatReady(): Promise<void> {
  if (checked) return Promise.resolve();
  return new Promise((resolve) => {
    const done = (ok: boolean) => {
      if (checked) return;
      checked = true;
      avif = ok;
      try {
        window.localStorage.setItem(SAVED, ok ? '1' : '0');
      } catch {
        // Storage off: ask again next time.
      }
      resolve();
    };
    const img = new Image();
    img.onload = () => done(img.width === 2);
    img.onerror = () => done(false);
    window.setTimeout(() => done(false), 250);
    img.src = PROBE;
  });
}

function pick(set: Set, name: string): string {
  return (avif ? set.avif[name] : undefined) ?? set.webp[name] ?? '';
}

/* ── Lookups ─────────────────────────────────────────────────────────── */

/** The 3D pictures for services, tasks and settings, one per thing, used everywhere it shows. */
export const ICON_ART = [
  'calendar', 'clock', 'info', 'credit-limit', 'money-out', 'money-in', 'tanker', 'flag', 'tag', 'rupee',
  'history', 'all-reports', 'exit-door', 'privacy-shield',
  'nozzle-diesel', 'nozzle-petrol', 'nozzle-xp95',
  'deposit-overdue', 'limit-bank', 'used-coins', 'left-wallet',
  'deposit-passed', 'deposit-today', 'deposit-due', 'deposit-advance', 'deposit-paid', 'credit-locked',
  'stock-old', 'stock-water', 'stock-low', 'stock-gauge-off', 'stock-size-unknown', 'stock-days-left',
  'badge-old', 'badge-water', 'badge-low', 'badge-gauge-off', 'badge-size',
  'plan-order-now', 'plan-order-today', 'plan-no-order', 'plan-old', 'plan-depot-closed', 'plan-on-the-way',
  'plan-deposit-needed', 'plan-credit-enough', 'plan-at-minimum', 'plan-few-days',
  'supply-otp', 'supply-drill', 'supply-automation', 'supply-sdms', 'supply-tank-data', 'supply-electrical', 'supply-pump-auto',
  'drill-chief', 'drill-clear', 'drill-duration', 'drill-filed', 'drill-fire-team', 'drill-fire', 'drill-level', 'drill-officer',
  'drill-people', 'drill-photos', 'drill-portal', 'drill-report', 'drill-siren', 'drill-start', 'drill-approved', 'drill-checking',
  'drill-electric', 'drill-emergency', 'drill-explosion', 'drill-guard', 'drill-injury', 'drill-leak', 'drill-medical', 'drill-mutual',
  'drill-natural', 'drill-others', 'drill-returned', 'drill-security', 'drill-short', 'drill-site', 'drill-spill', 'drill-vehicle',
  'claim-amount', 'claim-dispenser', 'claim-filed', 'claim-nozzle-blue', 'claim-nozzle-green', 'claim-nozzles', 'claim-year',
  'order-assigned', 'order-day', 'order-number', 'order-source', 'order-step-assigned', 'order-step-delivered', 'order-step-loaded',
  'order-step-placed', 'order-total',
  'order-placing', 'order-waiting', 'order-loaded', 'order-delivered', 'order-refused', 'order-cancelled', 'order-not-placed',
  'order-closed', 'order-credit', 'order-changed', 'tt-arrived', 'tt-short', 'tt-fine', 'tt-marked', 'tt-invoice', 'tt-register',
  'tt-team', 'tt-note', 'tt-phone',
  'hisaab', 'hisaab-ok', 'hisaab-short', 'hisaab-over', 'hisaab-was', 'hisaab-came', 'hisaab-should', 'hisaab-left', 'hisaab-tanker', 'hisaab-method', 'hisaab-tip',
  'paper-attention', 'paper-tanker', 'paper-fitness', 'paper-insurance', 'paper-peso', 'paper-renew', 'paper-permit', 'paper-puc',
  'paper-calibration', 'paper-made', 'paper-other', 'paper-outlet', 'paper-fine',
  'duotp-ecal', 'duotp-pulsar', 'duotp-part', 'duotp-other', 'duotp-cert', 'duotp-report', 'duotp-filed', 'duotp-open', 'duotp-stopped',
  'decl-filed', 'decl-washroom', 'decl-trophy',
  'audit-filed', 'audit-item', 'audit-nothing', 'audit-partly', 'audit-failed',
  'auth-signin', 'auth-register', 'auth-forgot', 'field-phone', 'field-lock', 'field-person', 'field-email', 'field-pin', 'auth-pump', 'auth-call',
  'team-owner', 'team-manager', 'team-invite', 'team-crown', 'team-clipboard', 'team-active', 'team-paused',
  'profile-phone', 'profile-email', 'profile-status', 'profile-chat', 'profile-pump',
  'chatinfo-folder', 'chatinfo-photo',
  'ids-safe', 'portal-app', 'portal-iras', 'portal-sdms', 'portal-wemmis',
  'permit-cert', 'permit-head', 'permit-letter', 'permit-more', 'permit-pdf', 'permit-toolbox', 'permit-wrench', 'permit-yes',
  'complaint-auto', 'complaint-camera', 'complaint-card', 'complaint-du', 'complaint-elec', 'complaint-head', 'complaint-next', 'complaint-other', 'complaint-tank',
  'darpan-a', 'darpan-b', 'darpan-c', 'darpan-carried', 'darpan-ok', 'darpan-pending', 'darpan-shots',
  'doc-missing', 'letter-preview', 'outlet-address', 'outlet-name', 'outlet-oil', 'outlet-sap',
  'ids-refused',
  'bill-doc', 'bill-due', 'bill-paid', 'bill-pending',
  'autopay-amount', 'autopay-failed', 'autopay-info', 'autopay-next', 'autopay-on', 'autopay-setting', 'autopay-stop', 'autopay-through',
  'setup-drop', 'setup-gst', 'setup-house', 'setup-pin', 'setup-shop', 'setup-state',
  'acct-bin', 'acct-key',   'chat-managers', 'chat-owner',
  'help-play',
  'kavach-fire', 'kavach-fire-kit', 'kavach-forecourt', 'kavach-safety', 'kavach-target', 'kavach-task',
  'rep-mdg', 'rep-money', 'rep-safety', 'rep-sales', 'rep-stock', 'rep-tanker',
  'fuel-diesel', 'fuel-petrol',
  'photo-camera',
  'warrior-face', 'warriors-add', 'warriors-trophy', 'work-helped', 'work-ontime',
  'change-chat', 'change-coin', 'change-pause', 'field-barcode', 'field-pump', 'sale-tag', 'site-type',
  'decl-shield', 'news-globe',
  'attach-camera', 'attach-doc', 'attach-gallery', 'chat-camera', 'chat-clip',
  'ask-bubble', 'leave-cal', 'plan-calendar', 'plan-info', 'plan-open-pump', 'plan-shield', 'plan-switch', 'plan-tag', 'q-highway', 'q-land', 'q-licence', 'q-oilco', 'remove-bin', 'role-vest', 'save-tick', 'stage-flag',
  'save-down',
  'info-bubble', 'pump-pick', 'pumps-head', 'react-thumb', 'sent-plane',
  'battery-phone', 'bell-off', 'kept-shield', 'reset-lock', 'step-battery', 'step-bell', 'step-gear', 'wifi-off',
  'ticket-clock', 'write-pencil',
  'menu-media', 'menu-search',
  'doc-pdf',
  'lang-globe', 'reload-phone', 'send-mail', 'send-wa',
  'recover-lock',
  'voice-mic',
  'bill-note', 'mic-ask', 'mic-off', 'setup-rocket',
  'welcome-run', 'welcome-open', 'welcome-globe',
  'ledger-out', 'ledger-in', 'ledger-interest', 'ledger-fee', 'ledger-commission', 'ledger-recovery', 'ledger-reversal', 'ledger-unknown',
  'density-arrived', 'density-jar', 'density-qty', 'density-tank',
  'supply-gate-wait', 'supply-at-risk', 'supply-otp-alert', 'supply-drill-alert', 'supply-all-fine',
  'account-password', 'all-services', 'battery-guide', 'calibration-subsidy', 'credit-dod', 'daily-sales',
  'declaration-filed', 'electrical-audit', 'fuel-order', 'help', 'ids-passwords', 'language',
  'maintenance-complaint', 'mock-drill', 'new-pump-plan', 'news-from-mdg', 'next-tanker-plan', 'notifications',
  'other-ledger-entries', 'papers-running-out', 'payments-bills', 'photo-needed', 'portal-login-password',
  'profile-you', 'pump-details', 'reports', 'setup-steps', 'sign-a-letter', 'stock-variation', 'switch-pump',
  'tank-stock', 'tanker-density', 'team-owners-managers', 'warriors', 'water-checks', 'work-permit',
] as const;
export type IconArt = (typeof ICON_ART)[number];

export function iconUrl(name: IconArt): string {
  return pick(sets.icons, name);
}

/** Both sizes of one 3D picture as a `srcset` (104 px and 176 px wide). */
export function iconSrcSet(name: IconArt): string {
  const small = pick(sets.iconsSmall, name);
  const large = pick(sets.icons, name);
  return [small ? `${small} 104w` : '', large ? `${large} 176w` : ''].filter(Boolean).join(', ');
}

export function sceneUrl(name: string): string {
  return pick(sets.scenes, name);
}

/** An illustration at 200 px and at full size (about 360 to 512 px) as a `srcset`. */
export function sceneSrcSet(name: string): string {
  const small = pick(sets.scenesSmall, name);
  const large = pick(sets.scenes, name);
  return small && large ? `${small} 200w, ${large} 512w` : '';
}

export function tabUrl(name: 'today' | 'chats' | 'reports' | 'kavach'): string {
  return pick(sets.tabs, name);
}
