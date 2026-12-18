import * as THREE from 'three';
import { mat, box, rail, wallMaterial, holedPlate, doorwayPlate, canvas2d, texture, plate, hazard, wear, seeded, contact } from './kit.js';
import { config as C0 } from '../config.js';
import { CREW, DECK, ARCHIVE, FRAME } from './layout.js';
import { createDoor } from './archiveRoom.js';

// Lower deck: the crew room. The pinboard itself is real page text; here it is
// a window cut out of the picture (alpha 0), so 3D things can pass in front.

function floorMap(w, d) {
  const W = 2048, k = W / w, H = Math.round(d * k);
  const [c, g] = canvas2d(W, H);
  const rnd = seeded(31);
  g.fillStyle = '#8b9194'; g.fillRect(0, 0, W, H);
  plate(g, W / 2 - 330, 60, 660, 700, 40, { tone: 0.08 });
  plate(g, W / 2 - 330, 790, 660, 640, 40, { tone: 0.02 });
  for (const s of [-1, 1]) {
    plate(g, W / 2 + s * 590 - 230, 60, 460, 480, 30, { tone: -0.04 });
    plate(g, W / 2 + s * 590 - 230, 570, 460, 860, 30, { tone: 0.03 });
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(18,21,23,0.75)'; g.beginPath(); g.roundRect(W / 2 + s * 880 - 60, 120 + i * 34, 120, 16, 7); g.fill(); }
  }
  hazard(g, W / 2 - 330, 742, 660, 20, 10);
  wear(g, W, H, rnd, 90);
  return texture(c, 16);
}

function screenMap(seed) {
  const [c, g] = canvas2d(512, 300);
  const rnd = seeded(seed);
  g.fillStyle = '#0b1418'; g.fillRect(0, 0, 512, 300);
  g.strokeStyle = '#28424c'; g.lineWidth = 2;
  for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 50); g.lineTo(512, i * 50); g.stroke(); }
  g.strokeStyle = '#9fc4d1'; g.lineWidth = 4; g.beginPath();
  for (let x = 20; x < 500; x += 12) g.lineTo(x, 170 + Math.sin(x * 0.03 + seed) * 46 + (rnd() - 0.5) * 22);
  g.stroke();
  g.fillStyle = '#ff8a3d'; g.beginPath(); g.arc(392, 122, 9, 0, 7); g.fill();
  return texture(c);
}

