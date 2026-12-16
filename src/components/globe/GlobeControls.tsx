import { useCallback, useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  clampGlobeTilt,
  globeRotateStep,
  type GlobeRotateDirection,
} from "./globe-framing";
import {
  clampFrameDelta,
  damp,
  decayVelocity,
  easedAutoRotateSpeed,
} from "./globe-visuals";

/** Pointer drag sensitivity (radians per pixel). */
const DRAG_SENSITIVITY = 0.005;
/** Exponential convergence rate for spin/tilt toward their targets. */
const ROTATION_DAMPING = 9;
/** Decay rate of the release fling velocity. */
const FLING_DAMPING = 3.4;
/** Fraction of the measured release velocity kept as inertia. */
const FLING_SCALE = 0.35;
/** Cap inertia so a fast flick cannot spin many turns. */
const MAX_FLING_RADIANS_PER_SECOND = 2.4;
/** Idle auto-rotation speed (radians/second) and ease-in time. */
const AUTO_ROTATE_SPEED = 0.07;
const AUTO_ROTATE_RAMP_SECONDS = 1.4;

export interface GlobeControlsProps {
  tiltRef: React.RefObject<THREE.Group | null>;
  spinRef: React.RefObject<THREE.Group | null>;
  draggingRef: React.RefObject<boolean>;
  autoRotate: boolean;
  reducedMotion: boolean;
  onContextLost?: () => void;
  onRegisterRotate?: (
    rotate: ((direction: GlobeRotateDirection) => void) | null
  ) => void;
}

/**
 * Pointer-drag rotation with damped targets and release inertia, plus
 * context-loss reporting. Keyboard/button steps feed the same targets,
 * so all input paths share one rotation state and the tilt clamp.
 */
