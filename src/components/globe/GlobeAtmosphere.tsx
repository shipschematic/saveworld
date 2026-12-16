import { useMemo } from "react";
import * as THREE from "three";
import { ATMOSPHERE_SCALE, GLOBE_RADIUS } from "./globe-framing";

/**
 * View-dependent atmosphere: the rim brightens where the sphere turns
 * away from the camera (Fresnel), so the halo reads as light wrapping
 * the limb instead of a flat disc behind it. Additive, no depth write.
 */
const ATMOSPHERE_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDirection;

  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vViewDirection = normalize(cameraPosition - worldPosition.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const ATMOSPHERE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewDirection;

  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vViewDirection)));
    float rim = pow(1.0 - facing, 3.0);
    float alpha = rim * uIntensity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * Atmosphere shell: a slightly larger back-side sphere whose rim glow
 * comes from the Fresnel term above. Included in the camera fit radius
 * (`GLOBE_FIT_RADIUS`) so the glow never crops the framing.
 */
export default function GlobeAtmosphere() {
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color("#38bdf8") },
      uIntensity: { value: 0.32 },
    }),
    []
  );
  return (
    <mesh scale={ATMOSPHERE_SCALE} raycast={() => null}>
      <sphereGeometry args={[GLOBE_RADIUS, 48, 32]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={ATMOSPHERE_VERTEX}
        fragmentShader={ATMOSPHERE_FRAGMENT}
        side={THREE.BackSide}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}
