/**
 * Shared mechanical spring curve & choreography timing constants
 * synchronizing React UI telemetry and Three.js WebGL scenes.
 */

export const MECHANICAL_EASE_CSS = "cubic-bezier(0.22, 1, 0.36, 1)";
export const POSTURE_SCORE_DURATION_MS = 450;
export const LOCKDOWN_CHOREOGRAPHY_MS = 620;
export const TELEMETRY_HIGHLIGHT_MS = 280;

/**
 * Exact solver for CSS cubic-bezier(0.22, 1, 0.36, 1).
 * Monotonic on [0, 1] with strictly positive x'(t) >= 0.626,
 * so 5 Newton-Raphson iterations reach < 1e-7 accuracy.
 */
export function easeMechanicalSpring(progress: number): number {
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;

  // Control points: P1(0.22, 1), P2(0.36, 1)
  const cx = 3 * 0.22; // 0.66
  const bx = 3 * (0.36 - 0.22) - cx; // -0.24
  const ax = 1 - cx - bx; // 0.58

  let t = progress;
  for (let i = 0; i < 5; i++) {
    const xErr = ((ax * t + bx) * t + cx) * t - progress;
    if (Math.abs(xErr) < 1e-6) break;
    const dx = (3 * ax * t + 2 * bx) * t + cx;
    t = Math.max(0, Math.min(1, t - xErr / dx));
  }

  // With y1 = 1, y2 = 1: B_y(t) = 1 - (1 - t)^3
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

let cachedChoreoEpoch = -1;
let cachedChoreoStart = 0;

/**
 * Resolves a single identical performance.now() start timestamp for all 3D
 * scenes reacting to the same synchronized React transition epoch.
 */
export function resolveChoreographyStartTime(epoch?: number): number {
  const now = typeof performance !== "undefined" ? performance.now() : 0;
  if (typeof epoch === "number" && epoch > 0) {
    if (cachedChoreoEpoch !== epoch) {
      cachedChoreoEpoch = epoch;
      cachedChoreoStart = now;
    }
    return cachedChoreoStart;
  }
  return now;
}
