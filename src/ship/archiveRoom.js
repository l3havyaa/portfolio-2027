import * as THREE from 'three';
import { mat, box, rail, wallMaterial, doorwayPlate, canvas2d, texture, plate, hazard, wear, seeded, contact } from './kit.js';
import { config as C } from '../config.js';
import { ARCHIVE as A, FRAME } from './layout.js';

// The data archive, behind the door in the engineering bay's back wall.
// Built in its own frame: the door is the origin, floor at y = 0, ahead is -z.

const { cart: K } = A;

function floorMap() {
  const [c, g] = canvas2d(1024, 1024);
  g.fillStyle = '#7d8487'; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) plate(g, 14 + x * 336, 14 + y * 336, 322, 322, 16, { tone: ((x * 5 + y * 3) % 4) * 0.03 - 0.05 });
  hazard(g, 380, 1000, 264, 20, 10);
  wear(g, 1024, 1024, seeded(12), 70);
  return texture(c, 16);
}

export function createArchiveRoom(count) {
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  root.position.set(...FRAME.archive);
  root.rotation.y = -Math.PI / 2;
  scene.add(root);
  const add = (o, cast = true) => { o.traverse((m) => { if (m.isMesh) { m.receiveShadow = true; m.castShadow = cast; } }); root.add(o); return o; };
  const { halfW: X, h: H, backZ: B } = A, D = -B - A.wall, mid = (B - A.wall) / 2;

  // Shell
  const plane = (w, h, m, x, y, z, rx = 0, ry = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); return add(p, false); };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, D), new THREE.MeshStandardMaterial({ map: floorMap(), roughness: 0.48, metalness: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, mid); add(floor, false);
  plane(X * 2, D, mat.dark, 0, H, mid, Math.PI / 2);
  const back = new THREE.Mesh(doorwayPlate(X * 2, H, A.exitX, A.door.w, A.door.h), wallMaterial(X * 2, H, 91));
  back.position.set(0, H / 2, B); add(back, false);
  const labDoor = createDoor(FRAME.lab); scene.add(labDoor.group);
  for (const s of [-1, 1]) plane(D, H, wallMaterial(D, H, 60 + s), s * X, H / 2, mid, 0, -s * Math.PI / 2);
  const skirt = A.exitX + A.door.w / 2 + 0.3; // stops at the lab door
  add(box(X - skirt, 0.22, 0.14, mat.dark, (X + skirt) / 2, 0.11, B + 0.07), false);

  // Overhead: a duct and two cable runs, deliberately not centred
  add(box(X * 2, 0.34, 0.5, mat.strut, 0, H - 0.2, B + 0.5, 0.05));
  for (const [y, r] of [[H - 0.52, 0.035], [H - 0.6, 0.022]]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(r, r, X * 2, 12).rotateZ(Math.PI / 2), y < H - 0.55 ? mat.amber : mat.rubber);
    pipe.position.set(0, y, B + 0.3); add(pipe);
  }
  // Side cabinets, a little uneven
  for (const [x, h, w] of [[X - 0.36, 2.25, 0.7]]) {
    add(box(w, h, 1.5, mat.dark, x, h / 2, B + 0.85, 0.05));
    for (let i = 0; i < 5; i++) add(box(w * 0.74, 0.025, 0.02, mat.strut, x, h - 0.4 - i * 0.12, B + 1.61, 0.008), false);
    add(box(0.05, 0.05, 0.02, mat.glowAmber, x + w * 0.28, h - 0.22, B + 1.61, 0.01), false);
  }

  // --- Rack: rebuilt when the layout changes -----------------------------------
  const rack = new THREE.Group(); root.add(rack);
  const label = new THREE.MeshStandardMaterial({ color: '#d8cfba', roughness: 0.75, emissive: '#ff8a3d', emissiveIntensity: 0 });
  const led = new THREE.Color('#3a2417'), ledOn = new THREE.Color('#ff8a3d');
  const casing = new THREE.MeshStandardMaterial({ color: '#8d8f8b', roughness: 0.6, metalness: 0.1 });
  const sealedCase = new THREE.MeshStandardMaterial({ color: '#4b4e4f', roughness: 0.7, metalness: 0.15 });
  const carts = count.map((open) => {
    const g = new THREE.Group();
    const mine = label.clone(); if (!open) mine.color.set('#a59c89');
    const lamp = new THREE.MeshBasicMaterial({ color: led.clone() });
    const body = open ? casing : sealedCase;
    g.add(box(K.w, K.h, K.d, body, 0, 0, -K.d / 2, 0.035), box(K.w - 0.34, K.h - 0.09, 0.014, mine, -0.06, 0, 0.003, 0.006));
    g.add(box(0.05, K.h - 0.14, 0.02, lamp, -K.w / 2 + 0.06, 0, 0.004, 0.01));
    for (let i = 0; i < 4; i++) g.add(box(0.018, K.h - 0.12, 0.035, mat.rubber, K.w / 2 - 0.055 - i * 0.034, 0, 0.006, 0.008));
    g.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
    root.add(g);
    return { g, lamp, label: mine, open, home: new THREE.Vector3(), glow: 0, lift: 0, jolt: 0, hot: false, slide: { out: 0, over: 0, in: 0 } };
  });

  // --- Reader ------------------------------------------------------------------
  const reader = new THREE.Group(); root.add(reader);
  const { w: sw, h: sh } = A.screen;
  const part = (...m) => m.forEach((o) => { o.castShadow = o.receiveShadow = true; reader.add(o); });
  const t = 0.17;
  part(
    box(sw + t * 2, t, 0.5, mat.shell, 0, sh / 2 + t / 2, -0.2, 0.05), box(sw + t * 2, t, 0.5, mat.shell, 0, -sh / 2 - t / 2, -0.2, 0.05),
    box(t, sh + 0.1, 0.5, mat.shell, -sw / 2 - t / 2, 0, -0.2, 0.05), box(t, sh + 0.1, 0.5, mat.shell, sw / 2 + t / 2, 0, -0.2, 0.05),
  );
  const glass = new THREE.MeshBasicMaterial({ color: '#0c100f' });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), glass); reader.add(screen);
  // Base with the slot: four bars around a dark hole
  const by = A.slotY, bw = sw + t * 2 + 0.12, bh = 0.62, hw = K.w + 0.05, hh = K.h + 0.05;
  part(
    box(bw, (bh - hh) / 2, 0.8, mat.strut, 0, by + (bh + hh) / 4, -0.2, 0.03), box(bw, (bh - hh) / 2, 0.8, mat.strut, 0, by - (bh + hh) / 4, -0.2, 0.03),
    box((bw - hw) / 2, hh + 0.04, 0.8, mat.strut, -(bw + hw) / 4, by, -0.2, 0.02), box((bw - hw) / 2, hh + 0.04, 0.8, mat.strut, (bw + hw) / 4, by, -0.2, 0.02),
    box(hw, hh, 0.04, mat.rubber, 0, by, -0.5, 0.01),
    box(bw - 0.3, by - bh / 2 + A.screen.y, 0.5, mat.dark, 0, (by - bh / 2 - A.screen.y) / 2, -0.3, 0.04),
  );
  const readLamp = new THREE.MeshBasicMaterial({ color: led.clone() });
  reader.add(box(0.05, 0.05, 0.03, readLamp, bw / 2 - 0.07, by + 0.1, 0.2, 0.012));
  for (const [x, r] of [[-0.86, 0.04], [-0.72, 0.028]]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 20).rotateX(Math.PI / 2), mat.dark);
    knob.position.set(x, -sh / 2 - t / 2, 0.07); reader.add(knob);
  }
  const grab = rail(0.5); grab.rotation.z = Math.PI / 2; grab.position.set(sw / 2 + 0.56, -0.2, B + 0.02 - A.frontZ); reader.add(grab);

  // --- Light: one warm lamp, upper left. The screen adds its own when it is on --
  const key = new THREE.SpotLight('#ffdcb0', C.ARCHIVE_LAMP, 12, 0.82, 0.8, 1.4);
  key.position.set(-2.5, H - 0.25, B + 4.5); key.target.position.set(-0.5, 1.5, B);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  key.shadow.camera.near = 1; key.shadow.radius = 4; key.shadow.autoUpdate = false;
  const glow = new THREE.PointLight('#ffd2a8', 0, 4, 1.6);
  root.add(key, key.target, glow, new THREE.HemisphereLight('#a9bccb', '#241f1a', C.ARCHIVE_FILL));
  const ground = contact(5, 1.6, 0.7); ground.position.set(0, 0.006, A.frontZ + 0.1); root.add(ground);

  const slot = new THREE.Vector3();
  let tall = null, last = 0;

  return {
    scene, root, labDoor, carts, screen, reader,
    layout(isTall) {
      if (tall === isTall) return;
      tall = isTall;
      const cols = tall ? 1 : 2, rows = tall ? carts.length : Math.max(4, Math.ceil(carts.length / 2));
      const cx = tall ? 0 : A.rackX, w = cols * A.pitchX, h = rows * A.pitchY, top = A.rackY + h / 2;
      reader.position.set(tall ? A.readerX + 1 : A.readerX, A.screen.y, A.frontZ);
      slot.set(reader.position.x, A.screen.y + A.slotY, A.frontZ + 0.24);
      rack.clear();
      const bar = (...a) => { const b = box(...a); b.castShadow = b.receiveShadow = true; rack.add(b); };
      bar(w + 0.1, h + 0.1, 0.04, mat.rubber, cx, A.rackY, A.frontZ - 0.42, 0.01);
      for (let r = 0; r <= rows; r++) bar(w + 0.1, 0.07, 0.46, mat.strut, cx, top - r * A.pitchY, A.frontZ - 0.22, 0.015);
      for (let c = 0; c <= cols; c++) bar(0.07, h + 0.1, 0.5, mat.strut, cx - w / 2 + c * A.pitchX, A.rackY, A.frontZ - 0.21, 0.015);
      bar(w + 0.24, 0.34, 0.56, mat.shell, cx, top + 0.2, A.frontZ - 0.22, 0.05);
      const below = top - h - 0.04;
      bar(w + 0.16, below, 0.5, mat.dark, cx, below / 2, A.frontZ - 0.24, 0.04);
      for (let i = 0; i < cols * 2; i++) bar(w / cols / 2 - 0.12, Math.max(below - 0.26, 0.05), 0.03, mat.strut, cx - w / 2 + (i + 0.5) * (w / cols / 2), below / 2, A.frontZ + 0.02, 0.02);
      carts.forEach((c, i) => c.home.set(cx - w / 2 + ((i % cols) + 0.5) * A.pitchX, top - (Math.floor(i / cols) + 0.5) * A.pitchY, A.frontZ + 0.05));
      this.header = { x: cx, y: top + 0.2, z: A.frontZ + 0.062, w: w + 0.24, h: 0.34 };
      key.shadow.needsUpdate = true;
    },
    // power: 0..1 brightness of the reader screen
    update(dt, power) {
      let sum = 0;
      const k = 1 - Math.pow(1 - 0.18, dt * 60);
      for (const c of carts) {
        c.glow += ((c.hot ? 1 : 0) - c.glow) * k;
        c.lift += ((c.hot ? (c.open ? 0.09 : 0.02) : 0) - c.lift) * k;
        c.lamp.color.copy(led).lerp(ledOn, c.glow);
        c.label.emissiveIntensity = c.glow * 0.16;
        const { out, over, in: ins } = c.slide, p = c.g.position;
        p.copy(c.home);
        p.z += c.lift + c.jolt + out * 0.95;
        if (over > 0) {
          const ahead = tall ? A.frontZ + 1.5 : A.frontZ + 1.0;
          p.x += ((tall ? 0 : slot.x) - p.x) * over;
          p.y += ((tall ? A.rackY : slot.y) - p.y) * over + Math.sin(over * Math.PI) * 0.1;
          p.z += (ahead - p.z) * over;
        }
        if (!tall) p.z += (slot.z - p.z) * ins;
        sum += p.x + p.y * 3 + p.z * 7;
      }
      if (Math.abs(sum - last) > 1e-4) { last = sum; key.shadow.needsUpdate = true; }
      readLamp.color.copy(led).lerp(ledOn, power);
      glow.intensity = power * 1.5;
      glow.position.set(reader.position.x - 0.3, A.screen.y, A.frontZ + 0.8);
    },
  };
}

