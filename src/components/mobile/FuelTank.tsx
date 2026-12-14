import { useEffect, useId, useRef, useState, type CSSProperties, type ReactElement } from 'react';

import { ArtIcon } from '@/components/ArtIcon';

import './fuelTank.css';

/**
 * A horizontal fuel tank drawn in SVG that IS the stock gauge (owner's Stock check design, 14 Dec 2026):
 * a glass body between silver end caps, the fuel inside filled to its level, two soft waves on
 * its surface and the fill percentage in the middle.
 *
 * - The level comes from the volume: the tank is read as a horizontal cylinder, so 50% of the
 *   litres sits at half height but 10% sits lower than a tenth of the height ({@link levelOf}).
 * - `state`: `ok` and `low` draw fuel (low adds an amber rim and the low line); `none` (the gauge
 *   is not sending) and `unknown` (no tank size) draw no fuel at all, never an empty tank, and
 *   carry their own picture in the middle instead of a percentage.
 * - `old` greys the colours for a reading that is out of date.
 * - It rises to its level the first time it is seen, pauses its waves off screen, and keeps still
 *   for readers who asked for less motion.
 */
export type FuelTankState = 'ok' | 'low' | 'none' | 'unknown';
export type FuelTankFuel = 'diesel' | 'petrol' | 'other';

const VIEW_W = 260;
const VIEW_H = 100;
/** The inside of the glass, where fuel can be. */
const IN = { x: 12, y: 18, w: 236, h: 60, r: 22 } as const;
/** The casing round the glass. */
const BODY = { x: 4, y: 11, w: 252, h: 74, r: 30 } as const;

/**
 * Height of the fuel (0..1 of the tank's inside height) for a fill (0..1 of its volume), in a
 * horizontal cylinder: the volume fraction of a level h is (θ − sin θ) / 2π, where θ is the
 * angle the fuel's surface makes at the centre and h = (1 − cos(θ/2)) / 2. Solved by halving.
 */
export function levelOf(fill: number): number {
  const f = Math.max(0, Math.min(1, fill));
  if (f === 0 || f === 1) return f;
  let lo = 0;
  let hi = 2 * Math.PI;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if ((mid - Math.sin(mid)) / (2 * Math.PI) < f) lo = mid;
    else hi = mid;
  }
  return (1 - Math.cos((lo + hi) / 4)) / 2;
}

/** One wave across twice the tank's width, so sliding it by half loops without a seam. */
function wavePath(amp: number, len: number): string {
  const w = VIEW_W * 2;
  let d = `M0 ${amp}`;
  for (let x = 0; x < w; x += len) d += ` q ${len / 4} ${-amp} ${len / 2} 0 t ${len / 2} 0`;
  return `${d} V ${VIEW_H} H 0 Z`;
}
const WAVE_A = wavePath(4.2, 64);
const WAVE_B = wavePath(3.4, 46);

