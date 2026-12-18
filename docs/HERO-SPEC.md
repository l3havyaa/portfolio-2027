# Phase 1: Hero spec (cockpit view)

The first thing a visitor sees. They are inside a spaceship, moving through space, looking out through one big curved glass pane. Numbers below are starting values. Tune them by eye and keep them in `src/config.js`.

## What the visitor experiences
1. The screen is black, then the glass powers on with a short flicker.
2. They are cruising forward through an endless starfield. A distant burning star glows in one corner, a distant planet turns slowly in another, rocks drift past, and a meteor crosses roughly every 7 seconds.
3. Text types itself onto the glass: a short space-themed introduction to Bee.
4. When they move the cursor, the cockpit shifts like a head turning, while space stays still.
5. A hint appears: scroll to enter the ship. Scrolling speeds up the stars and fades the text (the vent transition itself is Phase 2).

## Composition
- Full viewport. The glass fills almost all of it.
- Show very little cockpit. Only a thin dark frame at the edges, so the eye goes to space and the text. No buttons, no controls, no dashboard.
- The glass is curved but the curve is only visible at the edges (see "Glass"). The centre is clear and undistorted.
- Text sits in the centre area, width up to about 640 px, never touching the edges.

## Layers, back to front
| Layer | Built with | Moves with cursor? |
|---|---|---|
| Space scene (stars, sun, planet, rocks, meteors, Milky Way) | Three.js on one full-screen canvas | No. Space stays still |
| Glass edge pass (curve, chromatic fringe, vignette) | Shader post-process inside the same canvas | Its centre follows the cockpit shift slightly |
| Glass effects (scratches, dust, reflections) | Offscreen canvas texture in a DOM layer, `mix-blend-mode: screen` | Yes, reflections slide a little more than the frame |
| HUD text | DOM text, typed in | Yes, moves with the cockpit |
| Cockpit frame | DOM/SVG in v1, replaced by Bee's artwork later | Yes |

Make the cockpit wrapper about 4% larger than the viewport on every side so its edges never show when it shifts.

## Space (endless, looping)
- **Forward flight.** The camera moves forward at a constant slow speed. Stars live in a deep volume (about 2000 units) and are recycled to the far end when they pass the camera, so it never ends and never visibly loops. About 3000 stars, mostly white with a few warm and cool tints, sizes varied, gentle twinkle. Expose a `speed` value; scroll will raise it from 1x to about 6x.
- **Distant burning star.** Fixed position in the upper area, off-centre. Bright core, soft corona, one faint horizontal flare streak, and a few faded ghost circles drifting away from it (see `assets/reference/1-2-BtOrg0Rn.mp4`). It sits at infinity: it does not move as the ship moves. Slight slow flicker.
- **Distant planet.** Fixed in a lower corner, partly cropped by the frame. It does not get closer as the ship moves. It only rotates slowly on its axis. Procedural surface (noise shader), blue-white with dark patches as in the reference, a thin atmosphere rim, lit from the direction of the burning star. About 18 to 22% of viewport height.
- **Drifting rocks.** Three to six visible at any time, grey and rocky, at different depths, tumbling slowly. They are real depth objects, so they pass by as the ship moves (see `assets/reference/1-1-ChqZcYr1.mp4`). Low-poly sphere with noise displacement, lit from the star.
- **Milky Way band.** A faint diagonal band of dense stars and dark dust in the far background. Very low contrast.
- **Meteor.** About every 7 seconds (random jitter of plus or minus 1.5 s). The first one appears about 4 seconds after load. A thin bright streak with a fading tail, 18 to 30% of screen width, crossing the upper two-thirds on a diagonal in a random direction, lasting about 0.7 s. Additive blending.

