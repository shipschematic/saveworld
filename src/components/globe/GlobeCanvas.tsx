import { useCallback, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Crisis } from "../../domain/index";
import {
  CATEGORY_MARKER_ENCODING,
  STATUS_MARKER_CUES,
  latLonToPosition,
  severityMarkerScale,
  type MarkerGeometryKind,
} from "./marker-encoding";
import {
  ATMOSPHERE_SCALE,
  GLOBE_FIT_RADIUS,
  GLOBE_RADIUS,
  cameraDistanceForGlobe,
  clampGlobeTilt,
  globeRotateStep,
  graticulePositions,
  initialGlobeRotationY,
  type GlobeRotateDirection,
} from "./globe-framing";

const GLOBE_CAMERA_FOV = 40;
const GLOBE_AXIS_TILT = 0.32;

interface GlobeCanvasProps {
  crises: readonly Crisis[];
  selectedCrisisId: string | null;
  autoRotate: boolean;
  reducedMotion: boolean;
  onSelect: (crisis: Crisis, source: "globe") => void;
  onContextLost?: () => void;
  /**
   * Registers the keyboard/button rotation handler (ticket 39) so the
   * DOM controls in GlobeSection can rotate the globe without a pointer.
   * Called with `null` on unmount.
   */
  onRegisterRotate?: (
    rotate: ((direction: GlobeRotateDirection) => void) | null
  ) => void;
}

function MarkerGeometry({
  kind,
  size,
}: {
  kind: MarkerGeometryKind;
  size: number;
}) {
  switch (kind) {
    case "octahedron":
      return <octahedronGeometry args={[size, 0]} />;
    case "cone":
      return <coneGeometry args={[size * 0.75, size * 1.5, 6]} />;
    case "box":
      return <boxGeometry args={[size * 1.3, size * 1.3, size * 1.3]} />;
    case "cylinder":
      return (
        <cylinderGeometry args={[size * 0.8, size * 0.8, size * 1.5, 10]} />
      );
    case "sphere":
      return <sphereGeometry args={[size * 0.85, 14, 10]} />;
    case "tetrahedron":
      return <tetrahedronGeometry args={[size * 1.15, 0]} />;
    case "icosahedron":
      return <icosahedronGeometry args={[size * 0.95, 0]} />;
  }
}

