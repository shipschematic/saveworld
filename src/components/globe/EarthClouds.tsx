import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GLOBE_RADIUS } from "./globe-framing";
import { GLOBE_SUN_DIRECTION } from "./EarthSurface";
import type { EarthTextures } from "./earth-textures";
import { clampFrameDelta } from "./globe-visuals";

/** Cloud shell radius relative to the Earth surface. */
export const CLOUD_SHELL_SCALE = 1.004;

/** Independent cloud drift (radians per second), slow enough to read as weather. */
const CLOUD_DRIFT_SPEED = 0.006;

const CLOUD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CLOUD_FRAGMENT = /* glsl */ `
  uniform sampler2D uCloudMap;
  uniform vec3 uSunDirection;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    vec4 cloud = texture2D(uCloudMap, vUv);
    float alpha = cloud.a * uOpacity;
    if (alpha < 0.01) discard;

    vec3 normal = normalize(vWorldNormal);
    float sunAmount = dot(normal, normalize(uSunDirection));
    float daylight = smoothstep(-0.2, 0.35, sunAmount);
    vec3 color = mix(
      vec3(0.12, 0.2, 0.32),
      vec3(1.0, 0.99, 0.97),
      daylight
    );
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

interface EarthCloudsProps {
  textures: EarthTextures;
  reducedMotion: boolean;
}

/**
 * Separate translucent cloud shell. It drifts independently of the
 * surface when motion is allowed, and is shaded by the same sun
 * direction so cloud tops light and fall dark with the Earth below.
 */
export default function EarthClouds({
  textures,
  reducedMotion,
}: EarthCloudsProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const uniforms = {
    uCloudMap: { value: textures.clouds },
    uSunDirection: { value: GLOBE_SUN_DIRECTION },
    uOpacity: { value: 0.62 },
  };

  useFrame((_, delta) => {
    if (reducedMotion || !meshRef.current) return;
    meshRef.current.rotation.y += clampFrameDelta(delta) * CLOUD_DRIFT_SPEED;
  });

  if (!textures.clouds) return null;

  return (
    <mesh ref={meshRef} raycast={() => null} scale={CLOUD_SHELL_SCALE}>
      <sphereGeometry args={[GLOBE_RADIUS, 64, 48]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={CLOUD_VERTEX}
        fragmentShader={CLOUD_FRAGMENT}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
