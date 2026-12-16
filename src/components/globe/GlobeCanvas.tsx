import { useEffect, useMemo, useRef } from "react";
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

const GLOBE_RADIUS = 1.6;

interface GlobeCanvasProps {
  crises: readonly Crisis[];
  selectedCrisisId: string | null;
  autoRotate: boolean;
  reducedMotion: boolean;
  onSelect: (crisis: Crisis, source: "globe") => void;
  onContextLost?: () => void;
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
    0.06 * severityMarkerScale(crisis.severity.level) * (isSelected ? 1.5 : 1);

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
  groupRef,
  draggingRef,
  onContextLost,
}: {
  groupRef: React.RefObject<THREE.Group | null>;
  draggingRef: React.RefObject<boolean>;
  onContextLost?: () => void;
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
      if (!draggingRef.current || !groupRef.current) return;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      groupRef.current.rotation.y += dx * 0.005;
      groupRef.current.rotation.x = THREE.MathUtils.clamp(
        groupRef.current.rotation.x + dy * 0.005,
        -1.1,
        1.1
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
  }, [gl, groupRef, draggingRef, invalidate, onContextLost]);

  return null;
}

function GlobeScene({
  crises,
  selectedCrisisId,
  autoRotate,
  onSelect,
  onContextLost,
}: Omit<GlobeCanvasProps, "reducedMotion">) {
  const groupRef = useRef<THREE.Group>(null);
  const draggingRef = useRef(false);
  const invalidate = useThree((state) => state.invalidate);

  useFrame((_, delta) => {
    if (autoRotate && !draggingRef.current && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.07;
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
        groupRef={groupRef}
        draggingRef={draggingRef}
        onContextLost={onContextLost}
      />
      <group ref={groupRef}>
        {/* Stylised sphere + graticule wireframe: indicative position only.
            The operational map (later ticket) owns geographic truth. */}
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
        <mesh raycast={() => null}>
          <sphereGeometry args={[GLOBE_RADIUS + 0.002, 24, 16]} />
          <meshBasicMaterial
            color="#7dd3fc"
            wireframe
            transparent
            opacity={0.14}
          />
        </mesh>
        {/* Atmosphere halo */}
        <mesh scale={1.18} raycast={() => null}>
          <sphereGeometry args={[GLOBE_RADIUS, 32, 24]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.1}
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
      camera={{ position: [0, 0.5, 4.2], fov: 40 }}
      frameloop={props.reducedMotion ? "demand" : "always"}
      performance={{ min: 0.5 }}
      gl={{ antialias: true, alpha: true }}
      aria-hidden="true"
    >
      <GlobeScene {...props} />
    </Canvas>
  );
}
