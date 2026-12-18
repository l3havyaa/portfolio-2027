import * as THREE from 'three';
import { mat, box, wallMaterial, canvas2d, texture, plate, hazard, wear, seeded, contact } from './kit.js';
import { createHull } from './hull.js';
import { config as C } from '../config.js';
import { LAB as L, FRAME } from './layout.js';

// The lab, behind the door in the archive's back wall: a row of glass cells,
// one side project in each. The hatch in its floor is the way out of the ship.

function floorMap() {
  const [c, g] = canvas2d(1024, 1024);
  g.fillStyle = '#80878a'; g.fillRect(0, 0, 1024, 1024);
  const rnd = seeded(58);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) plate(g, 12 + x * 252, 12 + y * 336, 240, 324, 14, { tone: (rnd() - 0.55) * 0.12 });
  wear(g, 1024, 1024, rnd, 70);
  return texture(c, 16);
}

// --- What floats in each cell -----------------------------------------------------
const cream = new THREE.MeshStandardMaterial({ color: '#e4dac4', roughness: 0.6 });
function face(w, h, paint) {
  const [c, g] = canvas2d(w, h); paint(g, w, h);
  return new THREE.MeshStandardMaterial({ map: texture(c, 4), roughness: 0.6 });
}
const MODELS = {
  ticket() {
    const g = new THREE.Group();
    const top = face(512, 256, (x, w, h) => {
      x.fillStyle = '#e4dac4'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#d9792f'; x.fillRect(0, 0, 70, h);
      x.fillStyle = '#2a2420'; x.font = '500 46px "IBM Plex Mono", monospace'; x.fillText('ROW F', 110, 92); x.fillText('SEAT 12', 110, 160);
      x.setLineDash([10, 10]); x.strokeStyle = '#2a2420'; x.lineWidth = 4; x.beginPath(); x.moveTo(380, 16); x.lineTo(380, h - 16); x.stroke();
      for (let i = 0; i < 9; i++) x.fillRect(410 + i * 9, 60, i % 3 ? 4 : 7, 140);
    });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.012), [cream, cream, cream, cream, top, cream]);
    g.add(slab);
    return g;
  },
  booth() {
    const g = new THREE.Group();
    g.add(box(0.3, 0.2, 0.15, mat.dark, 0, 0, 0, 0.03));
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.068, 0.07, 32).rotateX(Math.PI / 2), mat.metal); lens.position.z = 0.1; g.add(lens);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.048, 32), new THREE.MeshStandardMaterial({ color: '#0d1315', roughness: 0.1, metalness: 0.6 })); glass.position.z = 0.136; g.add(glass);
    g.add(box(0.06, 0.03, 0.02, mat.glowAmber, 0.1, 0.07, 0.08, 0.008));
    // A strip of three photos hanging out of the bottom
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.24), face(128, 440, (x, w, h) => {
      x.fillStyle = '#efe6d3'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) { x.fillStyle = ['#7b6656', '#5d6468', '#8a6a4f'][i]; x.fillRect(12, 14 + i * 140, w - 24, 120); }
    }));
    strip.position.set(-0.06, -0.21, 0.04); strip.rotation.z = 0.05; g.add(strip);
    return g;
  },
  journal() {
    const g = new THREE.Group();
    const cover = new THREE.MeshStandardMaterial({ color: '#b5602a', roughness: 0.7 });
    const pages = new THREE.MeshStandardMaterial({ color: '#efe6d3', roughness: 0.9 });
    for (const s of [-1, 1]) {
      const half = new THREE.Group(); half.rotation.y = s * 0.42; g.add(half);
      half.add(box(0.2, 0.28, 0.012, cover, s * 0.1, 0, -0.008, 0.006));
      half.add(box(0.19, 0.27, 0.02, pages, s * 0.097, 0, 0.008, 0.004));
    }
    const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.16), mat.glowAmber); ribbon.position.set(0.01, -0.2, 0.03); g.add(ribbon);
    return g;
  },
  list() {
    const g = new THREE.Group();
    g.add(box(0.26, 0.34, 0.014, mat.strut, 0, 0, -0.01, 0.01));
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.29), face(256, 340, (x, w, h) => {
      x.fillStyle = '#efe6d3'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) {
        const y = 40 + i * 60, done = i < 2;
        x.strokeStyle = '#2a2420'; x.lineWidth = 4; x.strokeRect(24, y, 30, 30);
        if (done) { x.strokeStyle = '#d9792f'; x.lineWidth = 6; x.beginPath(); x.moveTo(28, y + 15); x.lineTo(38, y + 26); x.lineTo(54, y + 2); x.stroke(); }
        x.fillStyle = done ? 'rgba(42,36,32,0.35)' : 'rgba(42,36,32,0.8)'; x.fillRect(72, y + 11, 110 + ((i * 37) % 50), 8);
      }
    }));
    sheet.position.z = 0.0; g.add(sheet);
    g.add(box(0.1, 0.03, 0.02, mat.metal, 0, 0.17, 0.004, 0.008));
    return g;
  },
};

