import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { GLOBE_RADIUS } from "./globe-framing";
import type { EarthTextures } from "./earth-textures";

/**
 * Direction from the globe centre toward the sun, in world space. One
 * vector drives the Earth surface, the cloud shading, the atmosphere
 * scattering and the key light on the crisis markers, so every layer
 * agrees about where the light comes from.
 */
export const GLOBE_SUN_DIRECTION = new THREE.Vector3(
  -0.55,
  0.38,
  0.74
).normalize();

const EARTH_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

/**
 * Earth surface: day imagery, normal-mapped relief, a masked ocean sun
 * glint, night-side city lights and a grazing-angle atmospheric haze.
 * Lighting is directional sunlight only (plus a small ambient floor),
 * matching the rest of the scene.
 */
const EARTH_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uSpecularMap;
  uniform sampler2D uNormalMap;
  uniform vec3 uSunDirection;
  uniform float uNormalStrength;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
    vec3 surfaceNormal = normalize(vWorldNormal);

    // Tangent frame for the equirectangular normal map: east, north,
    // up. Near the poles the up vector is swapped so the frame never
    // collapses.
    vec3 up = abs(surfaceNormal.y) > 0.99
      ? vec3(0.0, 0.0, 1.0)
      : vec3(0.0, 1.0, 0.0);
    vec3 tangent = normalize(cross(up, surfaceNormal));
    vec3 bitangent = cross(surfaceNormal, tangent);
    vec3 sampledNormal = texture2D(uNormalMap, vUv).rgb * 2.0 - 1.0;
    sampledNormal.xy *= uNormalStrength;
    vec3 normal = normalize(
      tangent * sampledNormal.x +
      bitangent * sampledNormal.y +
      surfaceNormal * sampledNormal.z
    );

    vec3 sunDirection = normalize(uSunDirection);
    float sunAmount = dot(normal, sunDirection);
    float daylight = smoothstep(-0.08, 0.28, sunAmount);
    float diffuse = clamp(sunAmount, 0.0, 1.0);

    vec3 dayColor = texture2D(uDayMap, vUv).rgb;
    vec3 nightColor = texture2D(uNightMap, vUv).rgb;
    float oceanMask = texture2D(uSpecularMap, vUv).r;

    vec3 sunColor = vec3(1.0, 0.96, 0.9);
    vec3 color = dayColor * (0.035 + diffuse * sunColor * 0.95);

    // Restrained ocean glint: Blinn-Phong, masked to water.
    vec3 halfDirection = normalize(sunDirection + viewDirection);
    float specular = pow(max(dot(normal, halfDirection), 0.0), 42.0);
    color += sunColor * specular * oceanMask * 0.28 * daylight;

    // Night side: warm city lights where the surface is dark.
    color += nightColor * vec3(1.0, 0.78, 0.5) * (1.0 - daylight) * 0.85;

    // Limb haze: blue scattering concentrated at grazing angles.
    float rim = pow(1.0 - clamp(dot(normal, viewDirection), 0.0, 1.0), 3.0);
    color += vec3(0.16, 0.42, 0.85) * rim * (0.12 + 0.32 * daylight);

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

interface EarthSurfaceProps {
  textures: EarthTextures;
  /** Swallows clicks on the sphere so far-side markers stay inert. */
  onClick?: (event: { stopPropagation: () => void }) => void;
}

/**
 * The Earth sphere itself. The photographic shader replaces a plain
 * ocean-blue material as soon as the day map is available; missing
 * auxiliary maps degrade to neutral fallbacks instead of failing.
 */
export default function EarthSurface({ textures, onClick }: EarthSurfaceProps) {
  const fallbackMaps = useMemo(() => {
    const solid = (red: number, green: number, blue: number) => {
      const texture = new THREE.DataTexture(
        new Uint8Array([red, green, blue, 255]),
        1,
        1
      );
      texture.needsUpdate = true;
      return texture;
    };
    return {
      black: solid(0, 0, 0),
      flatNormal: solid(128, 128, 255),
    };
  }, []);

  useEffect(() => {
    return () => {
      fallbackMaps.black.dispose();
      fallbackMaps.flatNormal.dispose();
    };
  }, [fallbackMaps]);

  const uniforms = useMemo(
    () => ({
      uDayMap: { value: textures.day ?? fallbackMaps.black },
      uNightMap: { value: textures.night ?? fallbackMaps.black },
      uSpecularMap: { value: textures.specular ?? fallbackMaps.black },
      uNormalMap: { value: textures.normal ?? fallbackMaps.flatNormal },
      uSunDirection: { value: GLOBE_SUN_DIRECTION },
      uNormalStrength: { value: 0.9 },
    }),
    [
      fallbackMaps,
      textures.day,
      textures.night,
      textures.normal,
      textures.specular,
    ]
  );

  return (
    <mesh onClick={onClick}>
      <sphereGeometry args={[GLOBE_RADIUS, 96, 64]} />
      {textures.day ? (
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={EARTH_VERTEX}
          fragmentShader={EARTH_FRAGMENT}
        />
      ) : (
        <meshStandardMaterial
          color="#0b3550"
          roughness={0.62}
          metalness={0.12}
          emissive="#062a38"
          emissiveIntensity={0.22}
        />
      )}
    </mesh>
  );
}
