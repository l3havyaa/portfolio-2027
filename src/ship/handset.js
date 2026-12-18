import * as THREE from 'three';
import { mat, box, canvas2d, texture, wear, seeded } from './kit.js';

// The crew handset: floats outside the ship on a cable. Local frame: front is
// +z, and the origin is where the cable meets its top, so it swings from there.

export const HANDSET = {
  w: 1.16, h: 1.56, d: 0.3,
  screen: { w: 0.94, h: 0.56, y: -0.42 },
  key: { size: 0.25, rise: 0.055, y: -0.94, gap: 0.325, plane: [0.31, 0.4] },
};
const H = HANDSET;

// Rounded slab with a soft edge, centred on x and z, hanging down from y = 0
function slab(w, h, d, r, bevel, material) {
  const s = new THREE.Shape(), x = w / 2 - bevel, y = h / 2 - bevel, c = r - bevel * 0.5;
  s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.absarc(x - c, -y + c, c, -Math.PI / 2, 0);
  s.lineTo(x, y - c); s.absarc(x - c, y - c, c, 0, Math.PI / 2);
  s.lineTo(-x + c, y); s.absarc(-x + c, y - c, c, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + c); s.absarc(-x + c, -y + c, c, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 8, curveSegments: 20 });
  g.translate(0, -H.h / 2, -(d - bevel * 2) / 2);
  return new THREE.Mesh(g, material);
}

function scuffed(color, seed) {
  const [c, g] = canvas2d(1024, 1024);
  g.fillStyle = color; g.fillRect(0, 0, 1024, 1024);
  wear(g, 1024, 1024, seeded(seed), 46);
  const t = texture(c, 16);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.6, 0.6);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.46, metalness: 0.04 });
}

