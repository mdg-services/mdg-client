/**
 * Every picture the app draws, as files the build fingerprints (`name-<hash>.webp` under /assets).
 *
 * WHY THROUGH THE BUILD AND NOT /public: a file in /public keeps its name for ever, so it had to be
 * served "check with the server before using" (max-age=0), and a reopened app spent a round trip on
 * every icon and illustration before it could show it: 11 of them on Today, 0.1 to 0.4 s each on a
 * phone network. A fingerprinted file's name changes when its picture does, so it is served
 * "keep for a year, never ask again" (vercel.json, /assets): after the first visit every picture
 * comes from the phone itself. Small ones are inlined into the code by the build.
 */
const icons = import.meta.glob<string>('../assets/art/icons/*.webp', { eager: true, query: '?url', import: 'default' });
// The same pictures at 104 px, for the places that show them at 34 px or less.
const smallIcons = import.meta.glob<string>('../assets/art/icons/small/*.webp', { eager: true, query: '?url', import: 'default' });
const scenes = import.meta.glob<string>('../assets/art/mobile/*.webp', { eager: true, query: '?url', import: 'default' });
const tabs = import.meta.glob<string>('../assets/art/tabs/*.webp', { eager: true, query: '?url', import: 'default' });

function byName(files: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -'.webp'.length), url]));
}

const ICONS = byName(icons);
const SMALL_ICONS = byName(smallIcons);
const SCENES = byName(scenes);
const TABS = byName(tabs);

/** The 3D pictures for services, tasks and settings, one per thing, used everywhere it shows. */
export const ICON_ART = [
  'account-password', 'all-services', 'battery-guide', 'calibration-subsidy', 'credit-dod', 'daily-sales',
  'declaration-filed', 'electrical-audit', 'fuel-order', 'help', 'ids-passwords', 'language',
  'maintenance-complaint', 'mock-drill', 'new-pump-plan', 'news-from-mdg', 'next-tanker-plan', 'notifications',
  'other-ledger-entries', 'papers-running-out', 'payments-bills', 'photo-needed', 'portal-login-password',
  'profile-you', 'pump-details', 'reports', 'setup-steps', 'sign-a-letter', 'stock-variation', 'switch-pump',
  'tank-stock', 'tanker-density', 'team-owners-managers', 'warriors', 'water-checks', 'work-permit',
] as const;
export type IconArt = (typeof ICON_ART)[number];

export function iconUrl(name: IconArt): string {
  return ICONS[name] ?? '';
}

/**
 * Both sizes of one picture as a `srcset`, so the phone downloads the one its screen needs:
 * the 104 px file for a small icon on a 3x screen, the 176 px one for a large one.
 */
export function iconSrcSet(name: IconArt): string {
  const small = SMALL_ICONS[name];
  const large = ICONS[name];
  return [small ? `${small} 104w` : '', large ? `${large} 176w` : ''].filter(Boolean).join(', ');
}

export function sceneUrl(name: string): string {
  return SCENES[name] ?? '';
}

export function tabUrl(name: 'today' | 'chats' | 'reports' | 'kavach'): string {
  return TABS[name] ?? '';
}
