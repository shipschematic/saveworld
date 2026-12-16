import { describe, expect, it } from "vitest";
import {
  MAX_FRAME_DELTA,
  clampFrameDelta,
  damp,
  decayVelocity,
  dprForWidth,
  easedAutoRotateSpeed,
  loopingProgress,
  resolveGlobeFrameloop,
  starfieldPositions,
} from "./globe-visuals";

describe("globe motion helpers", () => {
  it("clamps frame delta so a backgrounded tab cannot jump the animation", () => {
    expect(clampFrameDelta(0.016)).toBeCloseTo(0.016);
    expect(clampFrameDelta(5)).toBe(MAX_FRAME_DELTA);
    expect(clampFrameDelta(-1)).toBe(0);
    expect(clampFrameDelta(Number.NaN)).toBe(0);
  });

  it("damps monotonically toward the target, frame-rate independently", () => {
    const oneStep = damp(0, 1, 8, 1 / 60);
    expect(oneStep).toBeGreaterThan(0);
    expect(oneStep).toBeLessThan(1);
    // Two half steps equal one full step for exponential damping.
    const twoHalfSteps = damp(damp(0, 1, 8, 1 / 120), 1, 8, 1 / 120);
    expect(twoHalfSteps).toBeCloseTo(oneStep, 12);
    expect(damp(0, 1, 8, 10)).toBeCloseTo(1, 6);
    expect(damp(0.4, 0.4, 8, 1)).toBeCloseTo(0.4);
  });

  it("decays fling velocity exponentially while keeping its sign", () => {
    const decayed = decayVelocity(2, 3, 0.5);
    expect(decayed).toBeGreaterThan(0);
    expect(decayed).toBeLessThan(2);
    expect(decayVelocity(-2, 3, 0.5)).toBeCloseTo(-decayed);
    expect(decayVelocity(2, 3, 0)).toBe(2);
  });

  it("eases idle auto-rotation in from rest", () => {
    expect(easedAutoRotateSpeed(0, 0.07)).toBe(0);
    expect(easedAutoRotateSpeed(10, 0.07)).toBeCloseTo(0.07);
    const mid = easedAutoRotateSpeed(0.7, 0.07);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(0.07);
    expect(easedAutoRotateSpeed(1.4, 0.07)).toBeCloseTo(0.07);
  });

  it("wraps looping progress and guards non-positive durations", () => {
    expect(loopingProgress(0, 2)).toBe(0);
    expect(loopingProgress(1, 2)).toBeCloseTo(0.5);
    expect(loopingProgress(2, 2)).toBe(0);
    expect(loopingProgress(5, 2)).toBeCloseTo(0.5);
    expect(loopingProgress(1, 0)).toBe(0);
  });
});

describe("globe quality tiers", () => {
  it("caps mobile pixel ratio below the desktop ceiling", () => {
    expect(dprForWidth(390)).toEqual([1, 1.5]);
    expect(dprForWidth(768)).toEqual([1, 1.75]);
    expect(dprForWidth(1440)).toEqual([1, 1.75]);
  });
});

describe("globe frameloop", () => {
  it("stops entirely in a hidden tab", () => {
    expect(
      resolveGlobeFrameloop({
        documentHidden: true,
        globeVisible: true,
        reducedMotion: false,
      })
    ).toBe("never");
    expect(
      resolveGlobeFrameloop({
        documentHidden: true,
        globeVisible: false,
        reducedMotion: true,
      })
    ).toBe("never");
  });

  it("drops to on-demand rendering while the globe is offscreen", () => {
    expect(
      resolveGlobeFrameloop({
        documentHidden: false,
        globeVisible: false,
        reducedMotion: false,
      })
    ).toBe("demand");
  });

  it("runs continuously only when visible, motion allowed and no reduced motion", () => {
    expect(
      resolveGlobeFrameloop({
        documentHidden: false,
        globeVisible: true,
        reducedMotion: false,
      })
    ).toBe("always");
    expect(
      resolveGlobeFrameloop({
        documentHidden: false,
        globeVisible: true,
        reducedMotion: true,
      })
    ).toBe("demand");
  });
});

describe("backdrop starfield", () => {
  it("is deterministic, bounded and sits behind the globe", () => {
    const first = starfieldPositions(40, { seed: 7 });
    const second = starfieldPositions(40, { seed: 7 });
    expect(first).toEqual(second);
    expect(first.length).toBe(120);
    for (let index = 0; index < first.length; index += 3) {
      expect(Math.abs(first[index]!)).toBeLessThanOrEqual(7);
      expect(Math.abs(first[index + 1]!)).toBeLessThanOrEqual(4.5);
      expect(first[index + 2]!).toBeGreaterThanOrEqual(-9);
      expect(first[index + 2]!).toBeLessThanOrEqual(-2);
    }
  });

  it("changes with the seed and handles an empty count", () => {
    expect(starfieldPositions(5, { seed: 1 })).not.toEqual(
      starfieldPositions(5, { seed: 2 })
    );
    expect(starfieldPositions(0)).toEqual([]);
  });
});
