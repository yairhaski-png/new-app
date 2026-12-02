# Reviewing a screenshot

Open each PNG with the Read tool and go through this list. Write down 3-6 concrete issues, ordered by impact, then fix the top ones and re-shoot. Be a harsh art director: "looks fine" is not a review.

## 0. Is it broken? (fix before anything else)
- Mostly black / blank → JS error (check `consoleErrors` in report.json), camera inside geometry, no lights.
- Pure white / washed out → exposure too high, double gamma, bloom threshold too low, glossy materials reflecting a hot sun disc.
- Surfaces missing or flickering (e.g. road texture gone, stripes) → z-fighting; separate coplanar layers, raise `camera.near`.
- Stretched or smeared textures → UVs not scaled to object size.
- Jagged edges everywhere → no anti-aliasing in the post stack (add SMAA/FXAA).
- Seams, gaps, floating objects, objects intersecting.

## 0b. Appeal in one second
- Would a stranger scrolling past stop for this frame? If a simpler version looks more inviting, the simpler version is right. Find out why (colour, light, openness) and fix that before adding detail.
- Is at least a third of the frame sky, water or open space with colour? A frame that is only walls and asphalt reads as grim.
- Is the frame hazy, washed out or murky anywhere big? That is a failure even if everything else is detailed.

## 1. Composition and read
- Squint (imagine it blurred): can you still tell where the player is and where to go? The player/hero must be the highest-contrast element in the frame.
- Are there distinct foreground, midground and background layers?
- Is the frame balanced, or is half of it empty sky/floor? Lower or tilt the camera, or add content.
- Is the horizon/edge of the world visible? Hide it with fog, terrain or buildings.

## 2. Value and lighting
- Is there a clear light direction with visible shadows? Long shadows from a low sun read best.
- Are there true darks *and* bright highlights (the report's `contrast` should be ≳40)? Flat mid-grey = add contrast in lighting, not just in the grade.
- Contact shadows / ambient occlusion where objects meet the ground?
- Do emissive things glow (bloom), and only those?

## 3. Colour
- Does it follow the palette from the art brief? Any off-palette default colours (pure red #ff0000, default grey)?
- Warm/cool contrast between key light and shadows?
- Saturation: the background should be calmer than gameplay elements. Over-saturated everything looks cheap.
- Does the fog colour match the sky at the horizon?

## 4. Detail and density
- Do surfaces have texture/variation at the camera's viewing distance, or are they flat colour?
- Repetition: same building/tree/window pattern visibly tiled? Add random scale, rotation, tint, offsets.
- Silhouettes: are skylines and props all perfect boxes? Add clutter and variation.
- Is anything alive/moving between frames? Compare consecutive shots.

## 4b. Primitive check (the "everything is boxes" complaint)
- Could any hero object (player, vehicles, characters) be described as "a box on a box"? Rebuild it from an extruded profile, or load a model.
- Do walls have relief (normal map) and designed openings (frames, sills), or are they flat colour with dark squares?
- Is eye level interesting (shops, signs, props), or is it just a wall base meeting the floor?

## 5. UI
- Legible over every background (outline/shadow)? Consistent font and spacing? Not covering the action?

## 6. Compared to the previous iteration
- Did the change actually help? Compare side by side. Revert changes that didn't.

## Report stats (from screenshot.mjs)
| Stat | Typical good range | If outside |
|---|---|---|
| meanBrightness | 50-140 | darker: exposure/lights; brighter: exposure/fog |
| contrast (luma std-dev) | 40-80 | low: flat lighting, add key/shadows/AO |
| nearBlackPct | < 30 (unless night) | crushed shadows or a blank frame |
| blownOutPct | < 5 | lower exposure or bloom strength |
| colorVariety | > 150 | untextured flat shading |

These numbers only catch gross problems. The visual critique is what matters.
