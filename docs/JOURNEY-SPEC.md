# Journey room spec (Phase 2): the crew room pinboard

Status: third draft, 17 Dec 2026, from Bee's spoken briefs. Anything marked CONFIRM needs Bee before it goes live. Nothing here is final copy.

## Purpose
Show Bee's path from graphic designer to product lead as a story the visitor walks through, with the proof pinned to a wall. Tone: confident and honest, never boastful. "Not too huge, but still commendable."

## Scene
A crew room with one large wall pinboard. The visitor arrives through Vent 1. Scroll then moves a camera across the board, one pin at a time, in time order. A red string links the main pins. A work lamp follows the end of the string and lights each pin as the story reaches it.

## Evergreen rule (the site will stay live for years)
Bee will not be editing this yearly. So:
- Time spans are computed in code from dates in `src/config.js`, never typed in as text. Example: `COMPANY_START = "2024-01"`. The site shows `floor(years since start)` followed by a plus sign: "2+ years" before January 2027, "3+ years" from January 2027, "4+ years" from January 2028, and so on.
- Use dates for events ("June 2025", "from July 2026") and plus signs for counts ("50+"), never phrases that expire such as "recently" or "this year".
- Keep every figure in `src/config.js` so a change is one line.

## How the motion works (adapted from the reference portfolio's journey section)
Starting values taken from reading the reference's code. Tune by feel and keep them in `src/config.js`. Copy the technique, never the reference's text, images or visual identity.

- **Pinned stage.** One 100vh stage stays fixed while the page scrolls through a tall spacer (about 1200 to 1500vh). One master GSAP timeline is scrubbed to scroll.
- **Heavy scrub lag.** `scrub: 2.2`, so motion trails the scroll slightly and feels deliberate.
- **Zoomed board.** The board is scaled to about 1.35, so only part of it is in view at a time.
- **Camera follows the lamp.** Each frame, pan the board so the lit pin sits at the centre, counteracting the zoom: `pan = (50 - spot%) * scale`, vertical pan about 0.85 of that, smoothed with a lerp of about 0.04.
- **String drawn as the story advances.** An SVG path through the main pins, revealed with `stroke-dasharray` and `stroke-dashoffset`. The lamp sits at the tip of the drawn string.
- **Proximity lens (focus states per pin).** Active: sharp, full opacity. Next: faint ghost, about 22% opacity, blurred. Passed: about 50% opacity with 1px blur. Not reached: hidden, opacity 0, up to 7px blur.
- **Pin entrance.** From opacity 0 and scale 0.95, easing to the pin's own final tilt (each pin rotated between -6 and +6 degrees).
- **Holds.** Pause briefly on each pin so the visitor can read.
- **Return to centre.** Ease the camera back to the centre before leaving the room.
- **Reduced motion.** Show the whole board statically with all pins visible and the string drawn.

## How the reference's content blocks map to ours
Same structure of content types, our own story.

| Reference block | Our block |
|---|---|
| Opening quote, "scroll on" prompt | Intro note (pin 00) |
| Numbered chapter labels ("01 -- ORIGIN") | Log labels on each pin |
| Origin micro-story | Pin 01, graphic designer to product design |
| "Places I've worked" typewriter note | Pins 02 and 03, a typed card of roles |
| Big stat blocks | Funnel card (pin 05) and a small stat row |
| Colour stamps | Winner stamp, founding team badge, product lead name plate |
| Polaroid | Cheque photo (pin 06) |
| Philosophy terminal card | "What I care about" card (pin 09) |
| Handwritten marker notes | Short marker annotations on pins (Bee to supply 3) |
| Torn signature scrap | Signed scrap at the end (pin 10) |

## Pins, in time order
The red string runs through the main pins. Pins marked "off-string" sit nearby on the board and light up when the lamp passes.

| Log | Object on the wall | When | Status |
|---|---|---|---|
| 00 | Intro sticky note, opening line | n/a | Draft |
| 01 Origin | Pinned early graphic design piece, crooked | 2020 | Placeholder photo for now |
| 02 Summer 2023 | Two ticket stubs: PossibleWorks, Hashira | Summer 2023 | Spellings final |
| 03 Boarding | Boarding pass plus founding team badge | January 2024 | Draft, years figure computed |
| 04 Many hats | Cluster of small name tags | 2024 onwards | Bee to confirm the hats |
| 05 First contact | Funnel card plus five text patches | Ongoing | Draft |
| 06 The win | Polaroid with cheque, winner stamp | June 2025 | Needs photos |
| 07 Community (off-string) | Small event ticket, Friends of Figma Hyderabad, kept low-key | Annual event | Draft |
| 08 The account | Sealed envelope with a CLASSIFIED stamp | From July 2026 | Version A chosen |
| 09 What I care about (off-string) | Terminal-style card | n/a | Draft |
| 10 Now | Name plate, signature scrap | Today | Needs signature |

