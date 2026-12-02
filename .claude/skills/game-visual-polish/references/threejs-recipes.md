# Three.js visual recipes

Snippets target Three.js r160+ (tested on r170). `assets/threejs-starter.html` uses all of them in context.

## Contents
1. Imports (CDN importmap or npm)
2. Renderer setup
3. Lighting rig (sun, fill, environment)
4. Sky and fog
5. Materials (PBR cheat sheet)
6. Procedural textures
7. Geometry that doesn't look like primitives
8. Instancing and merging
9. Faking expensive lighting
10. Post-processing stack
11. Colour grade shader
12. Particles
13. Camera
14. Loading real assets

---

## 1. Imports

Single-file HTML (pin the version):
```html
<script type="importmap">
{ "imports": {
  "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",
  "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"
} }
</script>
```
With Vite/npm: `npm i three`, then `import * as THREE from 'three'` and `three/addons/...` resolve the same way.

## 2. Renderer setup
```js
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); // AA comes from SMAA in post
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;   // or THREE.AgXToneMapping for less saturated highlights
renderer.toneMappingExposure = 0.6;                   // tune per scene by looking at screenshots
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// outputColorSpace is SRGB by default since r152. Don't set it again or convert colours manually.
const camera = new THREE.PerspectiveCamera(60, aspect, 0.5, 4000); // near >= 0.1: avoids z-fighting
```
When using `EffectComposer`, tone mapping and sRGB conversion happen in `OutputPass`; the RenderPass renders linear HDR into a half-float target. Don't add your own gamma conversion.

## 3. Lighting rig

Three layers, always:
```js
// Key: warm, low sun with shadows that follow the player
const sun = new THREE.DirectionalLight(0xffb27a, 3.2);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(2048);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 300 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
// each frame:
sun.target.position.copy(player.position);
sun.position.copy(player.position).addScaledVector(sunDir, 150);

// Fill: cool sky vs warm ground bounce (complementary to the key)
scene.add(new THREE.HemisphereLight(0x8fa7ff, 0x5a3a2a, 0.55));

// Environment: PBR materials need something to reflect
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(envScene, 0.02).texture;
scene.environmentIntensity = 0.8;
```
For `envScene`, either:
- `new RoomEnvironment()` (`three/addons/environments/RoomEnvironment.js`): neutral studio, good default for stylised games;
- an art-directed gradient dome (BackSide sphere with a zenith→horizon→ground gradient shader plus a soft sun glow): full control over mood, used in the starter;
- an HDRI via `RGBELoader` (Poly Haven, free): most realistic.

Avoid baking the `Sky` addon directly into the environment: its sun disc is so bright that every glossy object reflects white.

Lighting rules of thumb: warm key + cool fill (or the reverse at night); sun low (3-25°); one shadow caster; never pure white lights; at night use many emissive objects + bloom and a few real point/spot lights near the player.

## 4. Sky and fog
```js
import { Sky } from 'three/addons/objects/Sky.js';
const sky = new Sky(); sky.scale.setScalar(10000);
const u = sky.material.uniforms;
u.turbidity.value = 5; u.rayleigh.value = 3.2; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.86;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elevationDeg), THREE.MathUtils.degToRad(azimuthDeg));
u.sunPosition.value.copy(sunDir);
scene.add(sky);
scene.fog = new THREE.FogExp2(0xc98272, 0.0026); // colour = the sky colour at the horizon
```
Fog is the cheapest "AAA" trick: it gives aerial perspective, hides the world's edge and layers the depth. Stylised alternatives: a gradient background (`scene.background = canvasGradientTexture`) and matching fog.

## 5. Materials cheat sheet

| Surface | Settings |
|---|---|
| Car paint | `MeshPhysicalMaterial({ color, metalness: 0.3, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 })` |
| Glass | `MeshPhysicalMaterial({ color: 0x0b0f14, roughness: 0.05, metalness: 0.2, clearcoat: 1 })` (opaque dark glass reads better than transparent) |
| Chrome / rims | `MeshStandardMaterial({ color: 0xcfd3d6, metalness: 1, roughness: 0.25 })` |
| Asphalt | `roughness ~0.85` + roughness map with glossy damp patches |
| Concrete / plaster | `roughness 0.8-0.95`, albedo 0.4-0.7, never pure white |
| Foliage | `side: DoubleSide`, roughness 0.8, desaturated green; add `alphaTest` for leaf textures |
| Emissive (lamps, windows, neon) | `emissive` colour + `emissiveIntensity` 2-12 so it exceeds the bloom threshold |
| Toon / stylised | `MeshToonMaterial` with a 3-5 step gradient map + an outline pass, or flat-shaded `MeshStandardMaterial({ flatShading: true })` |