export function createLabRoom(models) {
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  root.position.set(...FRAME.lab);
  root.rotation.y = -Math.PI / 2;
  scene.add(root);
  const add = (o, cast = true) => { o.traverse((m) => { if (m.isMesh) { m.receiveShadow = true; m.castShadow = cast; } }); root.add(o); return o; };
  const { halfW: X, h: H, backZ: Z, wall } = L, D = -Z - wall, mid = (Z - wall) / 2;
  const plane = (w, h, m, x, y, z, rx = 0, ry = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); return add(p, false); };

  const hull = createHull(); root.add(hull.group);
  const floor = new THREE.Mesh(hull.floor(X * 2, D, mid), new THREE.MeshStandardMaterial({ map: floorMap(), roughness: 0.5, metalness: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, mid); add(floor, false);
  plane(X * 2, D, mat.dark, 0, H, mid, Math.PI / 2);
  plane(X * 2, H, wallMaterial(X * 2, H, 160), 0, H / 2, Z);
  for (const s of [-1, 1]) plane(D, H, wallMaterial(D, H, 170 + s), s * X, H / 2, mid, 0, -s * Math.PI / 2);
  add(box(X * 2, 0.22, 0.14, mat.dark, 0, 0.11, Z + 0.07), false);
  // Hazard band round the hatch: this is the way out
  const [hc, hg] = canvas2d(512, 64); hazard(hg, 0, 0, 512, 64, 24);
  const band = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.16).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texture(hc), roughness: 0.7 }));
  band.position.set(0.3, 0.004, L.ventZ - L.ventR - 0.35); band.receiveShadow = true; root.add(band);

  // Overhead: a cable tray, off centre
  add(box(X * 1.4, 0.12, 0.6, mat.strut, -0.6, H - 0.35, Z + 1.2, 0.03));
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, X * 1.4, 8).rotateZ(Math.PI / 2), i === 1 ? mat.amber : mat.rubber);
    c.position.set(-0.6, H - 0.27, Z + 1.0 + i * 0.16); add(c);
  }

  // --- Cells ------------------------------------------------------------------------
  const glass = new THREE.MeshStandardMaterial({ color: '#cfe0e4', roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 2.4 });
  const ledOff = new THREE.Color('#3a2417'), ledOn = new THREE.Color('#ff8a3d');
  const n = models.length, x0 = -((n - 1) * L.pitch) / 2;
  const cells = models.map((kind, i) => {
    const g = new THREE.Group(); g.position.set(x0 + i * L.pitch, 0, L.cellZ); root.add(g);
    const { baseH: bh, cellH: ch, cellR: r } = L;
    const base = box(0.86, bh, 0.7, mat.dark, 0, bh / 2, 0, 0.04); g.add(base);
    const label = box(L.label.w + 0.04, L.label.h + 0.04, 0.02, mat.strut, 0, bh / 2 + 0.02, 0.36, 0.01); g.add(label);
    const ring = (y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.08, 40), mat.metal); m.position.y = y; g.add(m); };
    ring(bh + 0.04); ring(bh + ch + 0.04);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r + 0.05, 0.14, 40), mat.shell); cap.position.y = bh + ch + 0.15; g.add(cap);
    const lamp = new THREE.MeshBasicMaterial({ color: ledOff.clone() });
    const led = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 16), lamp); led.position.y = bh + ch + 0.235; g.add(led);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(r, r, ch, 48, 1, true), glass); tube.position.y = bh + ch / 2 + 0.04; tube.renderOrder = 3;
    const inside = new THREE.Group(); inside.position.set(0, bh + ch / 2 + 0.06, 0); g.add(inside);
    const model = kind && MODELS[kind] ? MODELS[kind]() : null;
    if (model) inside.add(model);
    else { // empty cell: a small amber mark on the floor of the tube
      const mark = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.1, 32).rotateX(-Math.PI / 2), mat.glowAmber); mark.position.y = -ch / 2 + 0.002; inside.add(mark);
    }
    g.add(tube);
    g.traverse((m) => { if (m.isMesh && m !== tube) { m.castShadow = m.receiveShadow = true; } });
    return { g, label, lamp, inside, spin: (i * 0.7) % 1.5, on: 0, x: g.position.x };
  });

  // --- Light: one warm lamp, upper left -----------------------------------------------
  const key = new THREE.SpotLight('#ffdcb0', C.LAB_LAMP, 13, 0.85, 0.75, 1.4);
  key.position.set(-2.6, H - 0.25, Z + 4.6); key.target.position.set(-0.3, 1.0, Z + 0.6);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  key.shadow.camera.near = 1; key.shadow.radius = 4; key.shadow.autoUpdate = false; key.shadow.needsUpdate = true;
  const glow = new THREE.PointLight('#ffb27a', 0, 2.4, 1.6);
  root.add(key, key.target, glow, new THREE.HemisphereLight('#a9bccb', '#241f1a', C.LAB_FILL));
  const ground = contact(n * L.pitch + 0.6, 1.4, 0.6); ground.position.set(0, 0.006, L.cellZ + 0.05); root.add(ground);

  return {
    scene, root, hull, cells,
    // at: which cell the visitor is looking at, fractional, 1-based; 0 = none
    update(dt, at, reducedMotion) {
      let best = null;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i], want = Math.max(0, 1 - Math.abs(at - (i + 1)) * 1.4);
        c.on += (want - c.on) * (1 - Math.exp(-dt * 6));
        c.lamp.color.copy(ledOff).lerp(ledOn, c.on);
        // Only the cell in front of you moves
        if (!reducedMotion && c.on > 0.02) { c.spin += dt * 0.5 * c.on; c.inside.position.y = L.baseH + L.cellH / 2 + 0.06 + Math.sin(c.spin * 2.2) * 0.02 * c.on; }
        c.inside.rotation.y = Math.sin(c.spin) * 0.7;
        if (!best || c.on > best.on) best = c;
      }
      glow.intensity = best ? best.on * 1.6 : 0;
      if (best) glow.position.set(best.x, L.baseH + L.cellH * 0.6, L.cellZ + 0.6);
    },
  };
}
