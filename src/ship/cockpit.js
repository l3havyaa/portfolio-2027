import * as THREE from 'three';
import { mat, box, beam, rail, wallMaterial, holedPlate, canvas2d, texture, plate, hazard, wear, seeded, contact } from './kit.js';
import { createIris } from './iris.js';
import { DECK } from './layout.js';

// Upper deck: the window canopy, a simple console, and the floor hatch.
// Windows are simply open; space is drawn behind the whole set.

function floorTexture(size) {
  const S = 2048, k = S / size, c0 = S / 2;
  const [c, g] = canvas2d(S, S);
  const rnd = seeded(77);
  g.fillStyle = '#8f979b'; g.fillRect(0, 0, S, S);
  const R = DECK.hatchR * k;
  // Plates either side of the hatch, then top and bottom
  for (const sx of [-1, 1]) {
    const x = c0 + sx * (R + 235);
    plate(g, x - 150, c0 - 250, 300, 500, 46, { tone: 0.07 });
    plate(g, x - 150, c0 - 560, 300, 280, 30, { tone: -0.05 });
    plate(g, x - 150, c0 + 280, 300, 280, 30, { tone: 0.03 });
    for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(18,21,23,0.8)'; g.beginPath(); g.roundRect(x - 92, c0 - 478 + i * 18, 184, 9, 4); g.fill(); }
    plate(g, c0 + sx * 820 - 130, c0 - 560, 260, 1120, 40, { tone: -0.08 });
  }
  for (const sy of [-1, 1]) {
    plate(g, c0 - 250, c0 + sy * (R + 190) - 105, 500, 210, 34, { tone: 0.04 });
    plate(g, c0 - 520, c0 + sy * 780 - 120, 1040, 240, 40, { tone: -0.05 });
  }
  hazard(g, c0 - 60, c0 + R + 98, 120, 26, 10);
  g.fillStyle = 'rgba(30,34,37,0.8)'; g.font = '500 26px "IBM Plex Mono", monospace';
  g.fillText('HATCH 01', c0 + 110, c0 + R + 226);
  g.fillText('CREW DECK', c0 - 236, c0 + R + 226);
  wear(g, S, S, rnd, 90);
  return texture(c, 16);
}

