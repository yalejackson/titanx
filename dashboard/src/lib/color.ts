// Colours and the score scale for the wheel.
//
// Each sector is drawn as a soft fade (see softGradient.ts): red coming in
// from the outer edge and turning smoothly into a green core. How far
// the red reaches is the share of points lost, on a fixed scale, so a given
// score always looks the same whichever model is selected:
//   100% of the case's points  -> no red
//    75%                       -> red reaches about halfway in
//   <= 50%                     -> the whole sector is red

export const SCALE = { bad: 50, half: 75, good: 100 };

export const COLORS = {
  bad: "#e2645c",
  good: "#3aa868",
  /** Tints the fade passes through between red and green (never white). */
  badSoft: "#d99e94",
  goodSoft: "#a6dab6",
};

/** Share of the sector's depth that turns red (0..1). */
export function redDepth(percent: number): number {
  return Math.min(1, Math.max(0, (SCALE.good - percent) / (SCALE.good - SCALE.bad)));
}

/** The bad -> good legend bar. */
export const legendGradient = `linear-gradient(to right, ${COLORS.bad} 0%, ${COLORS.badSoft} 38%, ${COLORS.goodSoft} 62%, ${COLORS.good} 100%)`;

/**
 * Light background for a score cell, on the same scale as the wheel: white at
 * SCALE.half (75%), deepening to green at 100% and to red at SCALE.bad (50%).
 */
export function cellTint(percent: number): string {
  const t = Math.max(-1, Math.min(1, (percent - SCALE.half) / (SCALE.good - SCALE.half)));
  const alpha = (0.42 * Math.abs(t)).toFixed(3);
  return t >= 0 ? `rgba(58, 168, 104, ${alpha})` : `rgba(226, 100, 92, ${alpha})`;
}
