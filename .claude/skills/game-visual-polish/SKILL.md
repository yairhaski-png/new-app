---
name: game-visual-polish
description: Make browser and code-built games look good instead of like grey-box prototypes. Covers art direction, lighting, PBR materials, procedural textures, post-processing (bloom, ambient occlusion, tone mapping, colour grading), atmosphere, game feel/juice, audio, HUD polish, and a screenshot-driven loop where Claude renders the game, looks at the frames and fixes what it sees. Use this whenever the user asks to build, prototype or improve any game (Three.js, Babylon.js, Phaser, PixiJS, canvas, WebGL, Godot/Unity scripts too), says a game "looks bad / cheap / flat / ugly / like programmer art", wants it to look "AAA", "realistic", "like GTA / Fortnite / Zelda", or asks for better graphics, visuals, effects, atmosphere or polish, even if they never say "polish".
---

# Game Visual Polish

Games built by Claude usually look bad for reasons that have nothing to do with skill and everything to do with process. This skill fixes the process.

## Why Claude-made games look cheap (the diagnosis)

Read this first, because each fix below targets one of these:

1. **No art direction.** Code gets written before anyone decides how the game should *feel*. Result: default grey `MeshBasicMaterial`, pure primary colours, a white background. Great-looking games, from GTA to indie, start from a palette, a time of day, and a mood.
2. **Default lighting.** One ambient light plus one white directional light at noon = flat, shadowless, depthless. Most of what makes a AAA screenshot look expensive is *light*: low warm sun, cool fill, shadows, ambient occlusion, bounce, fog.
3. **No post-processing.** No tone mapping, no bloom, no colour grade, no vignette. Raw linear output looks like a CAD viewer.
4. **Primitive shapes, untextured.** Cubes and spheres in flat colour. Even without asset files you can get detail cheaply: procedural canvas textures, roughness variation, rounded bevels, silhouette clutter, instancing hundreds of props.
5. **Empty worlds.** A plane and three objects. Density, layering (foreground / midground / skyline) and life (moving traffic, particles, swaying foliage) sell scale.
6. **No game feel.** Things move linearly with no easing, nothing reacts to impacts: no screen shake, no squash, no hit-stop, no sound. The game looks dead even when it renders well.
7. **Never looking at the result.** Claude writes 800 lines and declares victory without seeing a single frame. Z-fighting, blown-out bloom, black screens and stretched textures go unnoticed. **This is the biggest one**, and the screenshot loop below fixes it.

## Be honest about the target

GTA 6 is the product of ~1,000+ artists and engineers over a decade, with motion capture, photogrammetry and a custom engine. Nobody gets that from a prompt, and promising it sets the user up for disappointment. What *is* achievable in a browser game built with Claude:

- A **cohesive, stylised, atmospheric** look that reads as intentional and professional, like a good indie game or a polished game-jam winner.
- A **vertical slice**: one street, one level, one mechanic that looks and feels great, rather than a huge empty world.
- Clear upgrade paths: real 3D models (glTF from Sketchfab / Quaternius / Kenney / Poly Haven, all free), HDRIs, and later a desktop engine (Unreal 5 / Unity HDRP / Godot 4) if they want near-photoreal.

When the user asks for "GTA 6 graphics", say this briefly and kindly in one or two sentences, then deliver the best achievable version. Don't lecture.

## Workflow

### 1. Write a 6-line art direction brief before any code

Decide and write down (in a comment at the top of the main file, or an `ART` config object):

- **Mood & reference**: e.g. "Miami dusk, Vice City / Drive (2011) neon", "cosy Ghibli meadow at noon", "rain-soaked cyberpunk alley".
- **Time of day & key light**: sun elevation and colour (low = dramatic; 3-15° is golden hour).
- **Palette**: 5-7 hex colours, plus one accent for gameplay-critical things (player, pickups, enemies).
- **Atmosphere**: fog colour (match the horizon) and density.
- **Style**: stylised-lowpoly, toon, pixel art, or "realistic-lite" (PBR + post). Pick one and be consistent.
- **Hero readability**: the player and interactables must contrast with the world (value, saturation or rim light).

If the user gave no direction, pick a strong one that suits the genre and tell them in one line what you chose.

### 1b. Appeal first: vivid and readable beats dark and detailed