export function FuelTank({
  fill,
  fuel,
  state = 'ok',
  old = false,
  estimated = false,
  lowLine = null,
  water = false,
  size = 'md',
  label,
}: {
  /** 0..1 of the tank's capacity; null when there is no level to draw. */
  fill: number | null;
  fuel: FuelTankFuel;
  state?: FuelTankState;
  old?: boolean;
  /** The size is an estimate: the percentage reads "≈62%". */
  estimated?: boolean;
  /** 0..1 of capacity where the tank counts as low; drawn as a dashed line. */
  lowLine?: number | null;
  /** The gauge saw water: a thin blue layer under the fuel (its size is not to scale). */
  water?: boolean;
  size?: 'sm' | 'md';
  /** What the tank says aloud ("Tank 4, 6,200 litres, 62 percent"). */
  label: string;
}): ReactElement {
  const uid = useId().replace(/:/g, '');
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      setOnScreen(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => {
      const visible = !!entry?.isIntersecting;
      setOnScreen(visible);
      if (visible) setSeen(true);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const fuelShown = (state === 'ok' || state === 'low') && fill !== null;
  const pct = fill === null ? null : Math.round(fill * 100);
  const level = fuelShown ? levelOf(Math.min(fill, 1)) : 0;
  const surface = IN.y + IN.h * (1 - level);
  // The low line shows only on a tank that is low, where it explains the amber rim.
  const low = state === 'low' && lowLine !== null && lowLine > 0 && lowLine < 1 ? IN.y + IN.h * (1 - levelOf(lowLine)) : null;
  // The words sit on the fuel when the fuel covers the middle, else on the glass.
  const onFuel = level > 0.5;
  // On the fuel, the percentage sits in the middle of the fuel, below its waves; else in the middle of the tank.
  const pctTop = onFuel ? ((surface + 3 + IN.y + IN.h) / 2 / VIEW_H) * 100 : 48;

  return (
    <div
      ref={ref}
      className="fuel-tank"
      data-size={size}
      data-fuel={fuel}
      data-state={state}
      data-old={old || undefined}
      data-seen={seen || undefined}
      data-play={onScreen || undefined}
      role="img"
      aria-label={label}
      style={{ '--rise': `${IN.h * level}px` } as CSSProperties}
    >
      <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={`metal-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f4f6f9" />
            <stop offset=".45" stopColor="#c3cad4" />
            <stop offset="1" stopColor="#8d96a4" />
          </linearGradient>
          <linearGradient id={`cap-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#9aa3b1" />
            <stop offset=".35" stopColor="#eef1f5" />
            <stop offset="1" stopColor="#b9c0cb" />
          </linearGradient>
          <linearGradient id={`capL-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbfcfd" />
            <stop offset=".45" stopColor="#c9d0da" />
            <stop offset="1" stopColor="#8b94a3" />
          </linearGradient>
          <linearGradient id={`capR-${uid}`} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e9edf2" />
            <stop offset=".5" stopColor="#bcc4cf" />
            <stop offset="1" stopColor="#848d9c" />
          </linearGradient>
          <linearGradient id={`glass-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity=".92" />
            <stop offset=".6" stopColor="#eef2f8" stopOpacity=".8" />
            <stop offset="1" stopColor="#dde4ee" stopOpacity=".9" />
          </linearGradient>
          <linearGradient id={`fuel-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="fuel-tank__fuel-top" />
            <stop offset="1" className="fuel-tank__fuel-deep" />
          </linearGradient>
          <pattern id={`hatch-${uid}`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
            <rect width="10" height="10" fill="#eceff4" />
            <rect width="5" height="10" fill="#dfe3ea" />
          </pattern>
          <clipPath id={`inside-${uid}`}>
            <rect x={IN.x} y={IN.y} width={IN.w} height={IN.h} rx={IN.r} />
          </clipPath>
        </defs>

        {/* feet and the hatch on top */}
        <rect x="52" y="80" width="24" height="17" rx="3" fill={`url(#metal-${uid})`} />
        <rect x="184" y="80" width="24" height="17" rx="3" fill={`url(#metal-${uid})`} />
        <rect x="118" y="2" width="24" height="9" rx="2.5" fill={`url(#metal-${uid})`} stroke="#8d96a4" strokeWidth="1" />
        <rect x="122" y="9" width="16" height="4" fill="#a9b1bd" />

        {/* casing, glass and fuel */}
        <rect x={BODY.x} y={BODY.y} width={BODY.w} height={BODY.h} rx={BODY.r} fill={`url(#metal-${uid})`} />
        <rect x={IN.x} y={IN.y} width={IN.w} height={IN.h} rx={IN.r} fill={`url(#glass-${uid})`} />
        <g clipPath={`url(#inside-${uid})`}>
          {state === 'none' ? <rect x={IN.x} y={IN.y + IN.h * 0.45} width={IN.w} height={IN.h} fill={`url(#hatch-${uid})`} /> : null}
          {fuelShown ? (
            <g className="fuel-tank__fuel">
              <g transform={`translate(0 ${surface - 4})`}>
                {/* the surface rises and falls a little while the waves run across it */}
                <g className="fuel-tank__surface">
                  <path className="fuel-tank__wave fuel-tank__wave--back" d={WAVE_B} />
                  <path className="fuel-tank__wave fuel-tank__wave--front" d={WAVE_A} fill={`url(#fuel-${uid})`} />
                </g>
              </g>
              {/* gloss just under the surface */}
              <rect x={IN.x} y={surface + 4} width={IN.w} height="5" fill="#fff" opacity=".18" />
              {/* bubbles that float up through the fuel and fade before the surface */}
              {level > 0.2 ? (
                <g className="fuel-tank__bubbles" fill="#fff">
                  {[[96, 1.7, 0], [150, 1.2, 2.2], [190, 1.5, 4.1], [124, 1, 5.6]].map(([x, r, delay]) => (
                    <circle
                      key={x}
                      className="fuel-tank__bubble"
                      cx={x}
                      cy={IN.y + IN.h - 5}
                      r={r}
                      style={{ '--lift': `${-(IN.y + IN.h - 5 - surface - 7)}px`, animationDelay: `${delay}s` } as CSSProperties}
                    />
                  ))}
                </g>
              ) : null}
            </g>
          ) : null}
          {water && fuelShown ? <rect className="fuel-tank__water" x={IN.x} y={IN.y + IN.h - 3.5} width={IN.w} height="3.5" /> : null}
          {low !== null && fuelShown ? <line className="fuel-tank__low" x1={IN.x + 30} x2={IN.x + IN.w - 30} y1={low} y2={low} /> : null}
          {/* glass shine along the top and down the left */}
          <rect x="44" y="21" width="172" height="5" rx="2.5" fill="#fff" opacity=".65" />
          <rect x="44" y="72" width="172" height="3" rx="1.5" fill="#fff" opacity=".25" />
          <rect x="56" y="22" width="6" height="52" rx="3" fill="#fff" opacity=".32" />
          <rect x="67" y="24" width="2.5" height="48" rx="1.25" fill="#fff" opacity=".25" />
        </g>

        {/* silver domed ends, each with a highlight and a double seam */}
        <path d={`M38 ${BODY.y} H${BODY.x + BODY.r} A${BODY.r} ${BODY.r} 0 0 0 ${BODY.x} ${BODY.y + BODY.r} V${BODY.y + BODY.h - BODY.r} A${BODY.r} ${BODY.r} 0 0 0 ${BODY.x + BODY.r} ${BODY.y + BODY.h} H38 Z`} fill={`url(#capL-${uid})`} />
        <path d={`M222 ${BODY.y} H${BODY.x + BODY.w - BODY.r} A${BODY.r} ${BODY.r} 0 0 1 ${BODY.x + BODY.w} ${BODY.y + BODY.r} V${BODY.y + BODY.h - BODY.r} A${BODY.r} ${BODY.r} 0 0 1 ${BODY.x + BODY.w - BODY.r} ${BODY.y + BODY.h} H222 Z`} fill={`url(#capR-${uid})`} />
        <ellipse cx="18" cy="32" rx="5" ry="12" fill="#fff" opacity=".75" />
        <ellipse cx="242" cy="32" rx="3.5" ry="10" fill="#fff" opacity=".45" />
        <g stroke="#a3abb8" strokeWidth="1.3">
          <line x1="38" y1={BODY.y + 1} x2="38" y2={BODY.y + BODY.h - 1} />
          <line x1="42" y1={BODY.y + 2} x2="42" y2={BODY.y + BODY.h - 2} opacity=".55" />
          <line x1="222" y1={BODY.y + 1} x2="222" y2={BODY.y + BODY.h - 1} />
          <line x1="218" y1={BODY.y + 2} x2="218" y2={BODY.y + BODY.h - 2} opacity=".55" />
        </g>
        <g stroke="#4b5568" strokeWidth="1.4" strokeLinecap="round" opacity=".7">
          {[27, 35, 43, 51, 59, 67].map((y, i) => (
            <line key={y} x1={i % 2 ? 204 : 200} x2="209" y1={y} y2={y} />
          ))}
        </g>
        <rect x={BODY.x} y={BODY.y} width={BODY.w} height={BODY.h} rx={BODY.r} fill="none" className="fuel-tank__rim" strokeWidth="1.5" />
      </svg>

      {state === 'none' ? (
        <span className="fuel-tank__mark"><ArtIcon name="badge-gauge-off" size={size === 'sm' ? 22 : 34} /></span>
      ) : state === 'unknown' ? (
        <span className="fuel-tank__mark"><ArtIcon name="badge-size" size={size === 'sm' ? 24 : 38} /></span>
      ) : pct !== null ? (
        <span className="fuel-tank__pct" data-on-fuel={onFuel || undefined} style={{ top: `${pctTop}%` }}>
          {estimated ? '≈' : ''}
          {pct}%
        </span>
      ) : null}
    </div>
  );
}
