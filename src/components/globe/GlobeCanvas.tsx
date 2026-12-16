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
import EarthSurface, { GLOBE_SUN_DIRECTION } from "./EarthSurface";
import EarthClouds from "./EarthClouds";
import { useEarthTextures } from "./earth-textures";
import GlobeCameraRig, { GLOBE_CAMERA_FOV } from "./GlobeCameraRig";
import GlobeControls from "./GlobeControls";
import GlobeMarker from "./GlobeMarker";

const GLOBE_AXIS_TILT = 0.32;

/** Graticule sits above the cloud shell so the reference grid stays legible. */
const GRATICULE_RADIUS = GLOBE_RADIUS * 1.012;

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
  const gl = useThree((state) => state.gl);
  const earthTextures = useEarthTextures(gl.capabilities.getMaxAnisotropy());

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

  const graticule = useMemo(() => graticuleLayers(GRATICULE_RADIUS), []);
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
      {/* Key light follows the same sun vector as the Earth shaders; a
          cool fill keeps marker facets readable on the night side. */}
      <hemisphereLight args={["#93c5fd", "#050b18", 0.35]} />
      <directionalLight
        position={[
          GLOBE_SUN_DIRECTION.x * 8,
          GLOBE_SUN_DIRECTION.y * 8,
          GLOBE_SUN_DIRECTION.z * 8,
        ]}
        color="#fff4e2"
        intensity={2.1}
      />
      <directionalLight
        position={[4, -2, 5]}
        color="#8fa8c4"
        intensity={0.45}
      />
      <directionalLight
        position={[-3, 4, -8]}
        color="#60a5fa"
        intensity={0.55}
      />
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
          {/* Physical Earth surface, cloud shell and graticule reference.
              Positions are indicative only: the operational map owns
              geographic truth for the crisis data. */}
          {/* Earth sphere swallows clicks so far-side markers cannot be
              activated through the globe; markers only receive events
              when in front. */}
          <EarthSurface
            textures={earthTextures}
            onClick={(event) => {
              event.stopPropagation();
            }}
          />
          <EarthClouds textures={earthTextures} reducedMotion={reducedMotion} />
          <lineSegments geometry={majorGraticule} raycast={() => null}>
            <lineBasicMaterial
              color="#eaf8ff"
              transparent
              opacity={0.35}
              depthWrite={false}
            />
          </lineSegments>
          <lineSegments geometry={minorGraticule} raycast={() => null}>
            <lineBasicMaterial
              color="#eaf8ff"
              transparent
              opacity={0.14}
              depthWrite={false}
            />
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