export default function GlobeControls({
  tiltRef,
  spinRef,
  draggingRef,
  autoRotate,
  reducedMotion,
  onContextLost,
  onRegisterRotate,
}: GlobeControlsProps) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);

  const spinTargetRef = useRef<number | null>(null);
  const tiltTargetRef = useRef<number | null>(null);
  const flingRef = useRef({ spin: 0, tilt: 0 });
  const dragVelocityRef = useRef({ spin: 0, tilt: 0 });
  const lastPointerTimeRef = useRef(0);
  const idleSecondsRef = useRef(0);

  /** Seed targets from the committed group rotation on first use. */
  const syncTargets = useCallback(() => {
    if (spinTargetRef.current === null && spinRef.current) {
      spinTargetRef.current = spinRef.current.rotation.y;
    }
    if (tiltTargetRef.current === null && tiltRef.current) {
      tiltTargetRef.current = tiltRef.current.rotation.x;
    }
  }, [spinRef, tiltRef]);

  /** Reduced motion: apply immediately instead of animating. */
  const snapToTargets = useCallback(() => {
    syncTargets();
    if (spinRef.current && spinTargetRef.current !== null) {
      spinRef.current.rotation.y = spinTargetRef.current;
    }
    if (tiltRef.current && tiltTargetRef.current !== null) {
      tiltRef.current.rotation.x = clampGlobeTilt(tiltTargetRef.current);
    }
  }, [spinRef, syncTargets, tiltRef]);

  useEffect(() => {
    const element = gl.domElement;
    // A touch drag must rotate the globe, not pan the page: pointer capture
    // alone does not cancel the browser's default touch scrolling.
    const previousTouchAction = element.style.touchAction;
    element.style.touchAction = "none";
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (event: PointerEvent) => {
      draggingRef.current = true;
      lastX = event.clientX;
      lastY = event.clientY;
      lastPointerTimeRef.current = performance.now();
      dragVelocityRef.current = { spin: 0, tilt: 0 };
      flingRef.current = { spin: 0, tilt: 0 };
      idleSecondsRef.current = 0;
      syncTargets();
      element.setPointerCapture?.(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!draggingRef.current || !spinRef.current || !tiltRef.current) return;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;

      const spinDelta = dx * DRAG_SENSITIVITY;
      const tiltDelta = dy * DRAG_SENSITIVITY;
      const now = performance.now();
      const elapsed = Math.max(
        (now - lastPointerTimeRef.current) / 1000,
        1 / 240
      );
      dragVelocityRef.current = {
        spin: dragVelocityRef.current.spin * 0.6 + (spinDelta / elapsed) * 0.4,
        tilt: dragVelocityRef.current.tilt * 0.6 + (tiltDelta / elapsed) * 0.4,
      };
      lastPointerTimeRef.current = now;

      syncTargets();
      spinTargetRef.current = (spinTargetRef.current ?? 0) + spinDelta;
      tiltTargetRef.current = clampGlobeTilt(
        (tiltTargetRef.current ?? 0) + tiltDelta
      );
      idleSecondsRef.current = 0;
      if (reducedMotion) snapToTargets();
      invalidate();
    };
    const onPointerUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      if (!reducedMotion) {
        // Velocity measured at the last move; decay it for any pause
        // between that move and release so a held pointer does not fling.
        const idle = Math.max(
          (performance.now() - lastPointerTimeRef.current) / 1000,
          0
        );
        const decay = Math.exp(-12 * idle);
        flingRef.current = {
          spin: THREE.MathUtils.clamp(
            dragVelocityRef.current.spin * decay * FLING_SCALE,
            -MAX_FLING_RADIANS_PER_SECOND,
            MAX_FLING_RADIANS_PER_SECOND
          ),
          tilt: THREE.MathUtils.clamp(
            dragVelocityRef.current.tilt * decay * FLING_SCALE,
            -MAX_FLING_RADIANS_PER_SECOND,
            MAX_FLING_RADIANS_PER_SECOND
          ),
        };
      }
      dragVelocityRef.current = { spin: 0, tilt: 0 };
    };
    const onContextLostEvent = () => {
      onContextLost?.();
    };

    element.addEventListener("pointerdown", onPointerDown);
    element.addEventListener("pointermove", onPointerMove);
    element.addEventListener("pointerup", onPointerUp);
    element.addEventListener("pointercancel", onPointerUp);
    element.addEventListener("webglcontextlost", onContextLostEvent);
    return () => {
      element.removeEventListener("pointerdown", onPointerDown);
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerup", onPointerUp);
      element.removeEventListener("pointercancel", onPointerUp);
      element.removeEventListener("webglcontextlost", onContextLostEvent);
      element.style.touchAction = previousTouchAction;
      document.body.style.cursor = "";
    };
  }, [
    gl,
    spinRef,
    tiltRef,
    draggingRef,
    invalidate,
    onContextLost,
    reducedMotion,
    snapToTargets,
    syncTargets,
  ]);

  // Keyboard/button rotation (ticket 39, ISSUE-038): same targets,
  // damping and tilt clamp as pointer drag.
  useEffect(() => {
    if (!onRegisterRotate) return;
    onRegisterRotate((direction) => {
      const step = globeRotateStep(direction);
      syncTargets();
      spinTargetRef.current = (spinTargetRef.current ?? 0) + step.spinDelta;
      tiltTargetRef.current = clampGlobeTilt(
        (tiltTargetRef.current ?? 0) + step.tiltDelta
      );
      flingRef.current = { spin: 0, tilt: 0 };
      idleSecondsRef.current = 0;
      if (reducedMotion) snapToTargets();
      invalidate();
    });
    return () => onRegisterRotate(null);
  }, [invalidate, onRegisterRotate, reducedMotion, snapToTargets, syncTargets]);

  useFrame((_, delta) => {
    const step = clampFrameDelta(delta);
    syncTargets();
    if (spinTargetRef.current === null || tiltTargetRef.current === null) {
      return;
    }

    if (!draggingRef.current && !reducedMotion) {
      const fling = flingRef.current;
      if (Math.abs(fling.spin) > 1e-4 || Math.abs(fling.tilt) > 1e-4) {
        spinTargetRef.current += fling.spin * step;
        tiltTargetRef.current = clampGlobeTilt(
          tiltTargetRef.current + fling.tilt * step
        );
        fling.spin = decayVelocity(fling.spin, FLING_DAMPING, step);
        fling.tilt = decayVelocity(fling.tilt, FLING_DAMPING, step);
      } else {
        // Inertia spent: ease the idle drift back in from rest, so the
        // auto-rotation never adds to a fling.
        fling.spin = 0;
        fling.tilt = 0;
        if (autoRotate) {
          idleSecondsRef.current += step;
          spinTargetRef.current +=
            easedAutoRotateSpeed(
              idleSecondsRef.current,
              AUTO_ROTATE_SPEED,
              AUTO_ROTATE_RAMP_SECONDS
            ) * step;
        }
      }
    }
    if (!autoRotate) idleSecondsRef.current = 0;

    if (spinRef.current) {
      spinRef.current.rotation.y = damp(
        spinRef.current.rotation.y,
        spinTargetRef.current,
        ROTATION_DAMPING,
        step
      );
    }
    if (tiltRef.current) {
      tiltRef.current.rotation.x = clampGlobeTilt(
        damp(
          tiltRef.current.rotation.x,
          tiltTargetRef.current,
          ROTATION_DAMPING,
          step
        )
      );
    }
  });

  return null;
}
