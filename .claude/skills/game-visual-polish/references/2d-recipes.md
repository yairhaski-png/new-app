# 2D visual recipes (Phaser 3 / canvas / PixiJS)

## Contents
1. Pick a style and stick to it
2. Palette
3. Making art without asset files
4. Depth: parallax and layering
5. Lighting and FX in Phaser
6. Particles
7. Animation and feel
8. UI / HUD
9. Free assets

---

## 1. Pick a style
- **Pixel art**: fixed low internal resolution (e.g. 320x180 or 480x270) scaled by an integer, `pixelArt: true` in the Phaser config (nearest-neighbour), no rotation/scaling by non-integers, limited palette. Never mix pixel sizes.
- **Vector / flat**: smooth shapes, rounded corners, soft shadows, gradients, consistent stroke widths.
- **Hand-painted / illustrated**: textured gradients, soft lighting, larger sprites.
Mixing styles is the #1 thing that makes 2D games look amateur.

## 1b. Atmosphere must not eat the gameplay
A test showed a moody forest (light rays, fog, dark trunks) losing to a simpler, brighter one, because in the moody one the gems were small, single-coloured and hard to see. Rules:
- The play layer (player, platforms, pickups, enemies) is the brightest and most saturated thing on screen. Background layers get lighter and lower-contrast with distance; never darker than the play layer.
- Collectibles are big (at least ~1/20 of screen height), multi-coloured, outlined, and glowing or bobbing, so they read at a glance.
- Keep at least half the background in light, open colour (sky, clearings). A wall of dark trunks reads as gloomy.
- Fog and light rays are seasoning: add them, then check the screenshot is still bright and readable.

## 2. Palette
Use a curated palette (Lospec.com palettes such as "Endesga 32", "Resurrect 64", "Sweetie 16", "Apollo"). Rules:
- Hue-shift ramps: shadows go cooler (toward blue/purple), highlights warmer (toward yellow). Don't just darken the same hue.
- Background low contrast and desaturated; gameplay layer mid; player and hazards highest contrast and saturation.
- Never pure `#000000` backgrounds: use a very dark tinted colour (`#1a1c2c`).

## 3. Making art without asset files
Generate textures at runtime with `this.make.graphics()` → `generateTexture(key, w, h)`, or draw on a canvas and `this.textures.addCanvas(key, canvas)`. Techniques:
- Shapes with a 1-2 px darker outline and a highlight strip on the top edge read as "designed".
- Gradients for skies (`fillGradientStyle`), vignette overlays, soft drop shadows (dark ellipse at 30% alpha under characters).
- Tile textures with noise and a few hand-placed details (cracks, grass tufts) rather than flat fills.
- Pixel-art sprites as string maps (each char = palette index) rendered to a canvas: easy for Claude to author and edit.

## 4. Depth: parallax and layering
- 3-5 background layers with `setScrollFactor(0.1, 0.3, 0.5, 0.8)`; farther layers lighter/bluer (atmospheric perspective) and less detailed.
- A foreground layer (scroll factor > 1, slightly blurred or dark silhouettes) between camera and player adds a lot.
- Ambient motion: drifting clouds, swaying grass (sine on x), floating dust particles, flickering lights.

## 5. Lighting and FX in Phaser (3.60+)
- **Phaser's camera bloom has no brightness threshold**: it brightens and blurs everything, turning the frame milky. Prefer per-object `preFX.addGlow` on gems and lights; if you use camera bloom, keep strength very low and compare a screenshot with and without it.
- Built-in FX pipeline: `sprite.preFX.addGlow(color, outer, inner)`, `camera.postFX.addBloom(color, offX, offY, blur, strength)`, `camera.postFX.addVignette(x, y, radius, strength)`, `addColorMatrix()` for grading (`.saturate`, `.contrast`, `.hue`), `addBarrel`, `addShine`, `addPixelate`, `addTiltShift`.
- Light2D: `this.lights.enable().setAmbientColor(0x303050)`, `sprite.setPipeline('Light2D')`, `this.lights.addLight(x, y, radius, color, intensity)`. Pair with normal maps for depth; even without them, dark ambient + warm torches transforms a scene.
- A full-screen multiply overlay (dark blue at 40%) with additive light sprites punched in = cheap night scene.

## 6. Particles (Phaser 3.60+ API)
```js
this.add.particles(x, y, 'spark', {
  speed: { min: 80, max: 240 }, angle: { min: 0, max: 360 }, lifespan: 500,
  scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD',
  tint: [0xffe08a, 0xff9a3c], quantity: 20, emitting: false,
}).explode(20);
```
Use for: landing dust, jump puffs, hit sparks, coin sparkles, footsteps, trails behind fast objects, ambient fireflies/snow/rain.

## 7. Animation and feel
- Tween everything that appears or changes: `this.tweens.add({ targets, scale: { from: 0, to: 1 }, ease: 'Back.Out', duration: 250 })`.
- Squash & stretch on jump/land (scaleY 1.2 / 0.8 for ~80 ms).
- `this.cameras.main.shake(120, 0.006)` on hits; `flash(80)` on damage; brief hit-stop (pause physics 50-80 ms).
- Camera: `startFollow(player, true, 0.1, 0.1)` with a deadzone and look-ahead offset in the movement direction.
- Idle animation (breathing bob) so nothing is ever perfectly still.

## 8. UI / HUD
- One display font that fits the theme (Google Fonts: Press Start 2P / Silkscreen for pixel art; Rajdhani / Orbitron for sci-fi; Fredoka / Baloo for cute).
- Text with outline or shadow for readability over gameplay (`setStroke('#1a1c2c', 6)`, `setShadow`).
- Panels: 9-slice rounded rectangles with a subtle border and inner highlight.
- Animate number changes (count up), pulse on gain, shake on loss.

## 9. Free assets
Kenney.nl (CC0, huge 2D packs), itch.io free asset packs (check licences), OpenGameArt (check licences), Lospec palettes, Google Fonts. Credit sources to the user.