Albedo values: real materials sit between ~0.04 (charcoal) and ~0.9 (fresh snow). Pure `#000` / `#fff` albedo looks fake.

Hero objects must read: if the player's colour gets lost against the sky reflection, lower `envMapIntensity` on that material, raise saturation, or add a rim light.

## 6. Procedural textures (no asset files)
```js
function canvasTex(size, draw, { srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;          // colour maps only, NOT roughness/normal maps
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy(); // crisp at grazing angles (roads, floors)
  return t;
}
```
Recipes that work well:
- **Grain**: thousands of 1-2 px dark/light `fillRect` specks at low alpha.
- **Stains / wear**: radial gradients at low alpha (same centre for both circles).
- **Facades**: grid of windows; random subset lit in an emissive map (warm, some cool); curtains as dark bars; floor-slab lines. Make one tile cover many floors so repetition is hidden.
- **Roughness map**: uses the green channel; dark = glossy. Glossy windows on matte walls, puddles on asphalt.
- **Normal-ish detail**: for stylised looks, skip normal maps; for realism, generate one from a height canvas or use a free texture from Poly Haven / ambientCG.

**Normal maps from a height layer** (the biggest cheap upgrade for flat walls): paint a greyscale height canvas in the same pass as the colour (white = raised), then:
```js
function normalFromHeight(hc, strength) {          // Sobel on the height canvas -> tangent-space normal map
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const g = out.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  const H = (x, y) => src[((((y % h) + h) % h) * w + (((x % w) + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const nz = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = (-dx * nz * .5 + .5) * 255; d[i + 1] = (dy * nz * .5 + .5) * 255; d[i + 2] = (nz * .5 + .5) * 255; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); return out;          // wrap in CanvasTexture WITHOUT sRGB colour space
}
```
The starter's `textureSet(w, h, paint)` gives the painter four aligned layers (albedo, height, emissive, roughness/metalness packed in G/B) and returns a ready material parameter object.

For bigger projects, write textures with noise (simplex/value noise implemented in JS) rather than random specks.

## 7. Geometry that doesn't look like primitives
- `RoundedBoxGeometry` (`three/addons/geometries/RoundedBoxGeometry.js`) instead of `BoxGeometry` for anything near the camera: bevels catch highlights.
- Bend / taper vertices in code (palm trunks, fronds drooping with `t*t`).
- Add silhouette clutter: rooftop units, antennas, signs, railings.
- `LatheGeometry` for vases, lamps, bottles; `ExtrudeGeometry` from a `Shape` for car profiles, signs, logos.
- Randomise scale/rotation per instance; vary heights with a few rare outliers (towers) for a skyline.
- Scale UVs to world units so texel density is constant:
```js
const faceW = f < 2 ? depth : width;   // BoxGeometry faces: +x,-x,+y,-y,+z,-z, 4 verts each
uv.setXY(i, uv.getX(i) * faceW / TILE_METRES + offsetU, uv.getY(i) * height / TILE_METRES + offsetV);
```

## 7b. Vehicles from a side profile
```js
const s = new THREE.Shape();                          // side view, front at -z, y up
s.moveTo(-2.3, 0.45); /* nose, hood, beltline, trunk, rear ... */
s.absarc(1.4, 0.36, 0.47, 0, Math.PI, false);         // rear wheel arch
s.absarc(-1.4, 0.36, 0.47, 0, Math.PI, false);        // front wheel arch
const body = new THREE.ExtrudeGeometry(s, { depth: 1.72, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.07, bevelSegments: 3, curveSegments: 9 })
  .translate(0, 0, -0.86).rotateY(-Math.PI / 2);      // profile -> world z, extrusion -> world x
// smooth shading: drop uv/normal, mergeVertices, computeVertexNormals
```
Do the cabin as a second, narrower extrusion, tapered inwards with height, with a painted roof skin. Add lathe tyres (`LatheGeometry` of a tyre cross-section), spoked rims, light bars and mirrors. See `CAR` in the starter.

## 8. Instancing and merging
```js
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// many static meshes with the same material -> one draw call
const city = new THREE.Mesh(mergeGeometries(buildingGeos), facadeMaterial);
// many copies of one mesh -> InstancedMesh
const trees = new THREE.InstancedMesh(treeGeo, treeMat, 500);
trees.setMatrixAt(i, new THREE.Matrix4().compose(pos, quat, scale));
trees.setColorAt(i, color);  // per-instance tint
```
Per-object tint on merged geometry: add a `color` vertex attribute and `vertexColors: true`.

Merge **per material per spatial chunk** (e.g. 200 m), not into one world-sized mesh. A single giant mesh can never be frustum-culled, so it is drawn in full for the camera, the shadow map and the AO pass every frame.

