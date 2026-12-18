import * as THREE from 'three';
import { mat, box, wallMaterial, doorwayPlate, canvas2d, texture, plate, hazard, wear, seeded, contact } from './kit.js';
import { createDoor } from './archiveRoom.js';
import { PARTS, drawScreen, drawLit } from './blueprint.js';
import { config as C } from '../config.js';
import { BAY as B, ARCHIVE, FRAME } from './layout.js';

// The engineering bay, behind the door in the crew room's right wall.
// Back wall: the engine schematic, one part per process stage. Left wall: the tools.

function floorMap() {
  const [c, g] = canvas2d(1024, 1024);
  g.fillStyle = '#7a8184'; g.fillRect(0, 0, 1024, 1024);
  const rnd = seeded(31);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) plate(g, 12 + x * 336, 12 + y * 252, 324, 240, 14, { tone: (rnd() - 0.6) * 0.12 });
  hazard(g, 40, 990, 300, 20, 10);
  wear(g, 1024, 1024, rnd, 80);
  return texture(c, 16);
}

// Perforated board for the tools: dark panel, a grid of holes, a few scuffs
function pegMap(w, h) {
  const ppm = 260, W = Math.round(w * ppm), H = Math.round(h * ppm);
  const [c, g] = canvas2d(W, H);
  g.fillStyle = '#2a2f31'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(5, 7, 8, 0.85)';
  for (let y = 18; y < H; y += 26) for (let x = 18; x < W; x += 26) { g.beginPath(); g.arc(x, y, 4.2, 0, 7); g.fill(); }
  wear(g, W, H, seeded(77), 50);
  return texture(c, 8);
}