function CrisisMarker({
  crisis,
  isSelected,
  onSelect,
}: {
  crisis: Crisis;
  isSelected: boolean;
  onSelect: GlobeCanvasProps["onSelect"];
}) {
  const location = crisis.location;
  const position = useMemo(
    () =>
      location
        ? latLonToPosition(
            location.latitude,
            location.longitude,
            GLOBE_RADIUS + 0.04
          )
        : null,
    [location]
  );
  const quaternion = useMemo(() => {
    if (!position) return null;
    const normal = new THREE.Vector3(...position).normalize();
    return new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      normal
    );
  }, [position]);

  if (!location || !position || !quaternion) return null;

  const encoding = CATEGORY_MARKER_ENCODING[crisis.category];
  const statusCue = STATUS_MARKER_CUES[crisis.status];
  const size =
    0.07 * severityMarkerScale(crisis.severity.level) * (isSelected ? 1.5 : 1);

  return (
    <group
      position={position}
      ref={(group) => {
        if (group) group.quaternion.copy(quaternion);
      }}
    >
      <mesh
        onClick={(event) => {
          // Ignore clicks that ended a drag-rotate (pointer travel), so
          // rotating the globe never accidentally selects a marker.
          if (event.delta > 5) return;
          event.stopPropagation();
          onSelect(crisis, "globe");
        }}
        onPointerOver={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <MarkerGeometry kind={encoding.geometry} size={size} />
        <meshStandardMaterial
          color={encoding.color}
          emissive={encoding.color}
          emissiveIntensity={isSelected ? 0.65 : 0.25}
          roughness={0.35}
          metalness={0.1}
        />
      </mesh>
      {statusCue.kind === "ring" ? (
        <mesh position={[0, size * 0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[size * 2, size * 0.16, 8, 28]} />
          <meshBasicMaterial color="#f8fafc" />
        </mesh>
      ) : null}
      {statusCue.kind === "flat-ring" ? (
        <mesh position={[0, size * 0.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[size * 1.5, size * 0.12, 8, 28]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.75} />
        </mesh>
      ) : null}
      {statusCue.kind === "spike" ? (
        <mesh position={[0, size * 1.9, 0]}>
          <coneGeometry args={[size * 0.35, size * 1.8, 6]} />
          <meshBasicMaterial color="#f8fafc" />
        </mesh>
      ) : null}
    </group>
  );
}

/**
 * Pointer-drag rotation + context-loss reporting. Dragging invalidates a
 * frame so reduced-motion "demand" frameloop still responds to input
 * without running a continuous animation loop.
 */
function GlobeControls({
  tiltRef,
  spinRef,
  draggingRef,
  onContextLost,
  onRegisterRotate,
}: {
  tiltRef: React.RefObject<THREE.Group | null>;
  spinRef: React.RefObject<THREE.Group | null>;
  draggingRef: React.RefObject<boolean>;
  onContextLost?: () => void;
  onRegisterRotate?: GlobeCanvasProps["onRegisterRotate"];
}) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const element = gl.domElement;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (event: PointerEvent) => {
      draggingRef.current = true;
      lastX = event.clientX;
      lastY = event.clientY;
      element.setPointerCapture?.(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!draggingRef.current || !spinRef.current || !tiltRef.current) return;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      spinRef.current.rotation.y += dx * 0.005;
      tiltRef.current.rotation.x = clampGlobeTilt(
        tiltRef.current.rotation.x + dy * 0.005
      );
      invalidate();
    };
    const onPointerUp = () => {
      draggingRef.current = false;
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
      document.body.style.cursor = "";
    };
  }, [gl, spinRef, tiltRef, draggingRef, invalidate, onContextLost]);

  // Keyboard/button rotation (ticket 39, ISSUE-038): same spin/tilt
  // refs and tilt clamp as pointer drag, so non-pointer input reaches
  // the identical rotation state. Invalidates a frame so the
  // reduced-motion "demand" frameloop still renders each step.
  useEffect(() => {
    if (!onRegisterRotate) return;
    onRegisterRotate((direction) => {
      if (!spinRef.current || !tiltRef.current) return;
      const step = globeRotateStep(direction);
      spinRef.current.rotation.y += step.spinDelta;
      tiltRef.current.rotation.x = clampGlobeTilt(
        tiltRef.current.rotation.x + step.tiltDelta
      );
      invalidate();
    });
    return () => onRegisterRotate(null);
  }, [invalidate, onRegisterRotate, spinRef, tiltRef]);

  return null;
}

/**
 * Frames the complete sphere (including atmosphere) inside the live
 * container: distance derives from the vertical fov and the current
 * aspect, so desktop, tablet and mobile all show the whole globe
 * (ticket 34, ISSUE-007 — the old fixed distance cropped it).
 */
function GlobeCameraRig() {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const perspectiveCamera = camera as THREE.PerspectiveCamera;
    if (
      !perspectiveCamera ||
      typeof perspectiveCamera.updateProjectionMatrix !== "function"
    ) {
      return;
    }
    perspectiveCamera.fov = GLOBE_CAMERA_FOV;
    perspectiveCamera.position.set(
      0,
      0,
      cameraDistanceForGlobe({
        radius: GLOBE_FIT_RADIUS,
        fovDegrees: GLOBE_CAMERA_FOV,
        aspect: size.width / size.height,
      })
    );
    perspectiveCamera.lookAt(0, 0, 0);
    perspectiveCamera.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate, size.height, size.width]);

  return null;
}

