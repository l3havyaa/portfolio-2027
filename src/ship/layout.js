// Where everything in the ship sits, in metres. y is up, the bow is -z.
export const DECK = {
  pane: { w: 3.4, h: 2.125 },     // centre window, at z = 0
  hatch: { z: 4.2 },
  hatchR: 1.25,
  floor: -3.2,                    // cockpit floor
  ceiling: -4.0,                  // crew room ceiling
};
export const CREW = {
  floor: -9.5,
  wallZ: -1.3,                    // the wall that carries the board
  backZ: 9,
  halfW: 5.6,
  board: { y: -6.45, h: 3.9 },     // centre and height in metres
  boardTall: { y: -6.6, h: 4.4 },
};
// The rooms past the crew room sit in a line, each behind a door in the back
// wall of the one before. Each is built in its own frame: its door is the
// origin, floor at y = 0, ahead is -z (world +x).

// Engineering bay: how Bee works (blueprint) and what she uses (tool wall)
export const BAY = {
  halfW: 4.3, h: 3.9, backZ: -6.5, wall: 0.4,
  exitX: 2.85,                    // door to the archive, in the back wall
  screen: { x: -1.0, y: 2.15, w: 4.4, h: 2.2 },
  draw: 1400 / 2048,              // share of the screen width that holds the drawing
  toolZ: -3.4, toolY: 1.95,       // centre of the tool wall, on the left wall
  plate: { w: 0.82, h: 0.24 }, pitchY: 0.29, colW: 0.98,
};
// Data archive
export const ARCHIVE = {
  doorZ: 3.2,                     // where the first door sits along the crew room's right wall (it leads to the bay)
  door: { w: 1.9, h: 2.6 },
  panelZ: -0.08,
  wall: 0.4,                      // thickness between the two rooms
  halfW: 5.85, h: 3.9, backZ: -6.5,
  exitX: -4.6,                    // door to the lab, in the back wall
  frontZ: -5.95,                  // face of the rack and the reader
  cart: { w: 1.7, h: 0.36, d: 0.4 },
  pitchX: 1.82, pitchY: 0.47,
  rackX: -1.4, rackY: 1.85,
  readerX: 1.92,
  screen: { w: 2.0, h: 1.25, y: 2.1 },
  slotY: -1.12,                   // reader slot, below the screen centre
};
// Lab: side projects in glass cells. Its floor holds vent 2, the way out.
export const LAB = {
  halfW: 4.3, h: 3.9, backZ: -7.2, wall: 0.4,
  cellZ: -6.1, pitch: 1.2, cellR: 0.34, cellH: 1.1, baseH: 0.8,
  label: { w: 0.8, h: 0.5 },
  ventZ: -2.9, ventR: 0.95,       // hatch in the lab floor
  hullDepth: 1.7,                 // from that floor to the belly of the ship
  floatY: -9.5,                   // where the visitor floats, below the floor
};

// Room origins in the world, and the way from a room's frame to the world
const ahead = (f, x, z) => [f[0] - z, f[1], f[2] + x];
const bay = [CREW.halfW, CREW.floor, ARCHIVE.doorZ];
const archive = ahead(bay, BAY.exitX, BAY.backZ);
export const FRAME = { bay, archive, lab: ahead(archive, ARCHIVE.exitX, ARCHIVE.backZ) };
export const toWorld = (f, x, y, z) => [f[0] - z, f[1] + y, f[2] + x];
