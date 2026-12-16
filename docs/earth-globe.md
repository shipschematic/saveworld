# Earth globe rendering

The Explore globe is a real-time Three.js scene (React Three Fiber) showing
the Earth, its cloud shell, a faint graticule and the crisis markers. This
document records the rendering architecture, the visual assets and the
performance trade-offs of the photorealistic Earth upgrade.

## Layers, from the surface outward

| Layer          | File                  | Treatment                                                                                       |
| -------------- | --------------------- | ----------------------------------------------------------------------------------------------- |
| Earth surface  | `EarthSurface.tsx`    | Custom GLSL: day imagery, tangent-space normal map, masked ocean glint, night lights, limb haze |
| Cloud shell    | `EarthClouds.tsx`     | Translucent shader shell at `1.004 ×` the Earth radius, slowly drifting                         |
| Graticule      | `GlobeCanvas.tsx`     | 20° latitude/longitude lines at `1.012 ×` radius, 60° lines slightly brighter                   |
| Atmosphere     | `GlobeAtmosphere.tsx` | Back-side additive shell at `ATMOSPHERE_SCALE` with Fresnel rim and sun-facing scattering       |
| Crisis markers | `GlobeMarker.tsx`     | Unchanged encoding: category shape/colour, status cue, severity size, glow, selection pulse     |

The surface, cloud, atmosphere and marker lights all use one shared sun
direction, `GLOBE_SUN_DIRECTION` in `EarthSurface.tsx`. The Earth is centred
on the origin and the sun is fixed in world space, so rotating the globe moves
the terminator across the geography, as on a real planet.

## Geometry and texture alignment

`latLonToPosition` in `marker-encoding.ts` maps latitude/longitude onto the
same UV layout as `THREE.SphereGeometry`: equirectangular textures are 2:1,
longitude runs around the equator and latitude from pole to pole. Markers,
graticule lines and the Earth imagery therefore share one coordinate system,
so the markers stay on the correct coastline while the globe rotates.

The Earth sphere uses `SphereGeometry(GLOBE_RADIUS, 96, 64)`; the cloud and
atmosphere shells use lower segment counts because they carry no fine detail.
`GLOBE_AXIS_TILT` tilts the spin group so the poles are not edge-on.

## Visual assets

All Earth maps are NASA Blue Marble imagery in the public domain, downloaded
from the three.js examples texture set into `public/textures/earth/`:

| File                      | Role                                   | Size      |
| ------------------------- | -------------------------------------- | --------- |
| `earth_atmos_2048.jpg`    | Day surface colour                     | 2048×1024 |
| `earth_normal_2048.jpg`   | Terrain relief (normal map)            | 2048×1024 |
| `earth_specular_2048.jpg` | Ocean mask for the sun glint           | 2048×1024 |
| `earth_lights_2048.png`   | Night-side city lights                 | 2048×1024 |
| `earth_clouds_1024.png`   | Cloud opacity (indexed PNG with alpha) | 1024×512  |

`earth-textures.ts` loads them in sequence with `THREE.TextureLoader`, so the
globe renders immediately with a plain ocean-blue material and upgrades as
each map arrives. A failed map leaves that effect out; it never blocks the
globe. Textures are colour-managed (`SRGBColorSpace` for colour, `NoColorSpace`
for data maps), anisotropic-filtered up to the device limit, and disposed on
unmount, including textures that finish loading after unmount.

## Dependencies

No new npm packages. The upgrade uses the existing `three` and
`@react-three/fiber` dependencies; the atmosphere and Earth surfaces are plain
`ShaderMaterial`s, not a post-processing stack.

## Performance considerations

- **Texture budget:** five 2K/1K maps, about 1.7 MB of source images, decoded
  once per globe mount and shared by the surface and cloud layers.
- **Draw calls:** one Earth mesh, one cloud mesh, one atmosphere mesh, two
  graticule line sets and one group per crisis marker; no shadow maps and no
  post-processing passes.
- **Resolution:** `dprForWidth` caps device pixel ratio at 1.5 on mobile and
  1.75 on desktop; the renderer uses ACES tone mapping at exposure 1.05.
- **Frameloop:** `resolveGlobeFrameloop` pauses rendering when the tab is
  hidden or the globe is scrolled out of view, and reduced-motion users get an
  on-demand loop with no auto-rotation or cloud drift.
- **Interaction cost:** the shaders are per-fragment but short (one texture
  fetch per map, no loops); the atmosphere uses a single scattering
  approximation instead of a multi-pass raymarch.
- **Disposal:** textures, imperative line geometries and the renderer are
  disposed when the globe unmounts; no listeners or GPU resources survive.
- **Bundle:** `GlobeCanvas` measures 916.9 kB raw / 241.0 kB gzip in the
  production build, inside its 1020 kB budget and still lazy-loaded on
  `/explore` only.

## Markers and interactions

The marker system was not simplified. It keeps category geometry and colour,
status ring/spike/flat-ring cues, severity sizing, the additive billboard
glow, the selection pulse, the enlarged invisible hit sphere (minimum 44 px
target) and the drag guard that ignores clicks after more than 5 px of pointer
travel. The Earth sphere swallows clicks so markers on the far side cannot be
selected through the planet.

Existing controls are unchanged: drag to rotate, inertia, auto-rotate,
left/right/up/down buttons, arrow keys on the focusable globe group, marker
selection, crisis-list synchronisation, preview and shareable URL state.

## Verification

- `pnpm run typecheck`
- `pnpm run test` (Vitest + React Testing Library)
- `pnpm exec playwright test e2e/explore-globe.spec.ts --project=chromium`
- Before/after screenshots at identical viewports:
  `docs/globe-upgrade/before-desktop.png`, `after-desktop.png` (1280×800) and
  `before-mobile.png`, `after-mobile.png` (390×844), captured with reduced
  motion so the globe orientation is deterministic.

## Limitations and compromises

- **2K imagery.** The maps are detailed enough for the framed globe but not
  for a full-screen zoom. Higher-resolution Blue Marble maps would raise the
  texture budget substantially; progressive loading makes that a contained
  follow-up.
- **No displaced terrain geometry.** Relief is a normal map, not vertex
  displacement: mountains read through shading, but the silhouette stays a
  perfect sphere (as it should at this scale).
- **Ocean glint is approximate.** It is a masked Blinn-Phong highlight, not
  physical Fresnel/roughness water; there are no reflections or refraction.
- **Clouds are a static 1K map** with slow independent drift, no cloud
  shadows and no animated weather. This keeps the crisis markers readable.
- **Atmosphere is a single-shell approximation** (Fresnel rim plus
  sun-facing scattering), not a Rayleigh/Mie raymarch. It is deliberately
  restrained to match the dark editorial interface.
- **Graticule lines are 1 px WebGL lines.** Browsers cap line width, so the
  grid is intentionally low-opacity rather than thick; it is a reference
  layer, not a wireframe.
- **Marker positions are approximate**, as they were before: the app's crisis
  records carry location coordinates that may be city or regional centroids.
  The globe does not claim more precision than the data.
