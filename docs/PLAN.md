# Project plan

## Concept
A scroll-driven portfolio where the visitor moves through a spaceship. Scrolling is a forward camera move, so each room is a section of Bee's story, the previous room stays behind, and the journey ends outside the ship where the visitor can send a message. Nothing about it should look generated: restrained palette, weighty motion, real content.

## Reference sites (techniques, not styling)
- **Kibori (ThreeUI):** cinematic page with a Three.js scene, shader transitions and scripted scroll.
- **Bajkamalsingh portfolio (the HTML Bee shared):** no 3D engine. Depth comes from layered images, GSAP, Lenis smooth scroll, pinned timelines scrubbed by scroll, a spotlight/focus effect, mouse parallax, opt-in sound, a horizontal "world" section.

## Rooms, in walking order
| Room | Section | What the visitor gets | Visual idea |
|---|---|---|---|
| Cockpit | Hero | Who Bee is, in her words, on the glass | Seat view through curved glass, moving stars, burning star, planet, meteors |
| Vent 1 | Transition | Leaving the hero | Camera pushes into a grille, through a duct, into the next room |
| Crew room | Journey | Career milestones | Wall pinboard, camera travels pin to pin, strings connect related pins |
| Engineering bay | Toolkit and process | How she works, what she uses | Engine blueprint whose parts are process stages and light up on scroll; tool rack below |
| Data archive | Projects | Case studies, picked by the visitor | Rack of data cartridges with mission codes; pull one, it slots into a reader, the case study opens |
| Lab | Experiments | Side projects | Glass cells with looping previews and honest status labels |
| Black box | Lessons from failures | What went wrong and what changed | Orange flight recorder in a dim room; scrambled text decodes into incident reports |
| Crew quarters | About and memories | The person behind the work | Bunk and shelf; each object opens a memory |
| Ship's log | Writing | LinkedIn posts and articles | Dated log entries linking out |
| Vent 2 and open space | Contact | Send a message, see availability | Exit through a vent into a 3D particle universe; drag to look around; terminal-style form on screen; looking up shows the vent back |
| Star map | Navigation | Jump to any room | Fixed icon opening a constellation, each room a star |

Backlog: testimonials as radio transmissions. Dropped: observation deck, crew manifest, supply depot.

## Scroll model
Scroll drives a forward camera move through the ship. Each room is a pinned scene with one master timeline scrubbed to scroll, with holds where the visitor needs to read. In open space (contact), scroll stops driving the camera and drag-to-look takes over; a short line says "drag to look around".

## Who builds what
- **Bee:** artwork showing physical places (cockpit, vent, rooms), pinned items, her photo, all copy and content.
- **Claude Code:** all code and anything code can draw: space scene, glass effect, HUD, scroll engine, vent tunnel, pinboard camera, blueprint, black box decoding, star map, contact scene, form delivery.

## Phases
| Phase | Bee delivers | Built | Review gate |
|---|---|---|---|
| 0. Direction | References, role label, font pick, intro copy | Font specimen, spec | Direction approved |
| 1. Hero (current) | Nothing required to start | Endless space, glass, parallax, typed intro, scroll hook | Hero feels right |
| 2. Vertical slice | Cockpit plate, vent close-up, crew room plate, journey pins, particle code, contact copy | Vent 1, pinboard camera, vent 2, open-space contact, star map, form delivery | Whole site walkable end to end |
| 3. Data archive | Project content, thumbnails, mission codes | Cartridge rack and reader | Picking a project feels natural |
| 4. Engineering bay and black box | Process stages, tools, failure notes | Blueprint power-up, tool rack, decoding screen | Both rooms read clearly |
| 5. Lab, quarters, ship's log | Experiment previews, memories, post list | Cells, shelf, log | Tone feels like Bee |
| 6. Polish and launch | Sound choice, favicon, resume link | Preloader, cursor, sound toggle, mobile, performance, accessibility, deploy | Final walkthrough on desktop and phone |

Journey room content and mechanics: see `docs/JOURNEY-SPEC.md` (Phase 2).
Projects room content and mechanics: see `docs/PROJECTS-SPEC.md` (Phase 3).

## Decisions still open
- Terminal font: VT323, IBM Plex Mono or Share Tech Mono (default IBM Plex Mono).
- Role label: Commander, Pilot or Mission Specialist; visitor is Co-pilot.
- Image source for later plates: AI generation with clean-up, hand illustration, or Blender.
- Mobile: simpler phone version of a desktop-first site, or full mobile experience.
- Which interior room holds Vent 2.
- Form delivery service (for example Formspree or EmailJS, or a small serverless function).

## Risks
- Style drift between room images: generate them in one session with a locked style reference and the same lighting description.
- No true transparency from image generators: fill the window with flat green and key it out.
- Blur when zooming a big bitmap: build the pinboard from separate pin files.
- Page weight: WebP or AVIF, lazy-load later rooms.
- Scroll-to-drag handoff in open space can confuse visitors: clear on-screen hint and a visible return vent.
- Confidential work on the pinboard or in failure stories: use redacted versions and keep client details out.
