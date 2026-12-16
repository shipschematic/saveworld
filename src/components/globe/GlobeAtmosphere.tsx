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
    float facing = clamp(
      abs(dot(normalize(vNormal), normalize(vViewDirection))),
      0.0,
      1.0
    );
    float edge = 1.0 - facing;
    // Two layers: a tight bright core at the limb plus a broad soft
    // halo, so the glow reads as atmosphere rather than a hard ring.
    float rim = pow(edge, 4.0) * 0.65 + pow(edge, 1.6) * 0.35;
    float alpha = rim * uIntensity;
    // Interleaved-gradient-noise dither: breaks 8-bit banding in the
    // low-alpha halo without changing its average brightness.
    float dither = fract(
      52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))
    );
    alpha += (dither - 0.5) / 255.0;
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
