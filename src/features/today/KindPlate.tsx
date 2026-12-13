import { ArtIcon } from '@/components/ArtIcon';
import { kindArt, kindStyle } from '@/features/reports/kindStyle';
import { cn } from '@/lib/cn';
import type { ReportKind } from '@dk/shared/types';

import { familyVar } from './familyColor';

const SIZES = {
  /** Tile header. */
  sm: { box: 'size-8 rounded-lg', icon: 18 },
  /** List rows. */
  md: { box: 'size-10 rounded-[10px]', icon: 20 },
  /** Alert cards. */
  lg: { box: 'size-12 rounded-xl', icon: 24 },
} as const;

/**
 * A service's identity on Today: its family colour as a solid plate with its own drawing in
 * white. The same plate sits on the tile, the alert, the done row and the report screen, so a
 * dealer learns "the navy one with the table is my sales report" once and finds it everywhere.
 * A family colour is never red, amber or green, so a plate can never be read as a status.
 */
export function KindPlate({ kind, size = 'md', className }: { kind: ReportKind; size?: keyof typeof SIZES; className?: string }) {
  const { Icon } = kindStyle(kind);
  const art = kindArt(kind);
  const s = SIZES[size];
  if (art) {
    // The 3D picture carries its own colour: a soft plate of the family colour under it.
    return (
      <span aria-hidden data-kind-plate={kind} className={cn('flex shrink-0 items-center justify-center', s.box, className)} style={{ backgroundColor: familyVar(kind, '-soft') }}>
        <ArtIcon name={art} size={Math.round(s.icon * 1.6)} />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      data-kind-plate={kind}
      className={cn('flex shrink-0 items-center justify-center text-white', s.box, className)}
      style={{ backgroundColor: familyVar(kind) }}
    >
      <Icon width={s.icon} height={s.icon} strokeWidth={1.75} />
    </span>
  );
}
