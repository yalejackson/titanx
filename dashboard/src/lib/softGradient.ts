// The soft red -> green fill of a wheel segment, as gradient stops.
//
// The fade runs only along the segment's depth (outer edge -> inner edge), like
// the MIT wheel; the sides stay crisp. Red comes in from the outer edge as deep
// as the share of points lost, then turns smoothly into green, passing through
// a muted pink and a light mint rather than white. The shape of the fade is a
// Gaussian blur's profile, worked out in one dimension, so it is gradual.

import { COLORS, redDepth } from "./color";

/** Softness of the red-to-green fade, as a share of the segment's depth. */
const BLUR = 0.28;
/** Number of gradient stops; enough that the fade looks continuous. */
const STEPS = 32;

// Standard normal CDF via the Abramowitz-Stegun erf approximation (error < 2e-7).
function phi(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-x * x);
  return 0.5 * (1 + Math.sign(z) * erf);
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c: number[]) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

/** The path from red (w = 0) to green (w = 1). */
const RAMP = [COLORS.bad, COLORS.badSoft, COLORS.goodSoft, COLORS.good].map(rgb);

function rampColor(w: number): string {
  const x = Math.min(1, Math.max(0, w)) * (RAMP.length - 1);
  const i = Math.min(RAMP.length - 2, Math.floor(x));
  const k = x - i;
  return hex(RAMP[i].map((a, j) => a + (RAMP[i + 1][j] - a) * k));
}

export interface SoftStop {
  /** Depth: 0 = inner edge, 1 = outer edge. */
  t: number;
  color: string;
}

/**
 * The two ends of the scale get a soft fade too, so they match the other
 * segments without changing colour family:
 *   - full marks: green, fading to light mint at the outer edge (never red);
 *   - 50% or less: red, fading to muted pink at the inner edge (never green).
 * EDGE_FADE is how far from that edge the fade is centred, as a share of depth.
 */
const EDGE_FADE = 0.15;
/** Ramp positions of the light mint and muted pink tints (see RAMP). */
const MINT = 2 / 3;
const PINK = 1 / 3;

export function softStops(percent: number): SoftStop[] {
  const f = redDepth(percent); // share of the depth that turns red
  const boundary = 1 - f; // where red meets green
  const edgeNorm = phi(EDGE_FADE / BLUR); // makes the edge reach the tint exactly
  const stops: SoftStop[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    let w: number;
    if (f <= 0) {
      // Full marks: green, soft fade to light mint at the outer edge.
      w = 1 - (1 - MINT) * Math.min(1, phi((t - (1 - EDGE_FADE)) / BLUR) / edgeNorm);
    } else if (f >= 1) {
      // 50% or less: red, soft fade to muted pink at the inner edge.
      w = PINK * Math.min(1, phi((EDGE_FADE - t) / BLUR) / edgeNorm);
    } else {
      w = phi((boundary - t) / BLUR);
    }
    stops.push({ t, color: rampColor(w) });
  }
  return stops;
}
