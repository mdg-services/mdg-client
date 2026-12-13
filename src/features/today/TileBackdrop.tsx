import type { TileSlotId } from './todayView';

/**
 * The soft drawing behind a pump card's corner, one per kind of figure: a golden pour for stock,
 * green hills for the variation, ripples with a drop for water, bars for sales. They are drawn here
 * (a few hundred bytes each, no download) and sit under the words; coins and the tanker are pictures
 * and come from the card itself. Decoration only, so they are hidden from screen readers.
 */
export function TileBackdrop({ slot }: { slot: TileSlotId }) {
  if (slot === 'stock') {
    return (
      <svg className="mobile-today__backdrop" data-backdrop="oil" viewBox="0 0 120 100" preserveAspectRatio="xMaxYMax meet" aria-hidden focusable="false">
        <defs>
          <linearGradient id="today-oil" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffe597" />
            <stop offset=".55" stopColor="#f6b93a" />
            <stop offset="1" stopColor="#d98a0c" />
          </linearGradient>
        </defs>
        <path d="M120 8C96 8 82 24 78 44 74 64 58 82 20 100H120Z" fill="url(#today-oil)" />
        <path d="M120 24C102 28 92 42 90 58 88 72 78 86 54 100" fill="none" stroke="#fff6cf" strokeOpacity=".75" strokeWidth="3" strokeLinecap="round" />
        <circle cx="86" cy="10" r="3.2" fill="#f6c34a" />
        <circle cx="96" cy="2" r="1.8" fill="#f6c34a" />
      </svg>
    );
  }
  if (slot === 'variation') {
    return (
      <svg className="mobile-today__backdrop" data-backdrop="hills" viewBox="0 0 120 100" preserveAspectRatio="xMaxYMax slice" aria-hidden focusable="false">
        <path d="M0 100V62C22 36 42 56 62 44 80 33 96 42 120 26V100Z" fill="#c4ebd0" fillOpacity=".8" />
        <path d="M26 100C50 72 78 88 120 56V100Z" fill="#a4dcb5" fillOpacity=".75" />
      </svg>
    );
  }
  if (slot === 'water') {
    return (
      <svg className="mobile-today__backdrop" data-backdrop="ripple" viewBox="0 0 120 100" preserveAspectRatio="xMaxYMax meet" aria-hidden focusable="false">
        <g fill="none" stroke="#7fc4ee" strokeWidth="1.6">
          <ellipse className="mobile-today__ripple" cx="84" cy="80" rx="34" ry="9" strokeOpacity=".5" />
          <ellipse className="mobile-today__ripple" cx="84" cy="80" rx="22" ry="6" strokeOpacity=".7" />
          <ellipse className="mobile-today__ripple" cx="84" cy="80" rx="10" ry="3" strokeOpacity=".9" />
        </g>
        <circle cx="84" cy="38" r="4" fill="#7cc2ee" />
        <circle cx="84" cy="54" r="2.6" fill="#9ad3f4" />
      </svg>
    );
  }
  if (slot === 'sales') {
    return (
      <svg className="mobile-today__backdrop" data-backdrop="bars" viewBox="0 0 120 100" preserveAspectRatio="xMaxYMax meet" aria-hidden focusable="false">
        <g fill="#d9cdf6" fillOpacity=".8">
          <rect x="58" y="62" width="10" height="38" rx="3" />
          <rect x="72" y="48" width="10" height="52" rx="3" />
          <rect x="86" y="34" width="10" height="66" rx="3" />
          <rect x="100" y="16" width="10" height="84" rx="3" />
        </g>
      </svg>
    );
  }
  return null;
}