## Draft copy
First person, plain words, short. Each pin is 20 to 40 words. Square brackets are gaps.

**00 Intro:** I love working on products that are easy to use and open to everyone. This wall is how I got here. [Bee to rewrite in her own words]

**01 Origin, 2020:** I started as a graphic designer in the design team at Mahindra University and ended up leading it as design team head. Then I got curious about how products actually work, and I followed that into product design.

**02 Summer 2023:** UX intern at PossibleWorks and at Hashira, in the summer of 2023. This is where I found out what product design really is.

**03 Boarding, January 2024:** I joined AgentAnalytics.AI in January 2024, as part of the founding team. {computed}+ years in, I'm still building. (Do not mention an intern role at this company. Bee chose to leave it out.)

**04 Many hats:** Design is where I started. A startup does not give you one lane, so I picked up the rest: building prototypes, presenting pitches alongside our founder, bringing in leads, and leading projects. [CONFIRM the list]

**05 First contact:** I've spoken with Volkswagen, Opel, Arcadia, Apollo Tires and Vanguard. For the company I've generated 50+ top-of-funnel leads, 20+ in the middle of the funnel, and 4 at the bottom.

**06 The win, June 2025:** My team won the Maruti Suzuki India Limited challenge. I built the prototype and the pitch, and presented it alongside our founder.

**07 Community:** I'm on the organising team of Friends of Figma Hyderabad, an annual event. I got T-Hub, where we work, to host it for free. (Keep this pin small. Bee does not want much focus on it.)

**08 The account, from July 2026:** Ongoing since July 2026. I lead an org-level product for India's largest automobile manufacturer. The details stay sealed for now. (Version A, chosen by Bee. Fallback if ever needed: "a large enterprise".)

**09 What I care about:**
```
> products
> problem solving
> usability
> accessibility
```
Short line under it: I love working on products, and on making them usable and accessible for everyone. [Bee to rewrite]

**10 Now:** Product lead at AgentAnalytics.AI. [signature: Bhavya Chaurasia]

## Rules for pin 06 and pin 08
- Do not use the words "deal", "won", "signed" or "contract" about the automobile client in any copy. The pin states only what Bee does: she leads the product. This stays true whatever happens to the commercial agreement.
- Do not link pin 06 and pin 08 in the copy, the string or the camera path.
- Show no screenshots, prototypes or UI from the client product on pin 08. The sealed envelope is the whole pin.
- Do not state a duration for the project.

## Photos and assets: what goes where
**Placeholder policy.** Bee will supply photos only after she has seen the journey section working. Until then every photo slot ships as a visible placeholder: a neutral paper-coloured rectangle at the final aspect ratio with the label `PHOTO: <filename>`. Swapping in the real photo later must be a file drop with no code change. Expected files live in `assets/journey/` (see its README).

| Pin | What Bee supplies | Required |
|---|---|---|
| 00 | None | No |
| 01 Origin | One early graphic design piece (poster, logo or social post) | Yes |
| 02 Summer 2023 | None. Text on ticket stubs | No |
| 03 Boarding | Optional: a team or founders photo, only with their consent | No |
| 04 Many hats | None | No |
| 05 First contact | None. Company names as plain text, no logos | No |
| 06 The win | The cheque photo. Optional: a photo of pitching with the founder, and a screenshot of the challenge prototype if she may show it | Cheque photo: yes |
| 07 Community | 1 or 2 photos from the event, the event logo if allowed, a sponsor logo only with permission | At least 1 photo |
| 08 The account | Nothing | Must stay empty |
| 09 What I care about | None | No |
| 10 Now | A recent portrait, and her signature on white paper (photo or scan) | Both |
Photos should have the same warm-key, cool-shadow lighting where possible, or be graded to match. Export WebP, long edge 2000px, under 400 KB each.

## Voice rules
- First person, plain, specific. Say what happened and what Bee did.
- Company wins are framed as team wins, then state Bee's own part.
- No superlatives about herself. The facts carry it.
- Never state a figure, date or client name that Bee has not confirmed.

## Decided
- Spellings are final: PossibleWorks (one word) and Hashira. Do not ask again.
- Pin 01 states 2020 as the start: joined the design team at Mahindra University and became design team head.
- Friends of Figma: T-Hub gave the venue for free and Bee made that happen. One short line, small pin.
- Photos are placeholders until Bee has seen the section working.
- Company is named: AgentAnalytics.AI.
- Years at the company are computed from January 2024.
- Client described as "India's largest automobile manufacturer" (Version A).
- No intern role mentioned at AgentAnalytics.AI.
- Funnel figures (50+, 20+, 4) are current. Company names shown as plain text.
- Venue for Friends of Figma was T-Hub.

## Open questions
None blocking. Pin 04 tags were decided by default on 17 Dec (Designer, Prototype builder, Pitch presenter, Lead generation, Project lead). Bee reviews everything at the end.
