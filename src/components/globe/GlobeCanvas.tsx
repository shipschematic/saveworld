import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Crisis } from "../../domain/index";
import {
  GLOBE_RADIUS,
  graticuleLayers,
  initialGlobeRotationY,
  type GlobeRotateDirection,
} from "./globe-framing";
import {
  clampFrameDelta,
  dprForWidth,
  resolveGlobeFrameloop,
  starfieldPositions,
} from "./globe-visuals";
import GlobeAtmosphere from "./GlobeAtmosphere";
import GlobeCameraRig, { GLOBE_CAMERA_FOV } from "./GlobeCameraRig";
import GlobeControls from "./GlobeControls";
import GlobeMarker from "./GlobeMarker";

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

/**
 * Sparse drifting backdrop points. Mounted only when motion is allowed:
 * the reduced-motion framing screenshot must see the plain backdrop.
 */
function Starfield() {
  const groupRef = useRef<THREE.Group>(null);
  const positions = useMemo(() => starfieldPositions(90, { seed: 41 }), []);
  const geometry = useMemo(() => {
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );
    return buffer;
  }, [positions]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const step = clampFrameDelta(delta);
    groupRef.current.rotation.y += step * 0.012;
    groupRef.current.rotation.x += step * 0.004;
  });

  return (
    <group ref={groupRef}>
      <points geometry={geometry} raycast={() => null}>
        <pointsMaterial
          color="#7dd3fc"
          size={0.045}
          sizeAttenuation
          transparent
          opacity={0.45}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

/**
 * Pauses the render loop while the tab is hidden or the globe is scrolled
 * out of view, and restores the reduced-motion-aware frameloop when it is
 * visible again.
 */
function RendererSettings({ reducedMotion }: { reducedMotion: boolean }) {
  const setFrameloop = useThree((state) => state.setFrameloop);
  const invalidate = useThree((state) => state.invalidate);
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const element = gl.domElement;
    let globeVisible = true;
    const apply = () => {
      const frameloop = resolveGlobeFrameloop({
        documentHidden: document.hidden,
        globeVisible,
        reducedMotion,
      });
      setFrameloop(frameloop);
      // setFrameloop alone does not restart a stopped loop; invalidate
      // does (and is a no-op while the loop is "never").
      if (frameloop !== "never") invalidate();
    };
    apply();
    document.addEventListener("visibilitychange", apply);
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              globeVisible = entry.isIntersecting;
              apply();
            },
            // Resume slightly before the globe enters the viewport so the
            // first visible frame is already correct.
            { rootMargin: "200px" }
          );
    observer?.observe(element);
    return () => {
      document.removeEventListener("visibilitychange", apply);
      observer?.disconnect();
    };
  }, [gl, invalidate, reducedMotion, setFrameloop]);

  return null;
}

function GlobeScene({
  crises,
  selectedCrisisId,
  autoRotate,
  reducedMotion,
  onSelect,
  onContextLost,
  onRegisterRotate,
}: GlobeCanvasProps) {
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

  const graticule = useMemo(() => graticuleLayers(GLOBE_RADIUS), []);
  const majorGraticule = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(graticule.major, 3)
    );
    return geometry;
  }, [graticule]);
  const minorGraticule = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(graticule.minor, 3)
    );
    return geometry;
  }, [graticule]);

  // Imperative geometry is not disposed by R3F's JSX teardown.
  useEffect(() => {
    return () => {
      majorGraticule.dispose();
      minorGraticule.dispose();
    };
  }, [majorGraticule, minorGraticule]);

  useEffect(() => {
    invalidate();
  }, [invalidate, selectedCrisisId]);

  // Geometries/materials declared in JSX are disposed by React Three Fiber
  // on unmount; the renderer itself is disposed when <Canvas> unmounts.
  return (
    <>
      {/* Three-point recipe: cool hemisphere base, warm key, cool fill,
          pale rim. No flat ambient. */}
      <hemisphereLight args={["#7dd3fc", "#0b1220", 0.65]} />
      <directionalLight position={[-5, 7, 6]} color="#fff1dc" intensity={2.2} />
      <directionalLight position={[6, 2, 5]} color="#9fb4c8" intensity={0.7} />
      <directionalLight position={[3, 5, -8]} color="#a5f3fc" intensity={1.1} />
      <GlobeControls
        tiltRef={tiltRef}
        spinRef={spinRef}
        draggingRef={draggingRef}
        autoRotate={autoRotate}
        reducedMotion={reducedMotion}
        onContextLost={onContextLost}
        onRegisterRotate={onRegisterRotate}
      />
      <GlobeCameraRig reducedMotion={reducedMotion} />
      <RendererSettings reducedMotion={reducedMotion} />
      {!reducedMotion ? <Starfield /> : null}
      <group ref={tiltRef} rotation={[GLOBE_AXIS_TILT, 0, 0]}>
        <group ref={setSpinGroup}>
          {/* Stylised sphere + latitude/longitude graticule: indicative
            position only. The operational map owns geographic truth. */}
          {/* Sphere swallows clicks so far-side markers cannot be activated
            through the globe; markers only receive events when in front. */}
          <mesh
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <sphereGeometry args={[GLOBE_RADIUS, 64, 48]} />
            <meshStandardMaterial
              color="#0e3a4d"
              roughness={0.6}
              metalness={0.25}
              emissive="#062a38"
              emissiveIntensity={0.3}
            />
          </mesh>
          <lineSegments geometry={majorGraticule} raycast={() => null}>
            <lineBasicMaterial color="#7dd3fc" transparent opacity={0.42} />
          </lineSegments>
          <lineSegments geometry={minorGraticule} raycast={() => null}>
            <lineBasicMaterial color="#7dd3fc" transparent opacity={0.16} />
          </lineSegments>
          <GlobeAtmosphere />
          {crises.map((crisis) => (
            <GlobeMarker
              key={crisis.id}
              crisis={crisis}
              isSelected={crisis.id === selectedCrisisId}
              reducedMotion={reducedMotion}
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
 * Device pixel ratio is capped per viewport tier and no shadows are
 * rendered.
 */
export default function GlobeCanvas(props: GlobeCanvasProps) {
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window === "undefined" ? 1024 : window.innerWidth
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const dpr = useMemo(() => dprForWidth(viewportWidth), [viewportWidth]);

  return (
    <Canvas
      dpr={dpr}
      camera={{ position: [0, 0, 6], fov: GLOBE_CAMERA_FOV }}
      frameloop={props.reducedMotion ? "demand" : "always"}
      performance={{ min: 0.5 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        stencil: false,
      }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      aria-hidden="true"
    >
      <GlobeScene {...props} />
    </Canvas>
  );
}
