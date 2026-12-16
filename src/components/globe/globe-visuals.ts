/**
 * Pure visual-motion and quality helpers for the 3D globe
 * (ticket-globe-visuals). No DOM, no Three.js: safe to unit test in Node.
 *
 * The scene keeps these values as data so the same curves drive pointer
 * drag, keyboard steps, idle auto-rotation and the selection pulse.
 */

/** Longest frame step the scene will integrate (seconds). */
export const MAX_FRAME_DELTA = 0.05;

/**
 * Clamp a frame delta: a backgrounded tab can deliver seconds-long deltas,
 * which would otherwise teleport damping/inertia in one step.
 */
export function clampFrameDelta(delta: number): number {
  if (!Number.isFinite(delta)) return 0;
  return Math.min(MAX_FRAME_DELTA, Math.max(0, delta));
}

/**
 * Frame-rate independent exponential damping toward `target`.
 *
 * `lambda` is the convergence rate (higher = snappier). Two half steps
 * equal one full step exactly, so motion looks the same at 60 and 120 Hz.
 */
export function damp(
  current: number,
  target: number,
  lambda: number,
  delta: number
): number {
  if (!Number.isFinite(current)) return target;
  const rate = Number.isFinite(lambda) ? Math.max(0, lambda) : 0;
  const step = Number.isFinite(delta) ? Math.max(0, delta) : 0;
  return current + (target - current) * (1 - Math.exp(-rate * step));
}

/** Exponential decay for fling velocity; keeps its sign. */
export function decayVelocity(
  velocity: number,
  damping: number,
  delta: number
): number {
  if (!Number.isFinite(velocity)) return 0;
  const rate = Number.isFinite(damping) ? Math.max(0, damping) : 0;
  const step = Number.isFinite(delta) ? Math.max(0, delta) : 0;
  return velocity * Math.exp(-rate * step);
}

/**
 * Smoothstep ramp for idle auto-rotation: after interaction the globe
 * eases back into its slow drift instead of snapping to full speed.
 */
export function easedAutoRotateSpeed(
  idleSeconds: number,
  baseSpeed = 0.07,
  rampSeconds = 1.4
): number {
  const ramp = Math.max(rampSeconds, 1e-3);
  const t = Math.min(1, Math.max(0, idleSeconds / ramp));
  const eased = t * t * (3 - 2 * t);
  return baseSpeed * eased;
}

/** Progress in [0, 1) of a looping animation, guarded against bad input. */
export function loopingProgress(elapsed: number, duration: number): number {
  if (
    !Number.isFinite(elapsed) ||
    !Number.isFinite(duration) ||
    duration <= 0
  ) {
    return 0;
  }
  const wrapped = elapsed % duration;
  return (wrapped < 0 ? wrapped + duration : wrapped) / duration;
}

/**
 * Renderer pixel-ratio range for a viewport width. Mobile phones cap at
 * 1.5 so the globe stays light on high-DPR screens; wider viewports keep
 * the previous 1.75 ceiling.
 */
export function dprForWidth(width: number): [number, number] {
  const safeWidth = Number.isFinite(width) ? width : 1024;
  return [1, safeWidth < 640 ? 1.5 : 1.75];
}

export type GlobeFrameloop = "always" | "demand" | "never";

export interface GlobeFrameloopInput {
  /** The browser tab is hidden. */
  documentHidden: boolean;
  /** The globe canvas intersects the viewport (or is close to it). */
  globeVisible: boolean;
  reducedMotion: boolean;
}

/**
 * Which render loop the globe should run.
 *
 * A hidden tab stops the loop entirely. A globe scrolled out of view falls
 * back to on-demand rendering: continuous auto-rotation, damping and the
 * selection pulse stop burning frames offscreen, while any explicit
 * invalidation (resize, rotation step) still paints. When visible, motion
 * preference decides between continuous and on-demand.
 */
export function resolveGlobeFrameloop({
  documentHidden,
  globeVisible,
  reducedMotion,
}: GlobeFrameloopInput): GlobeFrameloop {
  if (documentHidden) return "never";
  if (!globeVisible) return "demand";
  return reducedMotion ? "demand" : "always";
}

export interface StarfieldOptions {
  /** Half-extent on X (world units). */
  extentX?: number;
  /** Half-extent on Y (world units). */
  extentY?: number;
  /** Nearest Z (behind the globe, negative). */
  minZ?: number;
  /** Farthest Z (behind the globe, negative). */
  maxZ?: number;
  /** Deterministic seed: the same seed always yields the same points. */
  seed?: number;
}

/**
 * Deterministic sparse backdrop points behind the globe. A small seeded
 * PRNG keeps the field identical across renders (no layout jitter) and
 * testable without a canvas.
 */
export function starfieldPositions(
  count: number,
  options: StarfieldOptions = {}
): number[] {
  const {
    extentX = 7,
    extentY = 4.5,
    minZ = -9,
    maxZ = -2,
    seed = 41,
  } = options;
  const safeCount = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  let state = seed >>> 0;
  // mulberry32: tiny, fast, well-distributed deterministic PRNG.
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const positions: number[] = [];
  for (let index = 0; index < safeCount; index += 1) {
    positions.push(
      (random() * 2 - 1) * extentX,
      (random() * 2 - 1) * extentY,
      minZ + random() * (maxZ - minZ)
    );
  }
  return positions;
}