export function createCockpit() {
  const scene = new THREE.Scene();
  const add = (...m) => { scene.add(...m); return m[0]; };
  const H = DECK.hatch;

  // --- Canopy ---------------------------------------------------------------
  const { w, h } = DECK.pane;
  const ring = new THREE.Shape([[-w / 2 - 0.1, -h / 2 - 0.1], [w / 2 + 0.1, -h / 2 - 0.1], [w / 2 + 0.1, h / 2 + 0.1], [-w / 2 - 0.1, h / 2 + 0.1]].map((p) => new THREE.Vector2(...p)));
  const r = 0.14, x = w / 2, y = h / 2;
  const hole = new THREE.Path();
  hole.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y).lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  ring.holes.push(hole);
  add(new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 }), mat.strut));

  const T = y + 0.08, B = -y - 0.08, X = x + 0.08;
  for (const s of [-1, 1]) {
    const inT = [s * X, T, 0], inB = [s * X, B, 0];
    const outT = [s * 4.5, T + 0.42, 2.5], outB = [s * 4.5, B - 0.12, 2.5];
    const upC = [s * 1.35, T + 1.35, 1.7], upO = [s * 3.7, T + 1.6, 3.5];
    add(beam(inT, outT, 0.13, 0.16, mat.strut), beam(inB, outB, 0.2, 0.2, mat.strut), beam(inT, upC, 0.11, 0.14, mat.strut), beam(outT, upO, 0.13, 0.16, mat.strut), beam(outB, outT, 0.2, 0.2, mat.strut), beam(upC, upO, 0.12, 0.14, mat.strut));
    // Thin lit edge on the sun side of each strut
    const wall = add(new THREE.Mesh(new THREE.PlaneGeometry(7, 5.2), wallMaterial(7, 5.2, 11 + s, { base: '#5b6368' })));
    wall.position.set(s * 4.55, -0.6, 6); wall.rotation.y = -s * Math.PI / 2;
    const grip = add(rail(1.2)); grip.position.set(s * 4.5, 0.1, 3.4); grip.rotation.set(0, -s * Math.PI / 2, Math.PI / 2, 'YXZ');
  }
  // Overhead panel with one quiet light
  const hood = add(box(5.4, 0.34, 6, mat.dark, 0, T + 1.62, 4.6, 0.16)); hood.rotation.x = 0.05;
  add(box(2.2, 0.03, 0.07, mat.glow, 0, T + 1.44, 2.5, 0.015));

  // --- Console: one clean arc, few controls -----------------------------------
  const arc = (ri, ro) => {
    const s = new THREE.Shape(), a0 = 0.09 * Math.PI, a1 = 0.91 * Math.PI;
    s.absarc(0, 0, ro, a0, a1, false); s.absarc(0, 0, ri, a1, a0, true); s.closePath();
    return s;
  };
  const top = add(new THREE.Mesh(new THREE.ExtrudeGeometry(arc(2.72, 4.35), { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 64 }), mat.dark));
  top.rotation.x = -Math.PI / 2; top.position.set(0, -1.62, H.z);
  const lip = add(new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.035, 10, 120, Math.PI * 0.8).rotateX(-Math.PI / 2), mat.metal));
  lip.rotation.y = Math.PI * 0.1; lip.position.set(0, -1.42, H.z);

  const onConsole = (obj, deg, rad, lift = 0) => {
    const a = (deg * Math.PI) / 180;
    obj.position.set(Math.sin(a) * rad, -1.36 + lift, H.z - Math.cos(a) * rad);
    obj.rotation.y = -a;
    return add(obj);
  };
  // Control stick
  const stick = new THREE.Group();
  stick.add(box(0.42, 0.05, 0.42, mat.strut, 0, 0.01, 0, 0.05));
  const boot = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.16, 24, 1, true), mat.rubber); boot.position.y = 0.1; stick.add(boot);
  const shaft = new THREE.Group(); shaft.rotation.x = 0.14; stick.add(shaft);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.3, 16), mat.metal); rod.position.y = 0.2; shaft.add(rod);
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.16, 8, 20), mat.rubber); grip.position.y = 0.42; shaft.add(grip);
  const trig = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 12), mat.glowAmber); trig.position.set(0, 0.54, 0.03); shaft.add(trig);
  onConsole(stick, 0, 3.15);
  // Two short rows of keys, deliberately not mirrored
  const keyOff = new THREE.MeshBasicMaterial({ color: '#3d464c' });
  for (const [deg, n, lit] of [[-31, 5, [0, 1, 3]], [29, 4, [1, 2]]]) {
    const g = new THREE.Group();
    g.add(box(n * 0.15 + 0.1, 0.03, 0.24, mat.strut, 0, 0, 0, 0.02));
    for (let i = 0; i < n; i++) g.add(box(0.1, 0.04, 0.14, lit.includes(i) ? (n === 4 && i === 2 ? mat.glowAmber : mat.glow) : keyOff, (i - (n - 1) / 2) * 0.15, 0.02, 0, 0.012));
    onConsole(g, deg, 3.15);
  }

  // Wall under the console, seen as the camera looks down
  const under = add(new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.35, -1.5 - DECK.floor, 96, 1, true), wallMaterial(10.7, 1.7, 5, { rows: 2 })));
  under.material.side = THREE.BackSide;
  under.position.set(0, (-1.5 + DECK.floor) / 2, H.z);

  // --- Floor and hatch --------------------------------------------------------
  const size = 8.4;
  const floor = add(new THREE.Mesh(holedPlate(size, size, DECK.hatchR), new THREE.MeshStandardMaterial({ map: floorTexture(size), roughness: 0.55, metalness: 0.2 })));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, DECK.floor, H.z);

  const flat = new THREE.Group(); // local xy = floor plane, +z = up
  flat.rotation.x = -Math.PI / 2; flat.position.set(0, DECK.floor, H.z);
  add(flat);
  const R = DECK.hatchR;
  const collar = (ri, ro, depth, m, z = 0) => {
    const s = new THREE.Shape().absarc(0, 0, ro, 0, Math.PI * 2);
    s.holes.push(new THREE.Path().absarc(0, 0, ri, 0, Math.PI * 2, true));
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 2, curveSegments: 96 }), m);
    mesh.position.z = z; flat.add(mesh);
  };
  collar(R - 0.02, R + 0.2, 0.06, mat.metal);
  collar(R + 0.23, R + 0.3, 0.02, mat.strut);
  const bolts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.024, 0.016, 6).rotateX(Math.PI / 2), mat.strut, 28);
  for (let i = 0; i < 28; i++) bolts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(Math.cos(i / 28 * 6.2832 + 0.1) * (R + 0.14), Math.sin(i / 28 * 6.2832 + 0.1) * (R + 0.14), 0.08));
  flat.add(bolts);
  // Locking blocks around the ring
  const [hc, hg] = canvas2d(128, 48); hazard(hg, 0, 0, 128, 48, 14);
  const hz = new THREE.MeshStandardMaterial({ map: texture(hc), roughness: 0.6 });
  for (const a of [0.04, Math.PI - 0.06, Math.PI * 1.5, Math.PI * 0.5]) {
    const b = new THREE.Group(); b.position.set(Math.cos(a) * (R + 0.06), Math.sin(a) * (R + 0.06), 0.1); b.rotation.z = a + Math.PI / 2;
    b.add(box(0.42, 0.13, 0.07, mat.strut, 0, 0, 0, 0.02));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.08), hz); face.position.z = 0.037; b.add(face);
    flat.add(b);
  }
  const iris = createIris(R + 0.02);
  iris.mesh.position.z = -0.1; flat.add(iris.mesh);

  for (const s of [-1, 1]) {
    const g1 = rail(1.15, mat.metal); g1.position.set(s * (R + 0.52), 0.05 * s, 0); g1.rotation.z = Math.PI / 2; flat.add(g1);
    const tube = box(0.11, 0.85, 0.05, mat.glow, s * 2.35, -1.25, 0.04, 0.05); tube.rotation.z = s * 0.62; flat.add(tube);
  }
  const g2 = rail(1.1, mat.amber); g2.position.set(0.05, R + 0.62, 0); flat.add(g2);

  // Shaft between decks
  const shaftH = DECK.floor - DECK.ceiling;
  const well = add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, shaftH, 96, 1, true), wallMaterial(8, 1, 21, { rows: 1, base: '#757d82' })));
  well.material.side = THREE.BackSide; well.position.set(0, DECK.floor - shaftH / 2, H.z);
  const halo = add(new THREE.Mesh(new THREE.TorusGeometry(R - 0.015, 0.018, 10, 120).rotateX(Math.PI / 2), mat.glow));
  halo.position.set(0, DECK.ceiling + 0.14, H.z);

  // --- Light: the star through the window, cool lamps near the floor -----------
  const sun = new THREE.DirectionalLight('#ffe2bf', 1.5); sun.position.set(-3, 3, -2); // upper left, like the star
  add(sun, sun.target); sun.target.position.set(0, -1, 4);
  for (const s of [-1, 1]) { const p = new THREE.PointLight('#d3e6f2', 5.5, 8, 1.7); p.position.set(s * 2.1, DECK.floor + 1.0, H.z + 0.9); add(p); }
  const fill = new THREE.PointLight('#e9eef2', 2.6, 7, 1.8); fill.position.set(0, 1.9, 3.0); add(fill);
  add(new THREE.HemisphereLight('#a9bccb', '#22262a', 0.35));
  return { scene, iris };
}