export function createBayRoom() {
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  root.position.set(...FRAME.bay);
  root.rotation.y = -Math.PI / 2;
  scene.add(root);
  const add = (o, cast = true) => { o.traverse((m) => { if (m.isMesh) { m.receiveShadow = true; m.castShadow = cast; } }); root.add(o); return o; };
  const { halfW: X, h: H, backZ: Z, wall } = B, D = -Z - wall, mid = (Z - wall) / 2;
  const plane = (w, h, m, x, y, z, rx = 0, ry = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); return add(p, false); };

  // Shell, with the door to the archive in the back wall
  plane(X * 2, D, new THREE.MeshStandardMaterial({ map: floorMap(), roughness: 0.5, metalness: 0.25 }), 0, 0, mid, -Math.PI / 2);
  plane(X * 2, D, mat.dark, 0, H, mid, Math.PI / 2);
  const back = new THREE.Mesh(doorwayPlate(X * 2, H, B.exitX, ARCHIVE.door.w, ARCHIVE.door.h), wallMaterial(X * 2, H, 120));
  back.position.set(0, H / 2, Z); add(back, false);
  for (const s of [-1, 1]) plane(D, H, wallMaterial(D, H, 130 + s), s * X, H / 2, mid, 0, -s * Math.PI / 2);
  const skirt = B.exitX - ARCHIVE.door.w / 2 - 0.3;
  add(box(X + skirt, 0.22, 0.14, mat.dark, (skirt - X) / 2, 0.11, Z + 0.07), false);
  const door = createDoor(FRAME.archive); scene.add(door.group);

  // Overhead: a pipe run that bends down into the wall by the door
  add(box(X * 2, 0.3, 0.44, mat.strut, 0, H - 0.18, Z + 0.4, 0.05));
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, X * 1.6, 12).rotateZ(Math.PI / 2), mat.amber);
  pipe.position.set(-X * 0.2, H - 0.48, Z + 0.22); add(pipe);
  const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 12), mat.amber);
  drop.position.set(X * 0.6, H - 0.93, Z + 0.22); add(drop);

  // --- Schematic screen ----------------------------------------------------------
  const S = B.screen, t = 0.14;
  const screenGroup = new THREE.Group(); screenGroup.position.set(S.x, S.y, Z + 0.12); root.add(screenGroup);
  const frame = (...m) => m.forEach((o) => { o.castShadow = o.receiveShadow = true; screenGroup.add(o); });
  frame(
    box(S.w + t * 2, t, 0.24, mat.shell, 0, S.h / 2 + t / 2, -0.04, 0.04), box(S.w + t * 2, t, 0.24, mat.shell, 0, -S.h / 2 - t / 2, -0.04, 0.04),
    box(t, S.h + 0.06, 0.24, mat.shell, -S.w / 2 - t / 2, 0, -0.04, 0.04), box(t, S.h + 0.06, 0.24, mat.shell, S.w / 2 + t / 2, 0, -0.04, 0.04),
  );
  const [sc, sg] = canvas2d(2048, 1024);
  drawScreen(sg);
  const map = texture(sc, 8);
  // Repaint once the drawing face has loaded, so the numbers use it
  document.fonts?.ready.then(() => { drawScreen(sg); map.needsUpdate = true; });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(S.w, S.h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  screenGroup.add(screen);
  // One amber copy of each part, faded in when its stage is on
  const k = S.w / 2048, pad = 24;
  const lit = PARTS.map((p, i) => {
    const c = drawLit(i, pad), [x0, y0] = p.box;
    const m = new THREE.MeshBasicMaterial({ map: texture(c, 4), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(c.width * k, c.height * k), m);
    mesh.position.set(-S.w / 2 + (x0 - pad + c.width / 2) * k, S.h / 2 - (y0 - pad + c.height / 2) * k, 0.003);
    mesh.visible = false;
    screenGroup.add(mesh);
    return mesh;
  });
  // A console under the screen, so it does not float on the wall
  add(box(S.w * 0.86, S.y - S.h / 2 - t - 0.12, 0.62, mat.dark, S.x + 0.1, (S.y - S.h / 2 - t - 0.12) / 2, Z + 0.32, 0.04));
  for (let i = 0; i < 5; i++) add(box(S.w * 0.5, 0.022, 0.02, mat.strut, S.x - 0.4, 0.3 + i * 0.1, Z + 0.64, 0.008), false);
  const consoleLamp = new THREE.MeshBasicMaterial({ color: '#3a2417' });
  add(box(0.06, 0.06, 0.02, consoleLamp, S.x + 1.5, 0.62, Z + 0.64, 0.01), false);

  // --- Tool wall, on the left wall ----------------------------------------------
  const wallGroup = new THREE.Group();
  wallGroup.position.set(-X + 0.02, B.toolY, B.toolZ); wallGroup.rotation.y = Math.PI / 2;
  root.add(wallGroup);
  const board = new THREE.Group(); wallGroup.add(board);
  const plateMat = new THREE.MeshStandardMaterial({ color: '#d6cdb8', roughness: 0.72, metalness: 0.05 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#d9792f', roughness: 0.55, metalness: 0.1 });
  let plates = [];

  // --- Light: one warm lamp, upper left as you come in ---------------------------
  const key = new THREE.SpotLight('#ffdcb0', C.BAY_LAMP, 13, 0.95, 0.75, 1.4);
  key.position.set(-1.6, H - 0.25, -0.9); key.target.position.set(-2.4, 1.3, Z + 1.6);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  key.shadow.camera.near = 0.5; key.shadow.radius = 4; key.shadow.autoUpdate = false;
  const glow = new THREE.PointLight('#ff9d5c', 0, 3.6, 1.6); glow.position.set(S.x, S.y, Z + 1.1);
  root.add(key, key.target, glow, new THREE.HemisphereLight('#a9bccb', '#241f1a', C.BAY_FILL));
  const ground = contact(4.2, 1.3, 0.6); ground.position.set(S.x + 0.1, 0.006, Z + 0.5); root.add(ground);

  const off = new THREE.Color('#3a2417'), on = new THREE.Color('#ff8a3d');
  let tall = null;

  return {
    scene, root, door, screen, screenGroup,
    get plates() { return plates; },
    // groups: [{ group, items: [names] }]. Rebuilt when the screen shape changes.
    layout(isTall, groups) {
      if (tall === isTall) return;
      tall = isTall;
      board.clear();
      const { w: pw, h: ph } = B.plate, py = B.pitchY, cw = B.colW;
      // Phones: two columns, two groups each. Wider screens: one column per group.
      const cols = tall ? [[0, 1], [2, 3]] : groups.map((_, i) => [i]);
      const rows = (col) => col.reduce((n, g) => n + 1 + groups[g].items.length, 0) + (col.length - 1) * 0.4;
      const most = Math.max(...cols.map(rows));
      const W = cols.length * cw + 0.3, Hb = most * py + 0.34;
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(W, Hb), new THREE.MeshStandardMaterial({ map: pegMap(W, Hb), roughness: 0.7, metalness: 0.2 }));
      panel.receiveShadow = true; board.add(panel);
      for (const [x, y, w, h] of [[0, Hb / 2, W + 0.1, 0.06], [0, -Hb / 2, W + 0.1, 0.06], [-W / 2, 0, 0.06, Hb + 0.06], [W / 2, 0, 0.06, Hb + 0.06]]) {
        const b = box(w, h, 0.07, mat.strut, x, y, 0.02, 0.015); b.castShadow = b.receiveShadow = true; board.add(b);
      }
      plates = [];
      cols.forEach((col, c) => {
        let y = Hb / 2 - 0.17 - py / 2;
        const x = -W / 2 + 0.15 + (c + 0.5) * cw;
        col.forEach((g, n) => {
          if (n) y -= py * 0.4;
          const head = box(pw, ph * 0.8, 0.02, headMat, x, y, 0.03, 0.01); head.castShadow = true; board.add(head);
          plates.push({ mesh: head, head: true, group: g });
          y -= py;
          for (let i = 0; i < groups[g].items.length; i++) {
            const tilt = (((g * 7 + i * 3) % 5) - 2) * 0.006; // hung by hand
            const p = box(pw, ph, 0.025, plateMat, x, y, 0.035, 0.012);
            p.rotation.z = tilt; p.castShadow = p.receiveShadow = true; board.add(p);
            const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8).rotateX(Math.PI / 2), mat.metal);
            peg.position.set(x, y + ph / 2 + 0.018, 0.05); board.add(peg);
            plates.push({ mesh: p, group: g, item: i });
            y -= py;
          }
        });
      });
      this.boardSize = [W, Hb];
      key.shadow.needsUpdate = true;
    },
    // stage: 0 = none, 1..6 = that part lit. power: screen light, 0..1
    update(stage, power) {
      lit.forEach((m, i) => {
        const o = Math.max(0, 1 - Math.abs(stage - (i + 1)) * 1.6);
        m.material.opacity = o; m.visible = o > 0.001;
      });
      const any = Math.max(0, Math.min(stage, 1));
      consoleLamp.color.copy(off).lerp(on, any);
      glow.intensity = power * (0.4 + any * 0.9);
    },
  };
}
