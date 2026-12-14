import type { IconArt } from '@/lib/art';

/**
 * A Kavach task's 3D picture (owner's design, 15 Dec 2026). Tasks are written by MDG, so the picture is chosen from
 * the words of the task's code: fire equipment, the forecourt, safety kit; any other task gets the checklist.
 */
export function kavachArt(code: string): IconArt {
  const k = code.toLowerCase();
  if (/fire|extinguish/.test(k)) return 'kavach-fire';
  if (/forecourt|canopy|driveway/.test(k)) return 'kavach-forecourt';
  if (/safety|ppe|helmet|glove/.test(k)) return 'kavach-safety';
  return 'kavach-task';
}