// A sliding door and its frame, at the origin of the room it leads into.
// It belongs to the room before, which it sticks out into.
export function createDoor(frame) {
  const g = new THREE.Group();
  g.position.set(...frame);
  g.rotation.y = -Math.PI / 2;
  const { w, h } = A.door, out = 0.68, deep = out + A.wall, z = out - deep / 2;
  for (const s of [-1, 1]) g.add(box(0.26, h + 0.26, deep, mat.shell, s * (w / 2 + 0.13), (h + 0.26) / 2, z, 0.05), box(0.05, h * 0.62, 0.02, mat.strut, s * (w / 2 + 0.13), h * 0.55, out + 0.005, 0.01));
  g.add(box(w + 0.52, 0.34, deep, mat.shell, 0, h + 0.17, z, 0.05), box(w, 0.03, deep, mat.metal, 0, 0.015, z, 0.01));
  g.add(box(0.46, 0.045, 0.03, mat.glowAmber, -0.3, h + 0.17, out + 0.01, 0.012));

  const [c, x] = canvas2d(760, 1040);
  x.fillStyle = '#6f777b'; x.fillRect(0, 0, 760, 1040);
  plate(x, 16, 16, 728, 330, 34, { tone: 0.04 });
  plate(x, 16, 362, 728, 420, 34, { tone: -0.16, bolts: false });
  plate(x, 16, 798, 728, 226, 34, { tone: -0.05 });
  hazard(x, 60, 968, 640, 26, 14);
  wear(x, 760, 1040, seeded(8), 60);
  const face = new THREE.MeshStandardMaterial({ map: texture(c), roughness: 0.5, metalness: 0.3 });
  const panel = new THREE.Group();
  panel.add(box(w, h, 0.1, mat.strut, 0, h / 2, -0.056, 0.01));
  const skin = new THREE.Mesh(new THREE.PlaneGeometry(w, h), face); skin.position.set(0, h / 2, 0); panel.add(skin);
  panel.position.z = A.panelZ;
  g.add(panel);
  g.traverse((m) => { if (m.isMesh) m.receiveShadow = true; });
  return { group: g, set(open) { panel.position.x = open * (w + 0.04); panel.visible = open < 0.995; } };
}
