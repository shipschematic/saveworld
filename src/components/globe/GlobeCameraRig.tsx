import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLOBE_FIT_RADIUS, cameraDistanceForGlobe } from "./globe-framing";
import { clampFrameDelta, damp } from "./globe-visuals";

/** Camera field of view shared by the rig and the Canvas camera prop. */
export const GLOBE_CAMERA_FOV = 40;

/**
 * Frames the complete sphere (including atmosphere) inside the live
 * container, then adds reduced-motion-gated pointer parallax and a slow
 * drift. The base distance keeps the globe fully visible at every
 * aspect (ticket 34, ISSUE-007).
 */
export default function GlobeCameraRig({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const baseDistanceRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const offsetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const perspectiveCamera = camera as THREE.PerspectiveCamera;
    if (
      !perspectiveCamera ||
      typeof perspectiveCamera.updateProjectionMatrix !== "function"
    ) {
      return;
    }
    const distance = cameraDistanceForGlobe({
      radius: GLOBE_FIT_RADIUS,
      fovDegrees: GLOBE_CAMERA_FOV,
      aspect: size.width / size.height,
    });
    baseDistanceRef.current = distance;
    perspectiveCamera.fov = GLOBE_CAMERA_FOV;
    perspectiveCamera.position.set(0, 0, distance);
    perspectiveCamera.lookAt(0, 0, 0);
    perspectiveCamera.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate, size.height, size.width]);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const element = gl.domElement;
    const onPointerMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      pointerRef.current = {
        x: ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1,
        y: -(((event.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1),
      };
    };
    const onPointerLeave = () => {
      pointerRef.current = { x: 0, y: 0 };
    };
    element.addEventListener("pointermove", onPointerMove);
    element.addEventListener("pointerleave", onPointerLeave);
    return () => {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [gl, reducedMotion]);

  useFrame((state, delta) => {
    if (reducedMotion || baseDistanceRef.current === 0) return;
    const step = clampFrameDelta(delta);
    const time = state.clock.elapsedTime;
    // Slow drift plus pointer parallax, both tiny relative to the
    // camera distance so framing margins stay intact.
    const targetX = pointerRef.current.x * 0.09 + Math.sin(time * 0.11) * 0.035;
    const targetY = pointerRef.current.y * 0.06 + Math.cos(time * 0.09) * 0.022;
    offsetRef.current.x = damp(offsetRef.current.x, targetX, 4, step);
    offsetRef.current.y = damp(offsetRef.current.y, targetY, 4, step);
    camera.position.set(
      offsetRef.current.x,
      offsetRef.current.y,
      baseDistanceRef.current
    );
    camera.lookAt(0, 0, 0);
  });

  return null;
}
