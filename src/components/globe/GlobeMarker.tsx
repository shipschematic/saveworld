import { memo, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Crisis } from "../../domain/index";
import {
  CATEGORY_MARKER_ENCODING,
  STATUS_MARKER_CUES,
  latLonToPosition,
  severityMarkerScale,
  type MarkerGeometryKind,
} from "./marker-encoding";
import { GLOBE_RADIUS } from "./globe-framing";
import { clampFrameDelta, loopingProgress } from "./globe-visuals";

/** Selection pulse loop length (seconds). */
const PULSE_DURATION_SECONDS = 1.6;
/** Smallest marker hit sphere: roughly a 44px target on mobile. */
const HIT_SPHERE_MIN_RADIUS = 0.15;

/**
 * Billboard vertex stage shared by marker glow and pulse: the quad is
 * offset in view space around the marker origin, so it always faces the
 * camera regardless of the marker's surface orientation.
 */
const BILLBOARD_VERTEX = /* glsl */ `
  uniform float uSize;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 viewPosition = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    viewPosition.xy += position.xy * uSize;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const GLOW_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    float distanceFromCenter = length(vUv - 0.5) * 2.0;
    float falloff = exp(-distanceFromCenter * distanceFromCenter * 4.0);
    float alpha = falloff * uIntensity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const PULSE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uProgress;
  varying vec2 vUv;

  void main() {
    float distanceFromCenter = length(vUv - 0.5) * 2.0;
    float radius = mix(0.12, 0.95, uProgress);
    float band = smoothstep(radius - 0.16, radius, distanceFromCenter)
      * (1.0 - smoothstep(radius, radius + 0.16, distanceFromCenter));
    float alpha = band * (1.0 - uProgress) * uIntensity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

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

export interface GlobeMarkerProps {
  crisis: Crisis;
  isSelected: boolean;
  reducedMotion: boolean;
  onSelect: (crisis: Crisis, source: "globe") => void;
}

/**
 * One crisis marker: encoded geometry and colour, a status cue, an
 * additive billboard glow, a selection pulse ring and an enlarged
 * invisible hit sphere for touch. Visual-only; the encoding itself
 * lives in marker-encoding.ts and is not changed here.
 */
function GlobeMarker({
  crisis,
  isSelected,
  reducedMotion,
  onSelect,
}: GlobeMarkerProps) {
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

  const [hovered, setHovered] = useState(false);
  const pulseElapsedRef = useRef(0);
  const pulseMaterialRef = useRef<THREE.ShaderMaterial>(null);
  const encoding = CATEGORY_MARKER_ENCODING[crisis.category];
  const statusCue = STATUS_MARKER_CUES[crisis.status];
  const size =
    0.09 * severityMarkerScale(crisis.severity.level) * (isSelected ? 1.5 : 1);

  const glowUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(encoding.color) },
      uIntensity: { value: isSelected ? 0.65 : 0.4 },
      uSize: { value: size * 2.4 },
    }),
    [encoding.color, isSelected, size]
  );

  const pulseUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(encoding.color) },
      uIntensity: { value: reducedMotion ? 0.35 : 0.9 },
      uProgress: { value: reducedMotion ? 0.55 : 0 },
      uSize: { value: size * 3.2 },
    }),
    [encoding.color, reducedMotion, size]
  );

  useEffect(() => {
    pulseElapsedRef.current = 0;
  }, [isSelected]);

  useFrame((_, delta) => {
    if (!isSelected || reducedMotion) return;
    pulseElapsedRef.current += clampFrameDelta(delta);
    const material = pulseMaterialRef.current;
    if (material) {
      material.uniforms["uProgress"]!.value = loopingProgress(
        pulseElapsedRef.current,
        PULSE_DURATION_SECONDS
      );
    }
  });

  if (!location || !position || !quaternion) return null;

  return (
    <group
      position={position}
      scale={hovered ? 1.18 : 1}
      ref={(group) => {
        if (group) group.quaternion.copy(quaternion);
      }}
    >
      <mesh>
        <MarkerGeometry kind={encoding.geometry} size={size} />
        <meshStandardMaterial
          color={encoding.color}
          emissive={encoding.color}
          emissiveIntensity={isSelected ? 1.1 : 0.6}
          roughness={0.4}
          metalness={0.15}
          flatShading
          toneMapped={false}
        />
      </mesh>
      {/* Additive billboard glow: keeps the category colour readable
          against the dark sphere without changing the encoding. */}
      <mesh raycast={() => null}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          uniforms={glowUniforms}
          vertexShader={BILLBOARD_VERTEX}
          fragmentShader={GLOW_FRAGMENT}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
      {isSelected ? (
        <mesh raycast={() => null}>
          <planeGeometry args={[1, 1]} />
          <shaderMaterial
            ref={pulseMaterialRef}
            uniforms={pulseUniforms}
            vertexShader={BILLBOARD_VERTEX}
            fragmentShader={PULSE_FRAGMENT}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
      ) : null}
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
      {/* Invisible enlarged hit sphere: touch gets a comfortable target
          while the visible marker keeps its encoding size. */}
      <mesh
        onClick={(event) => {
          // Ignore clicks that ended a drag-rotate (pointer travel), so
          // rotating the globe never accidentally selects a marker.
          if (event.delta > 5) return;
          event.stopPropagation();
          onSelect(crisis, "globe");
        }}
        onPointerOver={() => {
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "";
        }}
      >
        <sphereGeometry
          args={[Math.max(size * 2.2, HIT_SPHERE_MIN_RADIUS), 12, 8]}
        />
        <meshBasicMaterial
          transparent
          opacity={0}
          depthWrite={false}
          colorWrite={false}
        />
      </mesh>
    </group>
  );
}

/**
 * Markers sit in a list that re-renders on every selection, filter or
 * search keystroke; memo keeps untouched markers out of those commits.
 */
export default memo(GlobeMarker);
