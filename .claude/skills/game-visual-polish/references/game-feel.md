# Game feel ("juice") checklist

A game that reacts looks more polished than one that only renders well. Add these in roughly this order; each is small.

## Motion
- **Never move things linearly in time.** Use damping (`x = damp(x, target, lambda, dt)`) for cameras and followers, easing (`Back.Out`, `Cubic.Out`) for UI and pickups, and acceleration/drag for characters and vehicles.
- **Frame-rate independence**: multiply by `dt`; clamp `dt` (e.g. max 1/20 s) to avoid tunnelling after tab switches.
- **Anticipation and follow-through**: small wind-up before a jump/attack, overshoot and settle after.
- **Squash & stretch / body roll / pitch** proportional to acceleration and turning.
- **Secondary motion**: antennas, hair, foliage, cloth wobble with a spring.

## Camera
- Smooth follow, look-ahead in the direction of motion.
- FOV kick with speed or on boost (60 → 75).
- **Trauma shake**: keep a `trauma` value 0-1, add to it on impacts, decay linearly; shake offset = maxOffset * trauma² * noise. Squaring makes small hits subtle and big hits violent.
- Brief zoom/punch on big events; slow-motion for dramatic moments (scale `dt` by 0.3 for ~0.5 s).

## Impact
- **Hit-stop**: freeze gameplay 40-100 ms on a strong hit.
- Flash the hit object white for one or two frames (emissive spike or tint).
- Particles at the contact point, oriented along the impact normal.
- Knockback with damping, not a teleport.
- Sound on every impact, pitch-randomised ±10% so repeats don't sound robotic.

## Feedback for every action
| Event | Visual | Audio |
|---|---|---|
| Jump / land | squash, dust puff | whoosh / thud |
| Shoot | muzzle flash, recoil, shell, light flash | shot + tail |
| Pickup | pop scale, sparkle burst, number floats up | rising chime |
| Damage | red vignette flash, shake, hit-stop | crunch |
| Speed / boost | FOV, motion streaks, camera rumble | rising engine pitch |
| UI hover / click | scale 1.05, colour shift | soft tick |

## Audio (WebAudio, no files needed)
- Engine/hum: oscillators (sawtooth + square) through a low-pass filter; map speed to frequency and cutoff.
- Impacts: short noise buffer burst through a band-pass filter with a fast exponential gain decay.
- Pickups: two quick sine notes rising (e.g. 660 Hz → 990 Hz).
- Start audio only after a user gesture (browsers block autoplay); keep master gain modest.
- Ambience bed (wind, city hum: filtered noise at very low gain) makes worlds feel inhabited.
- For better quality, use free sound packs (Kenney audio, freesound.org, check licences) or jsfxr-generated effects.

## Life in the world
- Something should always be moving: traffic, NPCs, birds, clouds, swaying trees, flickering neon, steam vents.
- Day/night or weather cycles are high-impact if the lighting rig is parameterised (`ART` object).

## UI polish
- Theme-appropriate font, consistent spacing, subtle glow/shadow for legibility.
- Animated numbers, transitions between screens (fade/slide 200-300 ms), a title screen with the game already rendering behind it.
- Show controls briefly, then fade the hint out once the player acts.
