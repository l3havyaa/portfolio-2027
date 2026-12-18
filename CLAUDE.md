# Portfolio 2027: spaceship portfolio for Bhavya Chaurasia (Bee)

A scroll-driven portfolio site. The visitor travels through a spaceship, one room per part of Bee's story, and ends in open space where they can contact her. It is built in phases. **Current phase: Phase 1, the hero (cockpit view).**

Read these first, in order:
1. `docs/HERO-SPEC.md` (the task in hand)
2. `docs/PLAN.md` (the whole project, rooms, order, decisions)
3. `docs/ASSETS.md` (what Bee supplies and what you build)
4. `docs/JOURNEY-SPEC.md` (Phase 2 journey room, not needed until Phase 1 is approved)

## Stack
- Vite with vanilla JavaScript (ES modules). No framework, no TypeScript.
- Three.js for the space scene and the glass shader.
- GSAP (with ScrollTrigger) for timelines and Lenis for smooth scroll.
- Plain CSS with custom properties. No Tailwind, no UI kit.
- Do not add other dependencies without asking.

The project is not scaffolded yet. First task: scaffold with `npm create vite@latest . -- --template vanilla` (keep the existing `docs/`, `assets/`, `CLAUDE.md`, `.gitignore`), then `npm i three gsap lenis`. Then fill in the commands below.

## Commands
- `npm run dev`: dev server
- `npm run build`: production build
- `npm run preview`: serve the build

## Structure
```
index.html
src/
  main.js          entry, boots everything
  config.js        every tunable number in one place
  space/           Three.js scene: stars, sun, planet, asteroids, meteors, milky way, glass post-pass
  cockpit/         frame, glass effects, parallax
  hud/             typed intro text
  scroll/          Lenis + scroll progress
  styles/          tokens.css, base.css, hero.css
public/            static files served as-is
assets/cockpit/    Bee's artwork drops here later (frame plate, textures)
assets/reference/  look references, never shipped
docs/              plan and specs
```

## Working rules
- Work one phase at a time. When a phase's acceptance criteria are met, stop and wait for Bee's review. Do not start the next phase.
- Put every tunable number (star count, speeds, meteor interval, parallax strength) in `src/config.js` so Bee can adjust by feel.
- Never invent Bee's story, titles, dates, clients or claims. Use visible placeholders written as `PLACEHOLDER: ...`.
- Never hard-code a time span such as "3+ years". Compute it from a date in `src/config.js` so the site stays correct without edits.
- Ask before: adding a dependency, changing the room order, or anything that changes scope.
- If a task involves building or modelling 3D objects, use Blender MCP if it is connected. If it is not, remind Bee to use it.
- Do not commit any single asset over 5 MB without asking.

## Design rules (keep it looking human-made)
- One light direction and one accent colour (amber `#ff8a3d`) across the whole site. No purple-to-blue gradients, no neon, no emoji, no stacked glass cards.
- Restraint over decoration. Slow, weighty motion with long ease-outs. One thing moving at a time during story beats; ambient motion stays quiet.
- Small imperfections are good (scratches, slight asymmetry). Perfect symmetry and uniform spacing look generated.
- Terminal text uses a monospace face. Default `IBM Plex Mono` until Bee picks between VT323, IBM Plex Mono and Share Tech Mono.

## Performance and accessibility
- Target 60 fps on a mid-range laptop. Cap pixel ratio at 2. Pause rendering when the tab is hidden.
- Initial load under 8 MB. Everything in the hero is drawn in code, so it should be far smaller.
- Respect `prefers-reduced-motion`: no meteors, no parallax, slow or static stars.
- All text is real DOM text. The canvas is `aria-hidden`. Keyboard users can scroll with normal keys.

## Checking your work
Run the dev server, then use Playwright to take screenshots at 1440x900 and 390x844, read the console for errors, and report frame time. Show Bee the screenshots. Do not say something works without having looked at it.
