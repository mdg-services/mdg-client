import type { CSSProperties, ReactNode } from 'react';

/*
 * The pieces every loading screen is drawn with: a soft block where a picture, a line of
 * words or a button will be, with a light sweep running across it.
 *
 * Kept free of the app's aliases, translations and stylesheets on purpose: the build also
 * draws the opening screens from these (vite.config.ts, bootSkeleton) and writes them into
 * index.html, so the phone shows the page's shape before any code has arrived. The look is
 * in skeleton.css, which is part of the first stylesheet.
 */

type Size = number | string;
const px = (v: Size | undefined) => (typeof v === 'number' ? `${v}px` : v);

/** One block. Width and height in px (numbers) or any CSS length. */
export function Bone({ w, h, r, className, style }: { w?: Size; h?: Size; r?: Size; className?: string; style?: CSSProperties }) {
  return (
    <span
      className={className ? `bone ${className}` : 'bone'}
      style={{ width: px(w), height: px(h), borderRadius: px(r), ...style }}
    />
  );
}

/** A round block: an avatar or a round button. */
export function BoneCircle({ size, className }: { size: number; className?: string }) {
  return <Bone w={size} h={size} r="50%" className={className} />;
}

/**
 * Lines of words: each width in the list is one line. `h` is the line's height, `gap` the
 * space between lines.
 */
export function BoneLines({ widths, h = 12, gap = 7, className }: { widths: Size[]; h?: number; gap?: number; className?: string }) {
  return (
    <span className={className ? `bone-lines ${className}` : 'bone-lines'} style={{ gap }}>
      {widths.map((w, i) => (
        <Bone key={i} w={w} h={h} r={h / 2} />
      ))}
    </span>
  );
}

/** A card frame in the app's card look (white, hairline, rounded), holding bones. */
export function BoneCard({ children, className, style }: { children?: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={className ? `sk-card ${className}` : 'sk-card'} style={style}>
      {children}
    </div>
  );
}