A no-skill baseline with a bright saturated sky, an open beach and simple buildings looked *better* than a dark, hazy street full of detail. People judge a screenshot in a second, by colour, light and composition. Detail comes second. So:

- **Open the composition.** Avoid a narrow canyon of walls: give one side open space (beach, park, water, plaza, valley) so the sky and the light read.
- **Paint the sky.** A gradient with a visible sun and clouds (the starter's `skyMaterial`) does more for the frame than any building. Pure white or grey sky = failure.
- **Light what the camera sees.** Put the key light so it hits the faces the player looks at. Backlighting the whole frame makes it muddy.
- **Saturated, varied palette** for buildings, props and people; a dark grey world reads as cheap however detailed.
- **Haze is seasoning.** Fog and sun glow should add depth, not wash out a third of the frame.

### 2. Start from a solid rendering baseline

- **3D in the browser** → Three.js. Copy `assets/threejs-starter.html` (a drivable golden-hour beachfront boulevard: painted sky with clouds, beach, ocean and umbrellas on one side, city on the other, sky, image-based lighting, soft shadows, procedural PBR textures with normal maps, detailed facades/shops/neon/props, an extruded car model, traffic, GTAO + bloom + grade + SMAA, chase camera, HUD, engine audio). Its helpers (`textureSet`, `normalFromHeight`, `boxUV`, `put`/`bake`, `extrudeSide`) are reusable in any 3D game. Adapt it rather than starting from a blank scene; for a non-driving game keep the renderer/lighting/post sections and replace the world. All its techniques are explained in `references/threejs-recipes.md`. Read that file before writing 3D rendering code.
- **2D** → Phaser 3 (or PixiJS). Read `references/2d-recipes.md` for palettes, pixel-art rules, parallax, lighting, particles, and Phaser's built-in FX (bloom, glow, vignette).
- **Other engines** (Babylon, Godot, Unity): the same principles apply. Babylon's `DefaultRenderingPipeline` gives bloom/tonemapping/grain/vignette in a few lines; use it.

Non-negotiables for 3D: sRGB output + ACES (or AgX) tone mapping, shadows on, an environment map for PBR materials, fog, and a post-processing stack. These six alone fix most "looks bad" complaints.

### 3. Build the world for depth and density

- Layer the frame: foreground detail, midground playfield, background skyline/mountains fading into fog.
- Use `InstancedMesh` / merged geometry for repeated props (trees, lamps, windows, rocks); hundreds cost the same as one draw call.
- Break perfect shapes: rounded boxes, random scale/rotation, rooftop clutter, irregular heights.
- Procedural textures (canvas → `CanvasTexture`) for asphalt, concrete, facades with lit windows, grass, and noise roughness. Scale UVs to world metres so textures never stretch.
- Fake expensive effects: emissive + bloom for lamps instead of 100 real lights, additive gradient decals for light pools, baked gradient domes for environment light.
- Add life: something should always be moving (traffic, NPCs, clouds, foliage sway, particles, flickering signs).

### 3b. Kill the "everything is boxes" look (detail pass)

Users judge "cheap" mostly by flat walls and primitive silhouettes. Before calling a scene done, go through this list; the starter shows each one:

- **Relief on every big surface**: paint a height layer alongside the colour and turn it into a normal map (`normalFromHeight` in the starter). Window frames stand out, glass sits recessed, bricks, slabs and cracks catch the low sun.
- **Facades are designed, not tiled squares**: window frames, mullions, sills, lintels, shutters, AC units, blinds/curtains in lit windows, grime streaks, floor bands. Mix 2-3 styles (stucco, brick, glass office).
- **Ground floors are different**: recessed shop fronts with lit interiors (shelves, products, people silhouettes), roller shutters with graffiti, awnings, neon signs (flat and blade). A street sells itself at eye level.
- **Geometry that breaks the box**: cornices, parapets, balconies, fire escapes, rooftop water towers / AC units / antennas, setbacks on towers.
- **Vehicles and characters are never stacked boxes**: extrude a side profile with wheel arches (`ExtrudeGeometry` + bevel), taper the cabin, add mirrors, light bars, lathe-turned tyres and spoked rims. Better still, load a real glTF model.
- **Foliage uses alpha-tested leaf textures** (leaflets drawn on a canvas), not solid planes or cones.
- **Street furniture and road detail**: intersections with crosswalks, manholes, patches, cracks, hydrants, benches, bins, bus stops, traffic lights.
- **Life**: people walking (instanced, bobbing), traffic, taxis, umbrellas, things that move between frames.
- **Match fake lights to the time of day**: lamp pools and glow decals belong to dusk and night. In daylight they read as stains on the road.
- **Light at eye level**: shop light spilling onto the pavement, lamp pools, and emissive tinted with colour. Pure-white emissive blows out to flat white panels.

Keep it fast: merge parts per material **per chunk** (e.g. 200 m blocks) rather than into one giant mesh, so off-screen chunks and anything outside the shadow frustum are still culled. Check `renderer.info.render` (calls, triangles) once.

### 4. Add game feel (juice)

Read `references/game-feel.md`. Minimum set: eased/damped camera, speed-reactive FOV, screen shake on impacts (trauma model), squash & stretch or body roll, particles on every important event, hit-stop on big hits, sound on every action, HUD numbers that animate. A game that *responds* looks better than one that only renders well.

### 5. Look at it: the screenshot loop (do not skip)

Render the game headlessly, look at the frames, fix, repeat. Run at least two iterations.

```bash
node <skill-dir>/scripts/screenshot.mjs path/to/index.html --out shots --frames 3 --keys "KeyW:2000,KeyA:800"
```

- It serves the folder over http, launches Chromium with software WebGL, optionally plays inputs, saves PNGs and prints a report: console errors, failed requests, and per-frame stats (brightness, contrast, colour variety) with flags like "mostly black" or "low contrast: flat".
- If the CDN is blocked (sandbox), `npm i three` (or phaser) somewhere and pass `--modules <that>/node_modules`; CDN imports are served from it.
- If Playwright is missing: `npm i -D playwright && npx playwright install chromium`.
- Headless FPS is software-rendered and very low; ignore it except to compare versions. Wait longer (`--wait 15000`+) for heavy scenes.
- Use `--scale 2` for screenshots you show the user. 1x shots look blurry, and users read that as a bad game.

Then **open every PNG with the Read tool and critique it**. When you can, also compare against a quick no-skill version of the same game or a previous iteration, and keep iterating until the newest one is clearly the best using `references/visual-review.md` (composition, value structure, lighting, colour, readability, artefacts). Write the critique down as 3-6 concrete issues ("car paint reads white because the glass cabin reflects the sky"), fix the top ones, and re-shoot. Fix console errors first: a black frame is usually a crash.

When you report to the user, show them the final screenshot(s) rather than only describing them (SendUserFile, or tell them the path).

### 6. Performance budget

Pretty and 10 FPS is not pretty. Keep draw calls low (merge/instance), cap `devicePixelRatio` at 2, one shadow-casting light with a tight frustum that follows the player, and offer a `?q=low` path that drops AO and shrinks shadow maps. Mention that the real frame rate must be checked on the user's GPU.

## Common rendering bugs to check for

- **Z-fighting / surfaces vanishing at a distance**: coplanar layers a few cm apart (road on ground, decals). Keep the camera `near` ≥ 0.1-0.5 and separate layers by more, or use `polygonOffset`.
- **Everything washed out or white**: double gamma (setting sRGB twice), tone mapping applied both in the renderer and an `OutputPass`, or an environment map with an extremely bright sun disc. Glossy objects then reflect white.
- **Black frame**: shader/module error (check the report), missing lights with `MeshStandardMaterial`, camera inside geometry.
- **Stretched textures**: box UVs are 0-1 per face; rescale them by face size.
- **Bloom everywhere**: threshold too low; only emissive/HDR values (> 1) should bloom.
- **Glowing panels that blow out to white**: emissive colours too close to white or intensity too high. Use saturated emissive colours with a gradient.
- **Glass that reads as a black hole**: pure black glass. Give it a dark blue-grey colour and some metalness so it reflects the environment.
- **A part silently missing**: a sloppy edit commented out a `scene.add(...)`. The screenshot is the only way to notice.
- **Muddy shadows / acne**: tune `shadow.bias` / `normalBias`, tighten the shadow camera.

## Delivering

Tell the user, briefly: the art direction you chose, the main techniques used, the screenshot(s), the controls, and the 2-3 highest-impact next steps (usually: real glTF models for hero objects, an HDRI, sound effects, more content in the vertical slice).