function GlobeScene({
  crises,
  selectedCrisisId,
  autoRotate,
  onSelect,
  onContextLost,
  onRegisterRotate,
}: Omit<GlobeCanvasProps, "reducedMotion">) {
  const tiltRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const draggingRef = useRef(false);
  const invalidate = useThree((state) => state.invalidate);

  // First-impression yaw (ticket 34): centred once, on mount only, on
  // the located crises (selected crisis preferred, ticket 32). Later
  // filter/selection changes never re-snap the globe or fight a drag.
  const initialYawRef = useRef<number | null>(null);
  if (initialYawRef.current === null) {
    const selectedLongitude = selectedCrisisId
      ? crises.find((crisis) => crisis.id === selectedCrisisId)?.location
          ?.longitude
      : undefined;
    initialYawRef.current = initialGlobeRotationY(
      crises
        .map((crisis) => crisis.location?.longitude)
        .filter((longitude): longitude is number => longitude !== undefined),
      selectedLongitude
    );
  }
  const setSpinGroup = useCallback((group: THREE.Group | null) => {
    spinRef.current = group;
    if (group && initialYawRef.current !== null) {
      group.rotation.y = initialYawRef.current;
    }
  }, []);

  const graticuleGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(graticulePositions(GLOBE_RADIUS), 3)
    );
    return geometry;
  }, []);

  // Imperative geometry is not disposed by R3F's JSX teardown.
  useEffect(() => {
    return () => {
      graticuleGeometry.dispose();
    };
  }, [graticuleGeometry]);

  useFrame((_, delta) => {
    if (autoRotate && !draggingRef.current && spinRef.current) {
      spinRef.current.rotation.y += delta * 0.07;
    }
  });

  useEffect(() => {
    invalidate();
  }, [invalidate, selectedCrisisId]);

  // Geometries/materials declared in JSX are disposed by React Three Fiber
  // on unmount; the renderer itself is disposed when <Canvas> unmounts.
  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 3, 5]} intensity={1.4} />
      <GlobeControls
        tiltRef={tiltRef}
        spinRef={spinRef}
        draggingRef={draggingRef}
        onContextLost={onContextLost}
        onRegisterRotate={onRegisterRotate}
      />
      <GlobeCameraRig />
      <group ref={tiltRef} rotation={[GLOBE_AXIS_TILT, 0, 0]}>
        <group ref={setSpinGroup}>
          {/* Stylised sphere + latitude/longitude graticule: indicative
            position only. The operational map owns geographic truth.
            The graticule reads as geography, unlike the old wireframe
            triangulation (ticket 34, ISSUE-007). */}
          {/* Sphere swallows clicks so far-side markers cannot be activated
            through the globe; markers only receive events when in front. */}
          <mesh
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <sphereGeometry args={[GLOBE_RADIUS, 48, 32]} />
            <meshStandardMaterial
              color="#0e3a4d"
              roughness={0.85}
              metalness={0.1}
            />
          </mesh>
          <lineSegments geometry={graticuleGeometry} raycast={() => null}>
            <lineBasicMaterial color="#7dd3fc" transparent opacity={0.32} />
          </lineSegments>
          {/* Atmosphere halo (restrained; included in the fit radius) */}
          <mesh scale={ATMOSPHERE_SCALE} raycast={() => null}>
            <sphereGeometry args={[GLOBE_RADIUS, 32, 24]} />
            <meshBasicMaterial
              color="#38bdf8"
              transparent
              opacity={0.08}
              side={THREE.BackSide}
              depthWrite={false}
            />
          </mesh>
          {crises.map((crisis) => (
            <CrisisMarker
              key={crisis.id}
              crisis={crisis}
              isSelected={crisis.id === selectedCrisisId}
              onSelect={onSelect}
            />
          ))}
        </group>
      </group>
    </>
  );
}

/**
 * Lazily-loaded Three.js / React Three Fiber globe chunk (route-only,
 * spec §4.17). Imported via React.lazy in GlobeSection so the main
 * interface and crisis list are usable while it initialises.
 * Device pixel ratio is capped and no shadows are rendered.
 */
export default function GlobeCanvas(props: GlobeCanvasProps) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 6], fov: GLOBE_CAMERA_FOV }}
      frameloop={props.reducedMotion ? "demand" : "always"}
      performance={{ min: 0.5 }}
      gl={{ antialias: true, alpha: true }}
      aria-hidden="true"
    >
      <GlobeScene {...props} />
    </Canvas>
  );
}