## 9. Faking expensive lighting
- **Lamps / neon / windows**: emissive material + bloom. Only 1-4 real lights near the player.
- **Light pools on the ground**: an additive (`AdditiveBlending`, `depthWrite: false`) plane with a radial-gradient texture, slightly above the ground.
- **Headlights**: one `SpotLight` attached to the player car; emissive boxes for everyone else.
- **Contact shadows** under small props: a dark radial-gradient decal (multiply-ish, `opacity 0.5`) — cheaper than shadow maps.
- **God rays / haze**: big additive camera-facing planes with soft gradients near light sources.

## 10. Post-processing stack
```js
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, w, h);                   // ambient occlusion: contact darkening = depth
gtao.updateGtaoMaterial({ radius: 0.6, distanceFallOff: 1, thickness: 1.5 });
composer.addPass(gtao);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.55, 0.6, 0.9)); // strength, radius, threshold
composer.addPass(new OutputPass());                                // tone map + sRGB
composer.addPass(gradePass);                                       // display-space grade (below)
composer.addPass(new SMAAPass(w * dpr, h * dpr));                  // anti-aliasing last
// render with composer.render(dt) instead of renderer.render
// on resize: renderer.setSize, composer.setSize
```
Order matters: AO and bloom in linear HDR, then tone mapping (OutputPass), then grading and AA.
Optional extras: `BokehPass` (depth of field, photo modes/menus), `OutlinePass` (selection), `SSRPass` (reflections; expensive), `RenderPixelatedPass` (pixel-art 3D), `AfterimagePass` (motion trails).
Bloom tuning: threshold ~0.85-1.0 so only HDR emissives glow; strength 0.3-0.8. If the whole frame glows, the threshold is too low.

## 11. Colour grade shader
```js
const gradePass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uSat: { value: 1.12 }, uContrast: { value: 1.06 },
    uShadow: { value: new THREE.Vector3(-0.01, 0, 0.05) }, uHigh: { value: new THREE.Vector3(0.05, 0.015, -0.03) },
    uVignette: { value: 0.55 }, uGrain: { value: 0.03 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime,uSat,uContrast,uVignette,uGrain; uniform vec3 uShadow,uHigh; varying vec2 vUv;
  void main(){
    vec3 c = texture2D(tDiffuse, vUv).rgb;
    float l = dot(c, vec3(.2126,.7152,.0722));
    c = mix(vec3(l), c, uSat);                       // saturation
    c = (c - .5) * uContrast + .5;                   // contrast
    c += uShadow * (1. - l) + uHigh * l;             // split toning (teal shadows / warm highlights)
    vec2 d = vUv - .5; c *= 1. - uVignette * dot(d, d) * 1.6;
    c += (fract(sin(dot(vUv * 1000. + uTime, vec2(12.9898, 78.233))) * 43758.5453) - .5) * uGrain;
    gl_FragColor = vec4(c, 1.);
  }`,
});
```
Presets: *dusk* (above); *noon* (sat 1.05, neutral tones, vignette 0.3); *night neon* (shadows `(0, .02, .08)`, highlights `(.06, 0, .04)`, sat 1.2); *horror* (sat 0.6, contrast 1.15, green shadows). For film-accurate grading, `LUTPass` with a `.cube` file.

## 12. Particles
Use `THREE.Points` with a soft round sprite texture, `AdditiveBlending`, `depthWrite: false`, and a ring buffer of particles updated on the CPU (position += vel*dt, vel.y -= g*dt, size/opacity over life). For lots of particles, move the update into a vertex shader with per-particle start time attributes. Effects worth adding: exhaust/dust behind wheels, sparks on collision, muzzle flash + smoke, pickup bursts, ambient dust motes or rain streaks in the air.

## 13. Camera
- Follow with frame-rate independent damping: `pos.x = THREE.MathUtils.damp(pos.x, target.x, 5, dt)`.
- Look slightly ahead of the player, not at them.
- Widen FOV with speed (60 → 75+), small shake above a speed threshold, trauma-based shake on impacts (see `game-feel.md`).
- Collide the camera with walls (raycast from player to camera) in third-person games.

## 14. Loading real assets (biggest step up after lighting)
```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
const gltf = await new GLTFLoader().loadAsync('models/car.glb');
gltf.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
```
Free, permissively licensed sources: Kenney (CC0), Quaternius (CC0), Poly Pizza, Poly Haven (CC0 models, textures, HDRIs), ambientCG (CC0 textures), Sketchfab (check each licence), Mixamo (animated characters). Always tell the user where assets came from and their licence. Keep a procedural fallback if a model fails to load.
