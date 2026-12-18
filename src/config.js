// Every tunable number lives here. Adjust by feel.

export const config = {
  // Renderer
  MAX_PIXEL_RATIO: 2,
  CAMERA_FOV: 60,

  // Forward flight
  BASE_SPEED: 22,          // units per second at 1x
  SCROLL_MAX_SPEED: 2.5,   // multiplier reached once the cockpit is in view
  REDUCED_MOTION_SPEED: 0.25, // multiplier used when prefers-reduced-motion is on

  // Stars
  STAR_COUNT: 3000,
  STAR_DEPTH: 2000,        // length of the star volume; stars recycle to the far end
  STAR_SPREAD: 1300,       // half-width of the volume; wide enough to fill the view at the far end
  STAR_NEAR_CLEAR: 18,     // keep this radius around the flight line empty so nothing hits the lens
  STAR_SIZE_MIN: 1.5,      // px at 1x pixel ratio, for distant stars
  STAR_SIZE_MAX: 3.6,
  STAR_BRIGHT_SHARE: 0.04, // share of stars that are noticeably larger and brighter
  STAR_WARM_SHARE: 0.08,
  STAR_COOL_SHARE: 0.10,
  STAR_TWINKLE: 0.35,      // 0 = steady, 1 = strong
  STAR_FADE_FAR: 0.15,     // share of depth over which stars fade in at the far end
  STAR_BRIGHTNESS: 1.35,   // overall gain on the moving stars

  // Backdrop: fixed stars at infinity that give the sky its density. They do not move.
  BACKDROP_STAR_COUNT: 5000,
  BACKDROP_SIZE_MIN: 1.0,
  BACKDROP_SIZE_MAX: 2.2,
  BACKDROP_BRIGHTNESS: 0.75,

  // Distant burning star. Screen position in NDC (-1..1), fixed at infinity.
  SUN_POS_DESKTOP: [-0.52, 0.62],
  SUN_POS_PORTRAIT: [-0.4, 0.72],
  SUN_CORE_SIZE: 0.012,    // share of viewport height
  SUN_CORONA: 0.035,       // strength of the soft glow
  SUN_STREAK: 0.22,        // horizontal flare streak strength
  SUN_FLICKER: 0.04,       // 0 = steady
  SUN_GHOSTS: 4,           // faded circles drifting away along the flare axis
  SUN_GHOST_ALPHA: 0.05,
  SUN_GHOST_DRIFT: 0.012,  // how fast ghosts drift out (cycles per second)

  // Distant ringed planet. Fixed on screen, only spins.
  PLANET_POS_DESKTOP: [0.7, -0.58],
  PLANET_POS_PORTRAIT: [0.62, -0.66],
  PLANET_DISTANCE: 1800,   // inside the star volume, so near stars can pass in front
  PLANET_SIZE: 0.075,      // diameter as share of viewport height
  PLANET_SPIN: 0.012,      // radians per second
  PLANET_TILT: [0.2, -0.28],  // axis tilt (x, z) in radians; also tilts the ring
  PLANET_RING_INNER: 1.3,  // in planet radii
  PLANET_RING_OUTER: 2.15,
  PLANET_RING_OPACITY: 0.45,
  PLANET_LIGHT_TOWARD_VIEWER: 0.55, // art direction: how much the sun lights the face we see

  // Glass edge pass (shader). Distortion is zero inside GLASS_CLEAR_RADIUS.
  GLASS_CLEAR_RADIUS: 0.62,   // aspect-corrected; 1.0 = edge of the long side
  GLASS_EDGE_RADIUS: 1.05,
  GLASS_CURVE: 0.035,         // barrel offset at the edge: w*w*GLASS_CURVE
  GLASS_CHROMA: 0.0006,       // extra red/blue split where the curve is active
  GLASS_VIGNETTE: 0.55,       // 0 = none, 1 = black corners

  // Glass surface (DOM canvas, generated once)
  SCRATCH_COUNT: 40,
  SCRATCH_ALPHA: [0.04, 0.12],
  SCUFF_COUNT: 3,
  DUST_COUNT: 150,
  REFLECTION_OPACITY: [0.035, 0.06], // the two diagonal bands
  REFLECTION_DRIFT_S: 38,     // seconds for one slow drift cycle

  WINDOW_FILL: 1.035,         // 1 = window edge exactly at the screen edge; larger shows more frame
  COCKPIT_BACK: 4.5,          // how far the camera steps back from the window, in metres
  COCKPIT_BACK_PORTRAIT: 7,   // phones are narrow, so step back further
  COCKPIT_OVERSCAN: 0.04,     // glass texture extends this far past the screen

  // Power-on
  BOOT_S: 1.2,

  // Intro text
  HUD_LINES: [
    { text: '> SYSTEMS ONLINE', status: true },
    { text: '> WELCOME ABOARD, CO-PILOT' },
    { label: '> COMMANDER', value: 'BHAVYA CHAURASIA', name: true }, // role word not final
    { label: '> SPECIALTY', value: 'UX DESIGN' },
    { label: '> MISSION', value: "PLACEHOLDER: Bee's own line" },
    { text: '> SCROLL TO ENTER THE SHIP' },
  ],
  TYPE_MS: [28, 40],       // per character
  TYPE_LINE_PAUSE_MS: 260,

  // Cursor parallax (cockpit only; space stays still)
  PARALLAX_LERP: 0.06,
  PARALLAX_ROTATE: [2.5, 1.8],  // degrees, y then x
  PARALLAX_SHIFT: [18, 12],     // px
  PARALLAX_REFLECTION: 1.4,

  // Scroll route. Lengths are in viewport heights of scrolling.
  LEN_PULL: 1.2,           // zoom out from the glass to the cockpit
  LEN_COCKPIT: 0.25,       // hold on the cockpit
  LEN_LOOK: 1.1,           // camera tilts down to the hatch
  LEN_IRIS: 0.8,           // blades open
  LEN_DROP: 1.9,           // down through the hatch, levelling out at the board
  LEN_OVERVIEW: 0.9,       // hold on the dark room (the robot arrives here)
  LEN_PIN_MOVE: 0.65,
  LEN_PIN_HOLD: 0.7,       // reading time at each pin
  LEN_TURN: 1.2,           // from one room to the next room's door
  LEN_DOOR: 0.7,           // hold at the closed door
  LEN_DOOR_OPEN: 0.3,
  LEN_WALK: 1.4,           // through a door, into the room
  LEN_BAY_INTRO: 0.6,      // hold on the schematic before the first stage lights
  LEN_STAGE_MOVE: 0.5,
  LEN_STAGE_HOLD: 0.75,    // reading time at each process stage
  LEN_TOOLS_TURN: 1.1,     // turn left to the tool wall
  LEN_TOOLS: 1.0,
  LEN_RACK: 0.8,
  LEN_LAB_INTRO: 0.5,      // hold on the whole row of cells
  LEN_CELL_MOVE: 0.6,
  LEN_CELL_HOLD: 0.7,      // reading time at each cell
  LEN_DOWN: 1.1,           // camera tilts down to the second hatch
  LEN_VENT: 0.7,           // its blades open
  LEN_EXIT: 2.2,           // out of the ship, levelling out in open space
  LEN_SPACE: 0.3,
  SUN_SCROLL_BOOST: 1.15,

  // Crew room
  BOARD_SIZE: [4200, 2400],
  BOARD_WIDTH_PORTRAIT: 1440, // phones: two columns, height follows the content
  PIN_VIEW_HEIGHT: 800,    // board px that fill the screen height at a pin
  PIN_VIEW_WIDTH_PORTRAIT: 500,
  PIN_TILT: [0.05, 0.035], // radians; the board is seen slightly from the side
  CAMERA_FOLLOW: 0.04,     // how fast the camera follows the lamp, per frame at 60 fps
  LAMP_FOLLOW: 0.1,
  LAMP_RADIUS: 0.88,       // share of screen height until full darkness
  LAMP_RADIUS_END: 1.45,   // the lamp opens up for the last look at the whole wall

  ROOM_AMBIENT: 0.035,     // the room is dark: only enough to read its shape
  ROOM_FILL: 0.07,
  HATCH_LIGHT: 14,         // light falling through the hatch, gone once you are inside

  // Focus of each pin: [opacity, blur in px]
  LENS_ACTIVE: [1, 0],
  LENS_NEXT: [0.22, 7],
  LENS_PASSED: [0.5, 1.5],
  LENS_HIDDEN: [0, 7],
  LENS_LERP: 0.06,

  // Engineering bay and lab
  BAY_LAMP: 40,
  BAY_AMBIENT: 0.05,
  BAY_FILL: 0.12,
  LAB_LAMP: 40,
  LAB_AMBIENT: 0.06,
  LAB_FILL: 0.12,

  // Data archive
  DOOR_LIGHT: 26,
  DOOR_OPEN_S: 0.8,
  SHAKE_PX: 7,             // the ship hums as the door opens
  SHAKE_S: 1.2,
  ENTER_S: 2.8,            // ENTER buttons on the doors: door to the room
  ARCHIVE_LAMP: 42,
  ARCHIVE_AMBIENT: 0.05,
  ARCHIVE_FILL: 0.12,
  PULL_OUT_S: 0.5,
  PULL_PUSH_S: 0.8,
  PULL_IN_S: 0.4,
  PULL_BOOT_S: 0.5,
  EJECT_SPEED: 1.7,        // how much faster the way back plays

  // Open space (contact)
  CONTACT_ENDPOINT: null,  // where the form posts JSON {name, email, message}, e.g. a Formspree URL. null = not connected
  GALAXY_COUNT: 60000,     // phones use 60% of this
  GALAXY_RADIUS: 50,
  GALAXY_POS: [17, -10, -46],       // right, up, ahead (negative) from the visitor
  GALAXY_POS_PORTRAIT: [3, -18, -52],
  GALAXY_TILT: [0.16, 0, 0.3],
  GALAXY_SPIN: 0.008,      // radians per second
  GALAXY_BRIGHTNESS: 0.8,
  SKY_STAR_COUNT: 7000,
  BAND_COUNT: 16000,       // faint band of stars right round the sky
  DUST_NEAR_COUNT: 500,
  HANDSET_DISTANCE: 3.1,   // metres ahead of the visitor
  HANDSET_X: 0.42,         // desktop: 0 = centre of the screen, 1 = right edge
  HANDSET_ANGLE: -0.3,     // resting turn, radians
  HANDSET_SPIN: 7,         // how far one drag turns it
  HANDSET_RETURN: 9,       // how strongly it comes back round to face you
  LOOK_SPEED: 1.15,        // drag: 1 = the sky sticks to the pointer
  LOOK_FOLLOW: 0.14,
  JUMP_S: 4.5,             // "Jump to contact"
  RETURN_S: 3.5,
  MAP_MAX_S: 5,            // star map: longest flight between rooms, seconds

  // Facts shown on the journey wall. Time spans are computed from these.
  COMPANY_START: '2024-01',
  LEADS: { top: '50+', middle: '20+', bottom: '4' },
};