export function createCrewRoom() {
  const scene = new THREE.Scene();
  const add = (m, shadow = true) => { m.traverse?.((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = shadow; } }); scene.add(m); return m; };
  const { floor: F, wallZ: Z, backZ, halfW: X } = CREW;
  const C = DECK.ceiling, D = backZ - Z, H = C - F, midZ = (backZ + Z) / 2;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, D), new THREE.MeshStandardMaterial({ map: floorMap(X * 2, D), roughness: 0.5, metalness: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, F, midZ); add(floor, false);
  const ceil = new THREE.Mesh(holedPlate(X * 2, D, DECK.hatchR, midZ - DECK.hatch.z), wallMaterial(X * 2, D, 8, { ppm: 150 }));
  // Facing down: flip about x, so local +y points to -z
  ceil.rotation.x = Math.PI / 2; ceil.scale.y = -1; ceil.material.side = THREE.DoubleSide; ceil.position.set(0, C, midZ); add(ceil, false);

  const back = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, H), wallMaterial(X * 2, H, 14)); back.position.set(0, (C + F) / 2, Z); add(back, false);
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(s > 0 ? doorwayPlate(D, H, ARCHIVE.doorZ - midZ, ARCHIVE.door.w, ARCHIVE.door.h) : new THREE.PlaneGeometry(D, H), wallMaterial(D, H, 40 + s)); wall.position.set(s * X, (C + F) / 2, midZ); wall.rotation.y = -s * Math.PI / 2; add(wall, false);
    // Sloped corners top and bottom soften the box into a hull
    const top = box(1.5, 0.12, D, mat.shell, s * (X - 0.45), C - 0.45, midZ); top.rotation.z = s * -Math.PI / 4; add(top, false);
    // The lower one stops either side of the archive door
    const gap = ARCHIVE.door.w / 2 + 0.2;
    for (const [a, b] of s > 0 ? [[Z, ARCHIVE.doorZ - gap], [ARCHIVE.doorZ + gap, backZ]] : [[Z, backZ]]) {
      const low = box(0.95, 0.1, b - a, mat.shell, s * (X - 0.28), F + 0.28, (a + b) / 2); low.rotation.z = s * Math.PI / 4; add(low, false);
    }
    const g = rail(1.5); g.position.set(s * 4.35, -6.5, Z + 0.02); g.rotation.z = Math.PI / 2; add(g);
  }
  add(box(X * 2, 0.3, 0.16, mat.shell, 0, F + 0.15, Z + 0.06), false);

  // --- The board opening and its frame, sized for the current layout -------------
  const cut = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'void main(){ gl_FragColor = vec4(0.0); }',
    blending: THREE.NoBlending,
  }));
  scene.add(cut);
  const frame = new THREE.Group(); scene.add(frame);
  const lamp = new THREE.SpotLight('#ffdcb0', 30, 13, 0.5, 1, 1.5);

  // --- Left: a simple desk with two screens, and a round window ------------------
  const desk = new THREE.Group(); desk.position.set(-X + 0.02, F, 1.6); desk.rotation.y = Math.PI / 2;
  desk.add(box(2.7, 0.14, 0.95, mat.shell, 0, 1.18, 0.5, 0.06), box(2.4, 1.1, 0.55, mat.dark, 0, 0.56, 0.3, 0.05));
  for (const [x, s] of [[-0.62, 3], [0.62, 9]]) {
    const sc = new THREE.Group(); sc.position.set(x, 1.62, 0.28); sc.rotation.x = -0.28;
    sc.add(box(1.12, 0.7, 0.07, mat.dark, 0, 0, 0, 0.04));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.585), new THREE.MeshBasicMaterial({ map: screenMap(s) })); p.position.z = 0.037; sc.add(p); desk.add(sc);
  }
  add(desk);
  // --- Right: crate with latches ---------------------------------------------------
  const crate = new THREE.Group(); crate.position.set(3.75, F, -0.25); crate.rotation.y = -0.22;
  crate.add(box(1.15, 0.72, 0.78, mat.dark, 0, 0.38, 0, 0.07), box(1.19, 0.2, 0.82, mat.dark, 0, 0.82, 0, 0.07));
  for (const x of [-0.32, 0.32]) crate.add(box(0.12, 0.2, 0.04, mat.metal, x, 0.72, 0.41, 0.015));
  crate.add(box(0.34, 0.13, 0.01, mat.amber, 0, 0.42, 0.395, 0.004));
  const handle = rail(0.5, mat.rubber, 0.1, 0.022); handle.position.set(0, 0.92, 0); handle.rotation.x = -Math.PI / 2; crate.add(handle);
  add(crate);
  const cs = contact(2, 1.6, 0.55); cs.position.set(3.75, F + 0.006, -0.2); scene.add(cs);
  // Small wall box by the board, one amber light
  const panel = new THREE.Group(); panel.position.set(4.85, -6.1, Z);
  panel.add(box(0.62, 0.95, 0.12, mat.strut, 0, 0, 0.05, 0.04), box(0.44, 0.3, 0.02, mat.dark, 0, 0.22, 0.12, 0.01), box(0.07, 0.07, 0.03, mat.glowAmber, -0.12, -0.14, 0.12, 0.012), box(0.07, 0.07, 0.03, mat.glow, 0.02, -0.14, 0.12, 0.012));
  add(panel);

  const door = createDoor(FRAME.bay); scene.add(door.group);
  // Comes up as you turn to the archive door; upper left of the door as you face it
  const doorLight = new THREE.SpotLight('#ffdcb0', 0, 8, 0.62, 1, 1.4);
  doorLight.position.set(X - 3.1, C - 0.6, ARCHIVE.doorZ - 1.7); doorLight.target.position.set(X, F + 1.4, ARCHIVE.doorZ);
  scene.add(doorLight, doorLight.target);

  // The lights are out. What is left: the work lamp on the board, the two
  // screens, and whatever falls through the hatch while it is above you.
  const shade = new THREE.HemisphereLight('#a9bccb', '#241f1a', C0.ROOM_FILL);
  const hatchLight = new THREE.PointLight('#d3e2ec', 0, 12, 1.5); hatchLight.position.set(0, C - 0.2, DECK.hatch.z);
  const side = new THREE.PointLight('#a8c6d4', 1.3, 5, 1.8); side.position.set(-X + 1.1, -7.7, 1.6);
  lamp.position.set(-1.9, C - 0.35, 3.0); lamp.target.position.set(0.1, -7.3, Z); // upper left
  lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0005; lamp.shadow.normalBias = 0.02;
  lamp.shadow.camera.near = 1; lamp.shadow.radius = 4; lamp.shadow.autoUpdate = false;
  scene.add(shade, hatchLight, side, lamp, lamp.target);

  return {
    scene, lamp, hatchLight, door, doorLight,
    // Board size in metres and height of its centre
    layout(w, h, y) {
      cut.scale.set(w, h, 1); cut.position.set(0, y, Z + 0.03);
      frame.clear();
      const t = 0.09, f = (a, b, px, py) => frame.add(box(a, b, 0.11, mat.metal, px, py, Z + 0.05, 0.03));
      f(w + t * 2, t, 0, y + h / 2 + t / 2); f(w + t * 2, t, 0, y - h / 2 - t / 2);
      f(t, h, -w / 2 - t / 2, y); f(t, h, w / 2 + t / 2, y);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) frame.add(box(0.22, 0.22, 0.13, mat.rubber, sx * (w / 2 + 0.03), y + sy * (h / 2 + 0.03), Z + 0.03, 0.04));
      // Light strips above the board, slightly uneven
      for (const [px, pw] of [[-0.24, 0.36], [0.27, 0.3]]) frame.add(box(w * pw + 0.1, 0.07, 0.2, mat.strut, px * w, y + h / 2 + 0.24, Z + 0.12), box(w * pw, 0.02, 0.1, mat.strut, px * w, y + h / 2 + 0.198, Z + 0.15, 0.008));
      lamp.shadow.needsUpdate = true;
    },
  };
}
