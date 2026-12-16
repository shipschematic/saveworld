import { useMemo } from "react";
import * as THREE from "three";
import { ATMOSPHERE_SCALE, GLOBE_RADIUS } from "./globe-framing";
import { GLOBE_SUN_DIRECTION } from "./EarthSurface";

/**
 * View- and sun-dependent atmosphere. The rim brightens at the limb
 * (Fresnel) and is strongest on the daylit side, so the halo reads as
 * scattering around a lit planet rather than a flat neon outline.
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
  uniform vec3 uSunDirection;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewDirection;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDirection = normalize(vViewDirection);
    float facing = clamp(abs(dot(normal, viewDirection)), 0.0, 1.0);
    float rim = pow(1.0 - facing, 3.5);

    float sunFacing = clamp(
      dot(normal, normalize(uSunDirection)) * 0.5 + 0.5,
      0.0,
      1.0
    );
    float lit = mix(0.16, 1.0, pow(sunFacing, 1.4));
    vec3 color = mix(
      vec3(0.10, 0.28, 0.65),
      vec3(0.42, 0.72, 1.0),
      sunFacing
    );
    float alpha = rim * lit * uIntensity;

    // Interleaved-gradient-noise dither: breaks 8-bit banding in the
    // low-alpha halo without changing its average brightness.
    float dither = fract(
      52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))
    );
    alpha += (dither - 0.5) / 255.0;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * Atmosphere shell: a slightly larger back-side sphere whose rim glow
 * comes from the scattering term above. Included in the camera fit
 * radius (`GLOBE_FIT_RADIUS`) so the glow never crops the framing.
 */
export default function GlobeAtmosphere() {
  const uniforms = useMemo(
    () => ({
      uSunDirection: { value: GLOBE_SUN_DIRECTION },
      uIntensity: { value: 0.55 },
    }),
    []
  );
  return (
    <mesh scale={ATMOSPHERE_SCALE} raycast={() => null}>
      <sphereGeometry args={[GLOBE_RADIUS, 64, 48]} />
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
