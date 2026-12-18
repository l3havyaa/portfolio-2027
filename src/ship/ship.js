import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { config as C } from '../config.js';
import { DECK, CREW, ARCHIVE, BAY, LAB, FRAME } from './layout.js';
import { PARTS } from './blueprint.js';
import { createCockpit } from './cockpit.js';
import { createCrewRoom } from './crewRoom.js';
import { createArchiveRoom } from './archiveRoom.js';
import { createBayRoom } from './bayRoom.js';
import { createLabRoom } from './labRoom.js';
import { createRobot } from './robot.js';

const mix = THREE.MathUtils.lerp;
const ss = THREE.MathUtils.smoothstep;
const TAN = Math.tan(THREE.MathUtils.degToRad(C.CAMERA_FOV / 2));

// The ship as one continuous set on two decks, and the camera that walks it.
export function createShip(renderer, { reducedMotion, cartridges, cells }) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const upper = createCockpit();
  const lower = createCrewRoom();
  upper.scene.environment = env; upper.scene.environmentIntensity = 0.16;
  lower.scene.environment = env; lower.scene.environmentIntensity = C.ROOM_AMBIENT;
  const archive = createArchiveRoom(cartridges);
  archive.scene.environment = env; archive.scene.environmentIntensity = C.ARCHIVE_AMBIENT;
  const bay = createBayRoom();
  bay.scene.environment = env; bay.scene.environmentIntensity = C.BAY_AMBIENT;
  const lab = createLabRoom(cells);
  lab.scene.environment = env; lab.scene.environmentIntensity = C.LAB_AMBIENT;
  const robot = createRobot({ reducedMotion });
  lower.scene.add(robot.group);

  const camera = new THREE.PerspectiveCamera(C.CAMERA_FOV, 1, 0.05, 40);
  let pitch = 0, yaw = 0;

  // Board placement, set by the page layout
  const board = { w: 1, h: 1, y: 0, k: 1, px: [1, 1] };
  function setBoard(BW, BH, tall) {
    const b = tall ? CREW.boardTall : CREW.board;
    const k = b.h / BH;
    Object.assign(board, { k, y: b.y, w: BW * k, h: b.h, px: [BW, BH], tall });
    lower.layout(board.w, board.h, board.y);
  }

  // Camera pose for the current scroll state. focus: point on the board, in px.
  // push: 0 = in front of the rack, 1 = at the reader screen. shake: [x, y] in px.
  function place(state, focus, lean, push, shake, look) {
    const aspect = window.innerWidth / window.innerHeight;
    const { w, h } = DECK.pane;
    const near = Math.min(w / (2 * TAN * aspect), h / (2 * TAN)) * C.WINDOW_FILL;
    let y = mix(0, 0.5, state.pull), z = mix(near, aspect < 0.8 ? C.COCKPIT_BACK_PORTRAIT : C.COCKPIT_BACK, state.pull);
    pitch = mix(0, -0.07, state.pull);

    const down = -1.47; // almost straight down
    y = mix(y, 0.3, state.look);
    z = mix(z, DECK.hatch.z + 0.36, ss(state.look, 0, 0.8));
    pitch = mix(pitch, down, state.look);

    if (state.drop > 0) {
      // Crew room view: whole board at zoom 0, one pin at zoom 1
      const far = 7.2;
      const close = (board.tall ? C.PIN_VIEW_WIDTH_PORTRAIT / aspect : Math.max(C.PIN_VIEW_HEIGHT, 960 / aspect)) * board.k / (2 * TAN);
      const dist = far * Math.pow(close / far, state.view.zoom);
      const bx = (focus.x - board.px[0] / 2) * board.k, by = board.y - (focus.y - board.px[1] / 2) * board.k;
      const settle = Math.min(state.view.zoom / 0.6, 1);
      const ry = mix(-6.85, by + Math.tan(C.PIN_TILT[1]) * dist, settle), rz = CREW.wallZ + dist, rp = mix(-0.085, -C.PIN_TILT[1], settle);
      yaw = (board.tall ? 0.5 : 1) * -C.PIN_TILT[0] * settle;
      const d = state.drop;
      y = mix(y, ry, d);
      z = mix(mix(z, DECK.hatch.z + 0.05, ss(d, 0, 0.4)), rz, ss(d, 0.55, 1));
      pitch = mix(pitch, rp, ss(d, 0.42, 0.96));
      camera.position.x = (bx + Math.tan(yaw) * dist) * settle * ss(d, 0.9, 1);
    } else { camera.position.x = 0; yaw = 0; }
    if (Math.abs(pitch) < 1e-4) pitch = 0;

    let x = camera.position.x;
    if (state.turn > 0) {
      // Through the door in the right wall, then room after room
      const p = roomPose(state, aspect, push), e = state.turn;
      x = mix(x, p.x, e); y = mix(y, p.y, e); z = mix(z, p.z, e);
      pitch = mix(pitch, p.pitch, e); yaw = mix(yaw, p.yaw, e);
    }

    const away = (1 - 0.6 * state.look * (1 - state.turn)) * (1 - push);
    camera.position.set(x + Math.cos(yaw) * lean.x * 0.045 * away, y - lean.y * 0.03 * away, z - Math.sin(yaw) * lean.x * 0.045 * away);
    camera.rotation.set(pitch + look.y, yaw + look.x, 0, 'YXZ');
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    // Shifting the projection moves the picture and the page text on it by the same pixels
    camera.projectionMatrix.elements[8] -= (2 * shake[0]) / window.innerWidth;
    camera.projectionMatrix.elements[9] += (2 * shake[1]) / window.innerHeight;
    camera.updateMatrixWorld();
  }

  // Camera stops, each in its room's frame: [x, y, z], z measured ahead of the door (negative)
  const isTall = (aspect) => aspect < 1.15;
  const fitter = (aspect) => (w, h) => Math.max(h / (2 * TAN), w / (2 * TAN * aspect));
  const doorView = (aspect) => [0, 1.5, 0.6 + fitter(aspect)(ARCHIVE.door.w + 0.6, 3.9)];
  function archiveViews(aspect) {
    const a = ARCHIVE, tall = isTall(aspect), fit = fitter(aspect);
    return {
      rack: tall ? [0, a.rackY + 0.1, a.frontZ + fit(a.cart.w + 0.46, 4)] : [0.02, 1.8, a.frontZ + fit(6.7, 4.5)],
      read: [a.readerX, a.screen.y - 0.06, a.frontZ + fit(a.screen.w / 0.9, a.screen.h / 0.84)],
    };
  }
  // Centre of a blueprint part, in bay metres
  const S = BAY.screen, K = S.w / 2048;
  const partAt = (i) => { const [x0, y0, x1, y1] = PARTS[i].box; return [S.x - S.w / 2 + ((x0 + x1) / 2) * K, S.y + S.h / 2 - ((y0 + y1) / 2) * K]; };
  // On phones a card covers the lower part of the screen: aim low so the subject sits above it
  const lift = (d) => 0.2 * 2 * TAN * d;
  function bayView(stage, aspect) {
    const fit = fitter(aspect), zs = BAY.backZ + 0.12;
    if (!isTall(aspect)) {
      const d = fit(S.w + 0.9, S.h + 1.3), on = Math.min(stage, 1), i = Math.min(Math.max(Math.round(stage), 1), PARTS.length) - 1;
      const [px] = partAt(i); // drift a touch toward the lit part
      return [S.x + (px - S.x) * 0.06 * on, S.y - 0.05, zs + d];
    }
    const at = (s) => {
      if (s <= 0) { const d = fit(3.4, 2.4); return [S.x, S.y - lift(d), zs + d]; }
      const [px, py] = partAt(Math.min(s, PARTS.length) - 1), d = fit(1.9, 1.7);
      return [px, py - lift(d), zs + d];
    };
    const a = Math.floor(stage), b = Math.min(a + 1, PARTS.length), f = stage - a, A = at(a), B = at(b);
    return A.map((v, n) => mix(v, B[n], ss(f, 0, 1)));
  }
  function toolView(aspect) {
    const [w, h] = bay.boardSize ?? [4, 2];
    const d = fitter(aspect)(w + 0.7, h + 0.8);
    return [-BAY.halfW + d, BAY.toolY, BAY.toolZ];
  }
  function labView(at, aspect) {
    const fit = fitter(aspect), tall = isTall(aspect), n = cells.length;
    const view = (s) => {
      if (s <= 0 || s > n) { const d = fit(tall ? 2.6 : n * LAB.pitch + 1.2, 3.3); return [0, tall ? 1.45 - lift(d) * 0.5 : 1.75, LAB.cellZ + d]; }
      const d = tall ? fit(1.45, 2.4) : fit(3.8, 2.7), cx = (s - 1 - (n - 1) / 2) * LAB.pitch;
      return [cx, (tall ? 1.4 - lift(d) * 0.6 : 1.3), LAB.cellZ + d];
    };
    const a = Math.floor(at), b = a + 1, f = at - a, A = view(a), B = view(b);
    return A.map((v, i) => mix(v, B[i], ss(f, 0, 1)));
  }

  // World pose of a point in a room's frame, looking ahead plus a turn
  const pose = (f, [lx, ly, lz], turn = 0, p = 0) => ({ x: f[0] - lz, y: f[1] + ly, z: f[2] + lx, yaw: -Math.PI / 2 + turn, pitch: p });
  const toward = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), yaw: mix(a.yaw, b.yaw, t), pitch: mix(a.pitch, b.pitch, t) });
  function roomPose(state, aspect, push) {
    let p = pose(FRAME.bay, doorView(aspect));
    // Engineering bay: the schematic, stage by stage, then turn left to the tools
    p = toward(p, pose(FRAME.bay, bayView(state.stage, aspect)), state.walk);
    p = toward(p, pose(FRAME.bay, toolView(aspect), Math.PI / 2), state.tools);
    // Archive: up to its door, in, to the rack; push leans into the reader
    p = toward(p, pose(FRAME.archive, doorView(aspect)), state.toArc);
    const v = archiveViews(aspect);
    p = toward(p, pose(FRAME.archive, v.rack.map((r, i) => mix(r, v.read[i], push))), state.arcWalk);
    // Lab: cell by cell
    p = toward(p, pose(FRAME.lab, doorView(aspect)), state.toLab);
    p = toward(p, pose(FRAME.lab, labView(state.cell, aspect)), state.labWalk);
    if (state.down > 0) {
      // Look down at the hatch, fall through it, level out in open space
      const d = state.down, e = state.exit, down = -1.47;
      const over = pose(FRAME.lab, [0, (isTall(aspect) ? 3.4 : 2.5), LAB.ventZ + 0.25 * (1 - ss(e, 0, 0.25))]);
      p = { x: mix(p.x, over.x, ss(d, 0, 0.85)), z: mix(p.z, over.z, ss(d, 0, 0.85)), y: mix(mix(p.y, over.y, d), FRAME.lab[1] + LAB.floatY, e), yaw: mix(p.yaw, over.yaw, d), pitch: mix(mix(p.pitch, down, d), 0, ss(e, 0.45, 1)) };
    }
    return p;
  }

  const m = new THREE.Matrix4(), screen = new THREE.Matrix4(), local = new THREE.Matrix4();
  // CSS transform that puts the board's page element exactly where the 3D board is
  function boardTransform() {
    const { k, w, h, y } = board;
    local.set(k, 0, 0, -w / 2, 0, -k, 0, y + h / 2, 0, 0, 1, CREW.wallZ + 0.03, 0, 0, 0, 1);
    return project();
  }
  // The same for any flat part: an object, its size in metres, px per metre, centre offset
  const corner = new THREE.Matrix4();
  function planeTransform(object, w, h, ppm, [x, y, z] = [0, 0, 0]) {
    object.updateWorldMatrix(true, false);
    const k = 1 / ppm;
    corner.set(k, 0, 0, x - w / 2, 0, -k, 0, y + h / 2, 0, 0, 1, z, 0, 0, 0, 1);
    local.multiplyMatrices(object.matrixWorld, corner);
    return project();
  }
  function project() {
    const W = window.innerWidth, H = window.innerHeight;
    screen.set(W / 2, 0, 0, W / 2, 0, -H / 2, 0, H / 2, 0, 0, 0, 0, 0, 0, 0, 1);
    m.copy(screen).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(local);
    const e = m.elements;
    const q = e[15];
    // Head-on: a plain 2D transform keeps the text crisp
    if (Math.abs(e[3] / q) + Math.abs(e[7] / q) < 1e-8) return `matrix(${e[0] / q},${e[1] / q},${e[4] / q},${e[5] / q},${e[12] / q},${e[13] / q})`;
    e[2] = e[6] = e[8] = e[9] = e[11] = e[14] = 0; e[10] = 1;
    return `matrix3d(${e.map((v) => v.toFixed(7)).join(',')})`;
  }

  const point = new THREE.Vector3();
  const onWall = (p) => point.set((p.x - board.px[0] / 2) * board.k, board.y - (p.y - board.px[1] / 2) * board.k, CREW.wallZ + 0.03);
  // Where a board point lands on the screen, in px
  function toScreen(p) {
    onWall(p).project(camera);
    return [(point.x * 0.5 + 0.5) * window.innerWidth, (0.5 - point.y * 0.5) * window.innerHeight];
  }

  // Compile shaders and upload textures during the power-on, not mid-scroll
  function warm() {
    robot.group.visible = true;
    lab.hull.warm(true);
    for (const { scene } of [upper, lower, bay, archive, lab]) {
      scene.traverse((o) => { if (o.material?.map) renderer.initTexture(o.material.map); });
      renderer.compile(scene, camera);
      renderer.render(scene, camera);
    }
    robot.group.visible = false;
    lab.hull.warm(false);
  }

  const look = { x: 0, y: 0 };
  const spaceOrigin = new THREE.Vector3(FRAME.lab[0] - LAB.ventZ, FRAME.lab[1] + LAB.floatY, FRAME.lab[2]);
  const ventPoint = spaceOrigin.clone().setY(FRAME.lab[1] - LAB.hullDepth);
  return {
    extras: [], // more scenes drawn with the ship camera, outside the hull
    environment: env, renderer, spaceOrigin, ventPoint,
    setBoard, warm, place, boardTransform, planeTransform, archive, bay, lab,
    isTall: () => isTall(window.innerWidth / window.innerHeight),
    readerScale: () => window.innerHeight / (2 * TAN * (archiveViews(window.innerWidth / window.innerHeight).read[2] - ARCHIVE.frontZ)),
    toScreen, camera,
    // How far the window view has moved up the screen, in screen heights
    spaceShift: () => Math.tan(Math.min(-pitch, 1.5)) / (2 * TAN),
    seesSpace: (state) => state.look < 1 && state.drop === 0 && state.down === 0,
    seesBoard: (state) => state.look > 0.2 && state.turn < 0.85,
    update(state, dt, lean, lamp) {
      lower.lamp.target.position.copy(onWall(lamp));
      lower.lamp.intensity = mix(17, 3, state.view.zoom); // close up, the page light takes over
      lower.hatchLight.intensity = C.HATCH_LIGHT * (1 - ss(state.drop, 0.55, 1));
      lower.doorLight.intensity = C.DOOR_LIGHT * state.turn;
      lower.door.set(state.open);
      bay.door.set(state.arcOpen);
      archive.labDoor.set(state.labOpen);
      lab.hull.set(state.vent, state.down);
      upper.iris.set(state.iris);
      look.x = lean.x; look.y = lean.y;
      const half = 6 * TAN * camera.aspect;
      const zoomed = state.view.zoom > 0.5;
      const moving = robot.update(dt, { here: state.drop > 0.93, room: half, follow: zoomed ? (lamp.x - board.px[0] / 2) * board.k : null, look });
      if (moving && !zoomed) lower.lamp.shadow.needsUpdate = true;
    },
    render(state) {
      renderer.autoClear = false;
      renderer.clearDepth();
      if (state.labOpen > 0) renderer.render(lab.scene, camera);
      if (state.arcOpen > 0 && state.labWalk < 0.97) renderer.render(archive.scene, camera);
      if (state.open > 0 && state.arcWalk < 0.97) renderer.render(bay.scene, camera);
      if (state.look > 0.2 && state.walk < 0.97) renderer.render(lower.scene, camera);
      if (state.vent > 0) for (const s of this.extras) renderer.render(s, camera);
      if (state.drop < 0.75) renderer.render(upper.scene, camera);
      renderer.autoClear = true;
    },
  };
}
