import * as THREE from 'three';
import { mat, box, contact } from './kit.js';
import { CREW } from './layout.js';

// The ship's little four-wheeled helper. Jumps in when you reach the crew
// room, looks at you, then potters about near the board.

const clamp = THREE.MathUtils.clamp;
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function createRobot({ reducedMotion }) {
  const root = new THREE.Group();     // position and heading; faces +z
  const body = new THREE.Group();     // bounce, squash, tumble
  root.add(body);
  const paint = new THREE.MeshStandardMaterial({ color: '#d5d3cb', roughness: 0.45, metalness: 0.05 });
  body.add(box(0.36, 0.17, 0.46, paint, 0, 0.2, 0, 0.06), box(0.375, 0.045, 0.3, mat.dark, 0, 0.18, 0, 0.02), box(0.2, 0.03, 0.02, mat.amber, 0, 0.215, 0.228, 0.008));
  const wheels = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(x * 0.215, 0.105, z * 0.155);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.034, 12, 28).rotateY(Math.PI / 2), mat.rubber); tyre.scale.x = 1.35;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 6).rotateZ(Math.PI / 2), mat.amber);
    w.add(tyre, hub); body.add(w); wheels.push(w);
  }
  // Neck and a single-eyed head
  const neck = new THREE.Group(); neck.position.set(0, 0.28, 0.06); body.add(neck);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.14, 12), mat.metal); post.position.y = 0.06; neck.add(post);
  const head = new THREE.Group(); head.position.y = 0.19; neck.add(head);
  head.add(box(0.25, 0.17, 0.17, paint, 0, 0, 0, 0.055), box(0.2, 0.12, 0.02, mat.rubber, 0, 0, 0.082, 0.04));
  const eye = new THREE.Mesh(new THREE.CircleGeometry(0.037, 28), new THREE.MeshBasicMaterial({ color: '#ffb27a' })); eye.position.z = 0.094; head.add(eye);
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.014, 20), new THREE.MeshBasicMaterial({ color: '#fff4e6' })); pupil.position.set(-0.011, 0.012, 0.001); eye.add(pupil);
  const aerial = new THREE.Group(); aerial.position.set(0.085, 0.08, -0.03); head.add(aerial);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.14, 8), mat.metal); wire.position.y = 0.07; aerial.add(wire);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), mat.glowAmber); tip.position.y = 0.145; aerial.add(tip);
  // Its own small headlight, so it can be found in the dark
  const beam = new THREE.PointLight('#ffc894', 0.9, 2.4, 1.6); beam.position.set(0, 0.5, 0.42); root.add(beam);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const shadow = contact(0.85, 0.9, 0.75);
  const group = new THREE.Group(); group.add(root, shadow); group.visible = false;

  const FALL = 0.72, START = 4.2;     // seconds, metres
  let t = -1, speed = 0, goal = null, wait = 0, blink = 2, sway = 0, swayV = 0;

  function place(x, z) { root.position.set(x, CREW.floor, z); root.rotation.y = 0; }

  return {
    group,
    // here: is the visitor in the room; room: half the floor width in view; follow: board x to stay near, or null
    update(dt, { here, room, follow, look }) {
      if (!here) { t = -1; group.visible = false; return false; }
      if (t < 0) {
        t = 0; speed = 0; goal = null; wait = 1.6; group.visible = true;
        place(Math.min(0.5, room * 0.3), 0.35);
        if (reducedMotion) t = 10;
      }
      t += dt;

      // Entrance: tumble in, land, squash, one hop, shake itself upright
      let y = 0, squash = 1, spin = 0;
      if (t < FALL) { const k = t / FALL; y = START * (1 - k * k); spin = (1 - k) * Math.PI * 2; }
      else if (t < FALL + 0.42) { const k = (t - FALL) / 0.42; y = 0.5 * 4 * k * (1 - k); spin = Math.sin(k * Math.PI) * -0.35; squash = 1 - 0.3 * Math.exp(-k * 12); }
      else { const k = t - FALL - 0.42; squash = 1 - 0.2 * Math.exp(-k * 7) * Math.cos(k * 24); body.rotation.z = 0.12 * Math.exp(-k * 3.2) * Math.sin(k * 26); }
      body.position.y = y; body.rotation.x = -spin;
      body.scale.set(1 + (1 - squash) * 0.5, squash, 1 + (1 - squash) * 0.5);

      const awake = t > FALL + 1.1;
      let accel = 0;
      if (awake && !reducedMotion) {
        const edge = clamp(room - 0.45, 0.2, 3.0);
        if (follow !== null && (!goal || Math.abs(goal.x - follow) > 0.6)) { goal = { x: clamp(follow, -3, 3), z: 0.25 }; wait = 0; }
        if (!goal) { wait -= dt; if (wait <= 0) goal = { x: (Math.random() * 2 - 1) * edge, z: -0.35 + Math.random() * 1.0 }; }
        const before = speed;
        if (goal) {
          const dx = goal.x - root.position.x, dz = goal.z - root.position.z, d = Math.hypot(dx, dz);
          const off = turnTo(root.rotation.y, Math.atan2(dx, dz));
          if (d < 0.12) { speed *= Math.exp(-dt * 8); if (speed < 0.03) { speed = 0; if (follow === null) { goal = null; wait = 2.4 + Math.random() * 3; } } }
          else {
            root.rotation.y += clamp(off, -2.6 * dt, 2.6 * dt);
            const want = Math.abs(off) > 0.7 ? 0.12 : Math.min(1.15, 0.2 + d * 1.1);
            speed += (want - speed) * Math.min(dt * 4, 1);
          }
        } else root.rotation.y += clamp(turnTo(root.rotation.y, 0.25), -1.2 * dt, 1.2 * dt) * 0.5;
        accel = (speed - before) / Math.max(dt, 1e-3);
        root.position.x += Math.sin(root.rotation.y) * speed * dt;
        root.position.z = clamp(root.position.z + Math.cos(root.rotation.y) * speed * dt, -0.75, 1.1);
        for (const w of wheels) w.rotation.x += (speed * dt) / 0.107;
        body.rotation.x = clamp(-accel * 0.03, -0.1, 0.1);
      }
      // Head: looks at you, a little towards the cursor; watches the road when driving fast
      const face = speed > 0.45 ? 0 : clamp(turnTo(root.rotation.y, -root.position.x * 0.12 + look.x * 0.5), -1.5, 1.5);
      const k = awake ? Math.min(dt * 5, 1) : 0;
      neck.rotation.y += (face - neck.rotation.y) * k;
      head.rotation.x += ((speed > 0.45 ? 0.05 : -0.28 + look.y * 0.12) - head.rotation.x) * k;
      neck.scale.y = awake ? Math.min(neck.scale.y + dt * 2.6, 1) : 0.45;
      blink -= dt; if (blink < 0) blink = 2 + Math.random() * 3.5;
      eye.scale.y = !awake ? 0.12 : blink < 0.13 && !reducedMotion ? 0.1 : 1;
      swayV += (-sway * 160 - swayV * 7 - accel * 2.5) * Math.min(dt, 0.03); sway += swayV * Math.min(dt, 0.03);
      aerial.rotation.x = clamp(sway, -0.7, 0.7);

      shadow.position.set(root.position.x, CREW.floor + 0.008, root.position.z); shadow.rotation.y = root.rotation.y;
      shadow.material.opacity = clamp(1 - y / 1.6, 0, 1);
      return true;
    },
  };
}
