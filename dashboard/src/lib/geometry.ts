// Polar helpers for the wheel. Angles are in degrees, 0 = 12 o'clock,
// increasing clockwise.

export function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
}

/** Closed path for a ring sector between radii r0 < r1 and angles a0 < a1. */
export function ringSector(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const large = a1 - a0 > 180 ? 1 : 0;
  const o0 = polar(cx, cy, r1, a0);
  const o1 = polar(cx, cy, r1, a1);
  const i1 = polar(cx, cy, r0, a1);
  const i0 = polar(cx, cy, r0, a0);
  return [
    `M ${o0.x} ${o0.y}`,
    `A ${r1} ${r1} 0 ${large} 1 ${o1.x} ${o1.y}`,
    `L ${i1.x} ${i1.y}`,
    `A ${r0} ${r0} 0 ${large} 0 ${i0.x} ${i0.y}`,
    "Z",
  ].join(" ");
}

/** Whether text on an arc centred at this angle should be flipped to stay upright. */
export const isBottomHalf = (midDeg: number) => {
  const a = ((midDeg % 360) + 360) % 360;
  return a > 90 && a < 270;
};

/**
 * Open arc path for <textPath>. On the bottom half the arc runs the other way
 * so the text reads left to right instead of upside down.
 */
export function textArc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const large = a1 - a0 > 180 ? 1 : 0;
  if (isBottomHalf((a0 + a1) / 2)) {
    const s = polar(cx, cy, r, a1);
    const e = polar(cx, cy, r, a0);
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 0 ${e.x} ${e.y}`;
  }
  const s = polar(cx, cy, r, a0);
  const e = polar(cx, cy, r, a1);
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
}
