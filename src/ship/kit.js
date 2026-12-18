import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Shared materials, textures and small parts for the ship set.

export function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

const std = (o) => new THREE.MeshStandardMaterial(o);
export const mat = {
  shell: std({ color: '#b4babd', roughness: 0.6, metalness: 0.1 }),
  dark: std({ color: '#1b1f22', roughness: 0.55, metalness: 0.3 }),
  strut: std({ color: '#596066', roughness: 0.42, metalness: 0.65 }),
  metal: std({ color: '#9aa1a6', roughness: 0.34, metalness: 0.85 }),
  rubber: std({ color: '#111315', roughness: 0.85 }),
  amber: std({ color: '#d9792f', roughness: 0.5, metalness: 0.1 }),
  glow: new THREE.MeshBasicMaterial({ color: '#e8f1f6' }),
  glowAmber: new THREE.MeshBasicMaterial({ color: '#ff8a3d' }),
};

export const box = (w, h, d, m, x = 0, y = 0, z = 0, r = 0.03) => {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m);
  mesh.position.set(x, y, z);
  return mesh;
};

// A straight beam between two points
export function beam(a, b, w, d, m) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const mesh = box(w, d, A.distanceTo(B) + w * 0.6, m, 0, 0, 0, 0.02);
  mesh.position.copy(A).lerp(B, 0.5);
  mesh.lookAt(B);
  return mesh;
}

// Grab rail: a bent tube standing off a surface. Runs along x, stands along +z.
export function rail(length, m = mat.amber, stand = 0.12, r = 0.026) {
  const h = length / 2, c = 0.07;
  const pts = [[-h, 0, 0], [-h, 0, stand - c], [-h + c, 0, stand], [h - c, 0, stand], [h, 0, stand - c], [h, 0, 0]].map((p) => new THREE.Vector3(...p));
  const path = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.12);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 40, r, 10), m));
  for (const x of [-h, h]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.025, 16).rotateX(Math.PI / 2), mat.metal);
    foot.position.set(x, 0, 0.012);
    g.add(foot);
  }
  return g;
}

export function texture(canvas, anisotropy = 8) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  return t;
}

export function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

export function hazard(g, x, y, w, h, s = 12) {
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = '#c9772f'; g.fillRect(x, y, w, h);
  g.fillStyle = '#191b1d';
  for (let i = -h; i < w + h; i += s * 2) { g.beginPath(); g.moveTo(x + i, y + h); g.lineTo(x + i + s, y + h); g.lineTo(x + i + s + h, y); g.lineTo(x + i + h, y); g.fill(); }
  g.restore();
}

// One recessed plate: dark gap, lit lower lip, optional bolts
export function plate(g, x, y, w, h, r, { bolts = true, tone = 0 } = {}) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  g.fillStyle = tone >= 0 ? `rgba(255,255,255,${tone})` : `rgba(0,0,0,${-tone})`; g.fill();
  g.lineWidth = 5; g.strokeStyle = 'rgba(28,33,37,0.62)'; g.stroke();
  g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h - 8, Math.max(r - 4, 1));
  g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,0.25)'; g.stroke();
  if (!bolts) return;
  for (const [bx, by] of [[x + 18, y + 18], [x + w - 18, y + 18], [x + 18, y + h - 18], [x + w - 18, y + h - 18]]) {
    g.fillStyle = 'rgba(25,29,32,0.65)'; g.beginPath(); g.arc(bx, by, 5, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.32)'; g.beginPath(); g.arc(bx - 1, by - 1, 2.4, 0, 7); g.fill();
  }
}

export function wear(g, w, h, rnd, n = 60) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = 30 + rnd() * 130;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(40,44,46,${0.02 + rnd() * 0.06})`); gr.addColorStop(1, 'rgba(40,44,46,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < n * 0.6; i++) {
    const x = rnd() * w, y = rnd() * h, a = rnd() * 6.3, l = 8 + rnd() * 46;
    g.strokeStyle = `rgba(35,39,42,${0.08 + rnd() * 0.18})`; g.lineWidth = 1 + rnd();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
}

// Wall covered in plates of uneven width. w, h in metres.
export function wallMaterial(w, h, seed, { base = '#a9b0b3', ppm = 190, rows = 3 } = {}) {
  const W = Math.min(Math.round(w * ppm), 2048), H = Math.min(Math.round(h * ppm), 2048);
  const [c, g] = canvas2d(W, H);
  const rnd = seeded(seed);
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  let y = 10;
  for (let r = 0; r < rows; r++) {
    const rh = r === rows - 1 ? H - y - 10 : (H / rows) * (0.8 + rnd() * 0.4);
    let x = 10;
    while (x < W - 60) {
      let pw = 150 + rnd() * 270;
      if (W - x - pw < 130) pw = W - x - 10;
      plate(g, x, y, pw - 10, rh - 10, 14, { tone: (rnd() - 0.55) * 0.12 });
      const k = rnd();
      if (k < 0.22) for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(18,21,23,0.75)'; g.beginPath(); g.roundRect(x + 36, y + rh * 0.4 + i * 14, pw - 82, 7, 3); g.fill(); }
      else if (k < 0.4) plate(g, x + pw * 0.2, y + rh * 0.25, pw * 0.5, rh * 0.4, 10, { bolts: false, tone: -0.08 });
      else if (k < 0.48) hazard(g, x + 36, y + rh - 52, Math.min(pw * 0.4, 90), 18, 8);
      x += pw;
    }
    y += rh;
  }
  wear(g, W, H, rnd, 40);
  return std({ map: texture(c), roughness: 0.62, metalness: 0.12 });
}

// Soft dark patch that grounds an object on the floor
export function contact(w, d, strength = 0.6) {
  const [c, g] = canvas2d(128, 128);
  const gr = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  gr.addColorStop(0, `rgba(0,0,0,${strength})`); gr.addColorStop(0.5, `rgba(0,0,0,${strength * 0.5})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texture(c), transparent: true, depthWrite: false }));
  m.renderOrder = 2;
  return m;
}

// Flat plate with a round hole, centred on the origin, facing +z. UV 0..1.
export function holedPlate(w, h, r, cy = 0) {
  const s = new THREE.Shape([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map((p) => new THREE.Vector2(...p)));
  s.holes.push(new THREE.Path().absarc(0, cy, r, 0, Math.PI * 2, true));
  const geo = new THREE.ShapeGeometry(s, 96);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h + 0.5);
  return geo;
}

// Wall with a doorway cut up from its bottom edge, centred at x. UV 0..1.
export function doorwayPlate(w, h, x, dw, dh) {
  const b = -h / 2;
  const s = new THREE.Shape([[-w / 2, b], [x - dw / 2, b], [x - dw / 2, b + dh], [x + dw / 2, b + dh], [x + dw / 2, b], [w / 2, b], [w / 2, h / 2], [-w / 2, h / 2]].map((p) => new THREE.Vector2(...p)));
  const geo = new THREE.ShapeGeometry(s);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h + 0.5);
  return geo;
}
