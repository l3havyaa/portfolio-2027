import * as THREE from 'three';
import { config as C } from '../config.js';
import { seeded } from '../ship/kit.js';

// Open space around the ship: one spiral galaxy made of particles, a full
// sphere of stars, and dust close by that gives depth when you look around.

const VERT = /* glsl */ `
  attribute vec3 color; attribute float size; attribute float phase;
  uniform float uTime; uniform float uPx; uniform float uFixed; uniform float uGain;
  varying vec3 vC;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float px = uFixed > 0.5 ? size : size * 780.0 / max(-mv.z, 0.5);
    gl_PointSize = max(px, 1.1) * uPx;
    // Too small to draw: dim instead, so nothing flickers
    float dim = min(px / 1.1, 1.0);
    dim *= uFixed > 0.5 ? 1.0 : smoothstep(0.6, 3.0, -mv.z);
    vC = color * dim * dim * uGain * (0.85 + 0.15 * sin(uTime * 0.7 + phase));
  }`;
const FRAG = /* glsl */ `
  varying vec3 vC;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = exp(-d * d * 4.5) * smoothstep(1.0, 0.75, d);
    gl_FragColor = vec4(vC * a, 1.0);
  }`;

function points(list, fixed, gain) {
  const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), phase = new Float32Array(n);
  list.forEach((p, i) => { pos.set(p.p, i * 3); col.set(p.c, i * 3); size[i] = p.s; phase[i] = i * 2.399; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  g.setAttribute('phase', new THREE.BufferAttribute(phase, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPx: { value: 1 }, uFixed: { value: +fixed }, uGain: { value: gain } },
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false;
  return o;
}

export function createUniverse(renderer, { reducedMotion }) {
  const rnd = seeded(4021);
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 1.15;
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const CREAM = [1.0, 0.84, 0.62], PALE = [0.66, 0.76, 0.84], AMBER = [1.0, 0.5, 0.2], WHITE = [0.95, 0.96, 1.0];
  const BAND = new THREE.Euler(0.5, 0, 0.42);
  const scene = new THREE.Scene();
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const count = small ? C.GALAXY_COUNT * 0.6 : C.GALAXY_COUNT;

  // Galaxy: a warm core and two uneven arms, thinning into pale dust
  const R = C.GALAXY_RADIUS, list = [];
  for (let i = 0; i < count; i++) {
    const kind = rnd();
    if (kind < 0.2) {
      const r = Math.abs(gauss()) * R * 0.13, a = rnd() * 6.283;
      list.push({ p: [Math.cos(a) * r * 1.25, gauss() * R * 0.035 * Math.exp(-r / (R * 0.12)), Math.sin(a) * r], c: lerp(CREAM, WHITE, rnd() * 0.3).map((v) => v * (0.14 + rnd() * 0.3)), s: 0.12 + rnd() * 0.2 });
      continue;
    }
    const u = Math.pow(rnd(), 0.75), r = R * (0.07 + u * 0.93);
    const arm = rnd() < 0.56 ? 0 : Math.PI * 0.92;
    const loose = kind > 0.72;
    const spread = loose ? rnd() * 6.283 : gauss() * (0.24 + 0.28 * u);
    const a = arm + Math.log(r / R + 0.06) * 2.5 + spread;
    const knot = !loose && rnd() < 0.035;
    const c = knot ? AMBER : lerp(CREAM, PALE, Math.min(u * 1.5 + rnd() * 0.3, 1));
    const b = (knot ? 0.9 : 0.16 + Math.pow(rnd(), 4) * 0.75) * (1 - u * 0.45) * (loose ? 0.6 : 1);
    list.push({ p: [Math.cos(a) * r, gauss() * R * 0.018 * (1 + u), Math.sin(a) * r], c: c.map((v) => v * b), s: knot ? 0.3 : 0.08 + Math.pow(rnd(), 6) * 0.35 });
  }
  // Soft gas: few, large, very faint
  for (let i = 0; i < count * 0.012; i++) {
    const u = rnd(), r = R * (0.02 + u * 0.75), a = (rnd() < 0.56 ? 0 : Math.PI * 0.92) + Math.log(r / R + 0.06) * 2.5 + gauss() * 0.3;
    list.push({ p: [Math.cos(a) * r, 0, Math.sin(a) * r], c: lerp(CREAM, PALE, u).map((v) => v * 0.018 * (1.5 - u)), s: 4 + rnd() * 5 });
  }
  const galaxy = new THREE.Group(), disc = points(list, false, C.GALAXY_BRIGHTNESS);
  galaxy.add(disc); scene.add(galaxy);

  const sky = [];
  for (let i = 0; i < C.SKY_STAR_COUNT; i++) {
    const y = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - y * y) * 200, big = rnd() < 0.03;
    const tint = rnd() < 0.1 ? CREAM : rnd() < 0.15 ? PALE : WHITE;
    sky.push({ p: [Math.cos(a) * r, y * 200, Math.sin(a) * r], c: tint.map((v) => v * (big ? 0.95 : 0.3 + Math.pow(rnd(), 2) * 0.6)), s: big ? 4.4 + rnd() * 1.4 : 1.8 + rnd() * 1.4 });
  }
  // A dim band of stars right round the sky, patchy and off level
  const on = (a, h) => { const v = new THREE.Vector3(Math.cos(a), h, Math.sin(a)).normalize().applyEuler(BAND); return [v.x * 200, v.y * 200, v.z * 200]; };
  for (let i = 0; i < C.BAND_COUNT; i++) {
    const a = rnd() * 6.283, patch = 0.55 + 0.3 * Math.sin(a * 2 + 1) + 0.25 * Math.sin(a * 5);
    if (rnd() > patch) continue;
    const h = gauss() * 0.11 * (0.7 + patch * 0.5) + Math.sin(a * 3) * 0.03;
    sky.push({ p: on(a, h), c: lerp(CREAM, PALE, rnd()).map((v) => v * (0.16 + rnd() * 0.4)), s: 1.5 + rnd() });
    if (i % 22 === 0) sky.push({ p: on(a, h * 0.7), c: lerp(CREAM, PALE, 0.4 + rnd() * 0.5).map((v) => v * 0.02 * patch), s: 70 + rnd() * 80 });
  }
  // Far galaxies: small tilted smudges, none of them ahead of you
  const at = new THREE.Vector3(), e = new THREE.Euler();
  for (const [yaw, pitch, size, tx, tz] of [[2.25, 0.2, 22, 1.1, 0.5], [-1.75, -0.28, 15, 0.5, -0.8], [3.5, -0.55, 27, 0.8, 0.2], [0.95, 0.42, 11, 1.3, 1.0]]) {
    const dir = new THREE.Vector3(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.sin(yaw) * Math.cos(pitch)).multiplyScalar(200);
    e.set(tx, 0, tz);
    for (let i = 0; i < 900; i++) {
      const u = Math.pow(rnd(), 0.8), a = (i % 2) * Math.PI + Math.log(u + 0.07) * 2.3 + gauss() * 0.55;
      at.set(Math.cos(a) * u * size, gauss() * size * 0.03, Math.sin(a) * u * size).applyEuler(e).add(dir);
      sky.push({ p: at.toArray(), c: lerp(CREAM, PALE, Math.min(u * 1.4, 1)).map((v) => v * (0.3 - u * 0.24)), s: 1.6 + rnd() });
    }
    sky.push({ p: dir.toArray(), c: CREAM.map((v) => v * 0.45), s: size * 2 });
  }
  const stars = points(sky, true, 1); scene.add(stars);

  const near = [];
  for (let i = 0; i < C.DUST_NEAR_COUNT; i++) near.push({ p: [(rnd() - 0.5) * 44, (rnd() - 0.5) * 30, (rnd() - 0.5) * 44], c: lerp(CREAM, PALE, rnd()).map((v) => v * (0.18 + rnd() * 0.35)), s: 0.03 + rnd() * 0.045 });
  const dust = points(near, false, 1); scene.add(dust);

  const camera = new THREE.PerspectiveCamera();
  let t = 0;
  return {
    scene, camera,
    // ship: the ship camera. origin: where the visitor floats, world position
    render(dt, ship, origin) {
      t += reducedMotion ? 0 : dt;
      const tall = ship.aspect < 1.15;
      camera.position.copy(ship.position).sub(origin);
      camera.quaternion.copy(ship.quaternion);
      camera.fov = ship.fov; camera.aspect = ship.aspect; camera.near = 0.1; camera.far = 500;
      camera.updateProjectionMatrix();
      const [x, y, z] = tall ? C.GALAXY_POS_PORTRAIT : C.GALAXY_POS;
      galaxy.position.set(-z, y, x); // the visitor faces world +x
      galaxy.rotation.set(...C.GALAXY_TILT);
      disc.rotation.y = 0.6 + t * C.GALAXY_SPIN;
      stars.position.copy(camera.position);
      dust.position.y = Math.sin(t * 0.05) * 0.4;
      for (const o of [disc, stars, dust]) { o.material.uniforms.uTime.value = t; o.material.uniforms.uPx.value = renderer.getPixelRatio() * (window.innerHeight / 900); }
      stars.material.uniforms.uPx.value = renderer.getPixelRatio();
      renderer.autoClear = true;
      renderer.render(scene, camera);
    },
  };
}
