import * as React from 'react';

import { cn } from '@/lib/cn';

export interface AvatarProps {
  name?: string;
  src?: string | null;
  size?: number;
  className?: string;
}

function initials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? '').join('') || '?';
}

/**
 * The default picture of a person with no photo: their initials on a colour that
 * comes from their name, so the same person always has the same colour and two
 * people in a list are told apart. White text on every one of them.
 */
const DEFAULT_COLOURS = [
  'bg-[#0f766e]',
  'bg-[#1d4ed8]',
  'bg-[#7c3aed]',
  'bg-[#be185d]',
  'bg-[#b45309]',
  'bg-[#15803d]',
  'bg-[#475569]',
  'bg-[#c2410c]',
];

function colourFor(name: string): string {
  let h = 0;
  for (const ch of name.trim().toLowerCase()) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return DEFAULT_COLOURS[h % DEFAULT_COLOURS.length]!;
}

export function Avatar({ name, src, size = 36, className }: AvatarProps) {
  // A photo that will not load (an expired link, no signal) falls back to the
  // default picture instead of showing a broken image.
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [src]);
  const photo = src && !failed ? src : null;
  const named = !!name?.trim();
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-medium select-none',
        photo || !named ? 'bg-surface-2 text-text-muted' : cn(colourFor(name!), 'text-white'),
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.36) }}
      aria-label={name}
    >
      {photo ? (
        // Decorative: the wrapping span already carries the name as aria-label.
        <img
          src={photo}
          alt=""
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{initials(name)}</span>
      )}
    </span>
  );
}
