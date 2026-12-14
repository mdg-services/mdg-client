import type { IconArt } from '@/lib/art';

/** The 3D nozzle for a fuel: green diesel, yellow petrol, pink XP95. */
export function nozzleOf(key: string): IconArt | undefined {
  return key === 'HSD' || key === 'XG' ? 'nozzle-diesel' : key === 'MS' ? 'nozzle-petrol' : key === 'XP' ? 'nozzle-xp95' : undefined;
}

/** The nozzle for a fuel, or the fuel-order picture when the fuel has none. */
export function fuelArt(key: string | null | undefined): IconArt {
  return (key ? nozzleOf(key) : undefined) ?? 'fuel-order';
}
