import { useEffect, useState } from "react";
import * as THREE from "three";

/**
 * Earth surface assets (NASA Blue Marble imagery, public domain,
 * downloaded from the three.js examples texture set).
 *
 * Equirectangular 2:1 maps align with the UV layout of
 * `THREE.SphereGeometry`, which is also the layout `latLonToPosition`
 * assumes for crisis markers.
 */
const BASE = import.meta.env.BASE_URL;

export const EARTH_TEXTURE_URLS = {
  day: `${BASE}textures/earth/earth_atmos_2048.jpg`,
  night: `${BASE}textures/earth/earth_lights_2048.png`,
  specular: `${BASE}textures/earth/earth_specular_2048.jpg`,
  normal: `${BASE}textures/earth/earth_normal_2048.jpg`,
  clouds: `${BASE}textures/earth/earth_clouds_1024.png`,
} as const;

export interface EarthTextures {
  day?: THREE.Texture;
  night?: THREE.Texture;
  specular?: THREE.Texture;
  normal?: THREE.Texture;
  clouds?: THREE.Texture;
}

interface TextureRequest {
  key: keyof EarthTextures;
  url: string;
  colorSpace: THREE.ColorSpace;
}

const TEXTURE_REQUESTS: readonly TextureRequest[] = [
  { key: "day", url: EARTH_TEXTURE_URLS.day, colorSpace: THREE.SRGBColorSpace },
  {
    key: "night",
    url: EARTH_TEXTURE_URLS.night,
    colorSpace: THREE.SRGBColorSpace,
  },
  {
    key: "specular",
    url: EARTH_TEXTURE_URLS.specular,
    colorSpace: THREE.NoColorSpace,
  },
  {
    key: "normal",
    url: EARTH_TEXTURE_URLS.normal,
    colorSpace: THREE.NoColorSpace,
  },
  {
    key: "clouds",
    url: EARTH_TEXTURE_URLS.clouds,
    colorSpace: THREE.SRGBColorSpace,
  },
];

/**
 * Load the Earth maps one by one so the globe can upgrade
 * progressively (surface first, clouds last). Every loaded texture is
 * disposed when the globe unmounts, including textures that finish
 * loading after unmount.
 */
export function useEarthTextures(maxAnisotropy: number): EarthTextures {
  const [textures, setTextures] = useState<EarthTextures>({});

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    const loaded: THREE.Texture[] = [];
    let cancelled = false;

    for (const request of TEXTURE_REQUESTS) {
      loader
        .loadAsync(request.url)
        .then((texture) => {
          if (cancelled) {
            texture.dispose();
            return;
          }
          texture.colorSpace = request.colorSpace;
          texture.anisotropy = Math.max(1, maxAnisotropy);
          texture.wrapS = THREE.ClampToEdgeWrapping;
          texture.wrapT = THREE.ClampToEdgeWrapping;
          loaded.push(texture);
          setTextures((current) => ({ ...current, [request.key]: texture }));
        })
        .catch(() => {
          // A missing map only weakens the surface treatment; the
          // globe keeps its fallback material and never fails to render.
        });
    }

    return () => {
      cancelled = true;
      for (const texture of loaded) texture.dispose();
    };
  }, [maxAnisotropy]);

  return textures;
}
