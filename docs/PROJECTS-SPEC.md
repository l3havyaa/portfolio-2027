# Projects room spec (Phase 3): the data archive

Status: first draft, 17 Dec 2026. Bee asked Claude to make the calls and review at the end, so every open item below has a default. Nothing is final until Bee reviews.

## How the reference presents its work (and what we take)
The reference portfolio presents work in three beats:
1. **A skip offer.** A short note before the section: it is worth a look, but if you are short on time, jump to the next section. Respects the visitor's time.
2. **A themed place you enter.** "Best Work" is a metro platform. The visitor presses ENTER, the whole viewport vibrates as if travelling, then they arrive inside the work view. A clear "Return to Platform" control brings them back.
3. **A hover gallery for the rest.** A grid of smaller pieces under category labels, with a "hover around to see the magic" prompt and a custom cursor label.

## Our version: the data archive
| Reference | Ours |
|---|---|
| Skip note | A line at the start of the room: "Short on time? Jump to contact." with a button |
| Metro platform and ENTER METRO | An archive door and ENTER ARCHIVE. The door slides open and the room vibrates slightly as if the ship is humming |
| Case-study view inside the metro | A rack of data cartridges. Pull one, it slots into a reader, and the case study opens in the reader screen |
| Return to Platform | RETURN TO RACK (also on Escape) |
| Custom cursor label | Cursor label over cartridges: PULL. Over the reader: READ. Over the return control: EJECT |
| Hover gallery | The Lab room: glass cells with a looping preview on hover |

## Cartridge rack
- A wall rack of 6 to 8 cartridges in slots, each with a mission code (for example `MC-01`), a project name and a year on its spine, in the terminal font.
- Hover: the cartridge lifts a few pixels and its spine lights amber. Click or press Enter: it slides out, the camera pushes to the reader, the cartridge slots in, the reader screen powers on.
- Keyboard: arrow keys move between cartridges, Enter pulls one, Escape returns.

## Case study view (inside the reader)
Fixed template, so every project reads the same way:
1. Header: mission code, name, year, role, status
2. One-line summary
3. The problem (2 to 3 sentences)
4. What I did (3 to 5 bullets)
5. Outcome (a figure only if Bee confirms it)
6. Images: 2 to 4, with captions
7. Link out (live site, repo or post) if public

## Sealed cartridges
Any project Bee has not confirmed as public renders as a SEALED cartridge: mission code, year and a one-line generic description only, a SEALED stamp, no details and no images. It cannot be opened. This keeps confidential work honest and visible without exposing it.

## Candidate projects (CONFIRM which are public)
| Candidate | Default |
|---|---|
| Immersive 3D cinema seat-booking prototype | Public (repo and launch post exist) |
| 3D virtual photo booth | Public if Bee confirms |
| Company website 2.0 | Public once live |
| Revenue Assurance Command Center (utility demo) | Sealed until confirmed |
| FIR application for police officers | Sealed until confirmed |
| WaveflowDB launch brochure and promo video | Public after the event if the company allows |
The org-level automotive product is not a cartridge. It appears only as the sealed envelope in the journey (pin 08).

## Motion
- ENTER: door slides, 0.8 s, ease-out. A 6 to 8 px vibration for about 1.2 s (the reference's travel effect, kept small).
- Pull: slot-out 0.5 s, camera push 0.8 s, slot-in 0.4 s, screen boot flicker 0.5 s.
- Reduced motion: no vibration, no camera push; the case study simply opens.

## Mobile
Rack becomes a vertical list of cartridges. The reader becomes a full-screen sheet with a back button.

## Assets needed from Bee (later)
For each public project: 2 to 4 images (WebP, 2000px long edge, under 400 KB), a link, and the five text fields above. Until then, cartridges and images are labelled placeholders.