## Glass
- **Edge curve.** Barrel distortion that is zero inside radius 0.62 of the screen (aspect-corrected) and ramps up to the edge: `w = smoothstep(0.62, 1.05, r)`, offset about `w*w*0.035`. Add a slight chromatic split (red, green, blue sampled at slightly different offsets) only where `w > 0`.
- **Rim.** A faint cool-white highlight line along the inner edge of the frame, brighter in one corner so the light direction is consistent with the burning star.
- **Vignette.** Gentle darkening toward the corners.
- **Scratches and dust.** Generate once on an offscreen canvas: about 40 hairline scratches at alpha 0.04 to 0.12, clustered near the edges, two or three larger scuffs, about 150 dust specks. Subtle. Bee may replace this with her own texture later.
- **Reflections.** Two soft diagonal bands at 5 to 9% opacity and one small hot spot toward the burning star. They drift slowly and slide slightly with the cursor.

## Parallax (cursor as head turn)
- Normalise the pointer to -1..1. Smooth it with a lerp (factor about 0.06 per frame) so it feels weighty.
- Apply to the cockpit wrapper inside a parent with `perspective: 1200px`: `rotateY(px * 2.5deg) rotateX(-py * 1.8deg) translate(px * -18px, py * -12px)`.
- Reflections move 1.4x the frame's amount.
- Space does not move with the cursor.
- Touch devices: no cursor parallax in Phase 1.

## Cockpit frame, version 1
- Dark panel around the edges with a rounded window cut-out (corner radius about 6% of the smaller viewport side), frame thickness about 3 to 5%.
- A thin bevel highlight on the inner edge and two or three faint panel seams at the extremes. Nothing else.
- Build it so a transparent PNG/WebP plate from Bee at `assets/cockpit/frame.webp` replaces it when present (`config.USE_FRAME_PLATE`).

## Intro text (HUD)
Typed onto the glass in a monospace face. Real DOM text. The name is the page's `<h1>`.

Draft copy, `PLACEHOLDER` until Bee writes the final lines:
```
> SYSTEMS ONLINE
> WELCOME ABOARD, CO-PILOT
> COMMANDER ........ BHAVYA CHAURASIA
> SPECIALTY ........ UX DESIGN
> MISSION .......... PLACEHOLDER: Bee's own line
> SCROLL TO ENTER THE SHIP
```
- Role words are not final (Commander, Pilot or Mission Specialist). Keep them in `config.js`.
- Typing speed about 28 to 40 ms per character with small pauses between lines, and a blinking block cursor. Click or any key finishes the typing instantly.
- Colour: pale cool white `#d7ecf5` with a very faint glow. Status words (SYSTEMS ONLINE) in amber `#ff8a3d`.
- Size: `clamp(15px, 1.6vw, 24px)`.
- After typing ends, show the scroll hint at the bottom centre with a small slow chevron.

## Scroll behaviour in Phase 1
- The hero is pinned for about 100vh of scroll, on a page about 300vh tall.
- Progress 0 to 1 over that distance: star speed rises from 1x to about 6x, the HUD fades out between 15% and 50%, the burning star brightens a little.
- At the end, show a block reading `PLACEHOLDER: vent transition arrives in Phase 2`.
- Use Lenis for smooth scrolling.

## Boot sequence
Black, then a quick two-step flicker to full brightness over about 1.2 s, then the HUD starts typing.

## Acceptance criteria
- [ ] The view reads as looking out of a curved glass pane. Curvature is visible only at the edges.
- [ ] Almost no cockpit is visible and nothing draws attention to controls.
- [ ] Stars flow forward endlessly with no visible loop point.
- [ ] The burning star and planet stay in the same place on screen while the ship moves. Only the planet rotates.
- [ ] Rocks drift past at different depths.
- [ ] A meteor appears about every 7 seconds.
- [ ] Moving the cursor shifts the cockpit and not the space, smoothly.
- [ ] The intro types in, can be skipped, and the scroll hint appears afterwards.
- [ ] Scrolling speeds up the stars and fades the text.
- [ ] 60 fps on a mid-range laptop. No console errors.
- [ ] Works with reduced motion on (no meteors, no parallax, calm stars).
- [ ] Screenshots at 1440x900 and 390x844 shown to Bee.

## Not in Phase 1
Vent transition, any other room, sound, preloader polish, mobile gyro, final cockpit artwork, contact form.

## Open decisions (use the default and flag it)
- Terminal font: default IBM Plex Mono.
- Role label: default as in the draft copy.
- Final intro copy: placeholders.