export function createHandset(environment) {
  const scene = new THREE.Scene();
  scene.environment = environment; scene.environmentIntensity = 0.3;
  const root = new THREE.Group(), body = new THREE.Group();
  scene.add(root); root.add(body);
  const front = H.d / 2;

  // Two shells with a dark seam between them
  const face = slab(H.w, H.h, 0.17, 0.2, 0.045, scuffed('#ddd5c4', 5)); face.position.z = front - 0.085;
  const rear = slab(H.w, H.h, 0.15, 0.2, 0.045, scuffed('#d9792f', 17)); rear.position.z = -front + 0.075;
  body.add(face, rear, slab(H.w - 0.03, H.h - 0.03, 0.1, 0.19, 0.01, mat.rubber));

  // Screen, set into a dark surround
  const surround = box(H.screen.w + 0.08, H.screen.h + 0.08, 0.05, mat.rubber, 0, H.screen.y, front, 0.02);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(H.screen.w, H.screen.h), new THREE.MeshPhysicalMaterial({ color: '#080b0a', roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, emissive: '#3a2212', emissiveIntensity: 0 }));
  glass.position.set(0, H.screen.y, front + 0.0262);
  const screen = new THREE.Group(); screen.position.copy(glass.position);
  body.add(surround, glass, screen);

  // Three keys, each in its own well
  const keys = [-1, 0, 1].map((i) => {
    const x = i * H.key.gap, s = H.key.size;
    body.add(box(s + 0.035, s + 0.035, 0.03, mat.rubber, x, H.key.y, front - 0.004, 0.014));
    const g = new THREE.Group(); g.position.set(x, H.key.y, front);
    const m = new THREE.MeshStandardMaterial({ color: '#d9792f', roughness: 0.5, emissive: '#ff8a3d', emissiveIntensity: 0 });
    g.add(box(s, s, H.key.rise * 2, m, 0, 0, 0, 0.045));
    const top = new THREE.Group(); top.position.z = H.key.rise; g.add(top);
    body.add(g);
    return { g, top, m, hot: false, down: false, glow: 0, dip: 0 };
  });

  // Speaker slots, screws, side dial, wrist loop bar
  for (let i = 0; i < 3; i++) body.add(box(0.3 - i * 0.04, 0.022, 0.012, mat.rubber, -0.31 - i * 0.02, -1.315 - i * 0.052, front, 0.005));
  const led = box(0.05, 0.05, 0.02, new THREE.MeshBasicMaterial({ color: '#ff8a3d' }), 0.36, -1.33, front, 0.009); body.add(led);
  for (const [x, y, z, a] of [[-0.46, -1.46, front, 0.4], [0.46, -1.46, front, 1.1], [-0.46, -0.1, -front, 0.8], [0.46, -0.1, -front, 0.2]]) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 20).rotateX(Math.PI / 2), mat.metal); screw.position.set(x, y, z);
    const slot = box(0.036, 0.007, 0.016, mat.rubber, x, y, z, 0.002); slot.rotation.z = a;
    body.add(screw, slot);
  }
  const dial = new THREE.Group(); dial.position.set(H.w / 2, -0.46, 0);
  dial.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 40).rotateZ(Math.PI / 2), mat.dark));
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, rib = box(0.085, 0.014, 0.014, mat.rubber, 0.004, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.003); rib.rotation.x = -a; dial.add(rib); }
  body.add(dial);
  for (const y of [-0.86, -1.04]) body.add(box(0.05, 0.12, 0.1, mat.dark, H.w / 2 + 0.003, y, 0, 0.015));

  // Back: vents and a worn clip
  for (let i = 0; i < 5; i++) body.add(box(0.62, 0.028, 0.014, mat.rubber, 0, -0.36 - i * 0.07, -front, 0.006));
  body.add(box(0.26, 0.66, 0.035, mat.metal, 0, -1.08, -front - 0.07, 0.015), box(0.26, 0.1, 0.09, mat.metal, 0, -0.8, -front - 0.035, 0.015));

  // Cable socket on top, and a whip aerial
  const collar = (r, h, y, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, h, 32), m); c.position.y = y; body.add(c); };
  collar(0.1, 0.06, 0.01, mat.metal); collar(0.066, 0.12, 0.08, mat.rubber);
  const aerial = new THREE.Group(); aerial.position.set(-0.4, -0.01, -0.03); body.add(aerial);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.08, 20), mat.dark); base.position.y = 0.03;
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.42, 10), mat.metal); wire.position.y = 0.26;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 20, 14), mat.glowAmber); tip.position.y = 0.48;
  aerial.add(base, wire, tip);
  body.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

  // Light: white from the upper left as everywhere, a warm edge from the galaxy
  const key = new THREE.DirectionalLight('#fff1de', 2.5), edge = new THREE.DirectionalLight('#ffb47a', 1.5);
  key.position.set(-2.2, 2.4, 3); edge.position.set(2.6, -1.6, -2.2);
  key.target.position.y = edge.target.position.y = -H.h / 2;
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012;
  Object.assign(key.shadow.camera, { left: -1.4, right: 1.4, top: 1.6, bottom: -1.6, near: 0.5, far: 8 });
  root.add(key, key.target, edge, edge.target);

  // The cable up to the hatch. `to` is the hatch, seen from the root.
  let cable = null;
  function tether(to) {
    if (cable) { root.remove(cable); cable.geometry.dispose(); }
    const p = (x, y, z) => new THREE.Vector3(x, y, z);
    const path = new THREE.CatmullRomCurve3([p(0, 0.12, 0), p(0.01, 0.45, 0), p(0.16, 1.5, 0.12), p(to.x * 0.3 + 0.35, to.y * 0.5, to.z * 0.34), p(to.x, to.y - 0.9, to.z), p(to.x + 0.2, to.y + 1.15, to.z - 0.2)]);
    cable = new THREE.Mesh(new THREE.TubeGeometry(path, 120, 0.032, 12), mat.amber);
    root.add(cable);
  }

  return { scene, root, body, screen, glass, keys, dial, aerial, led, tether };
}
